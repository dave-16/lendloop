import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

import {
  createSignedHeaders,
  getRequiredSecret,
} from "./hmac";

const BATCH_SIZE = 10;
const REQUEST_TIMEOUT_MS = 15_000;

// ==================================================
// Retrieve the configured n8n webhook URL
// ==================================================

function getWebhookUrl(): URL {
  const value = process.env.N8N_WEBHOOK_URL;

  if (!value) {
    throw new Error(
      "N8N_WEBHOOK_URL is not configured"
    );
  }

  const url = new URL(value);

  if (
    url.protocol !== "http:" &&
    url.protocol !== "https:"
  ) {
    throw new Error("Invalid n8n webhook protocol");
  }

  if (url.username || url.password) {
    throw new Error(
      "Webhook URL must not contain credentials"
    );
  }

  return url;
}

// ==================================================
// Deliver pending automation events
// ==================================================

export const deliverPendingEvents = internalAction({
  args: {},

  handler: async (ctx): Promise<{
    recovered: number;
    processed: number;
    delivered: number;
    retried: number;
    failed: number;
    skipped: number;
  }> => {
    const url = getWebhookUrl();

    const secret = getRequiredSecret(
      "CONVEX_TO_N8N_SECRET"
    );

    // Recover events abandoned by interrupted workers.
    const recovery = await ctx.runMutation(
      internal.automation.recoverExpiredEvents,
      {}
    );

    const events = await ctx.runQuery(
      internal.automation.getDueEvents,
      {
        limit: BATCH_SIZE,
      }
    );

    let processed = 0;
    let delivered = 0;
    let retried = 0;
    let failed = 0;
    let skipped = 0;

    for (const candidate of events) {
      const leaseToken = crypto.randomUUID();

      // Atomically claim the event.
      const event = await ctx.runMutation(
        internal.automation.claimEvent,
        {
          eventId: candidate._id,
          leaseToken,
        }
      );

      if (!event) {
        skipped++;
        continue;
      }

      processed++;

      let timeout:
        | ReturnType<typeof setTimeout>
        | undefined;

      try {
        const headers = await createSignedHeaders(
          secret,
          "POST",
          url.pathname + url.search,
          event.payload
        );

        const controller = new AbortController();

        timeout = setTimeout(
          () => controller.abort(),
          REQUEST_TIMEOUT_MS
        );

        // Send the exact payload used for HMAC signing.
        const response = await fetch(url.toString(), {
          method: "POST",

          headers: {
            ...headers,
            "Idempotency-Key": event.eventId,
          },

          body: event.payload,

          signal: controller.signal,

          // Prevent forwarding signed requests
          // to unexpected redirect destinations.
          redirect: "error",
        });

        if (!response.ok) {
          throw new Error(
            `n8n returned HTTP ${response.status}`
          );
        }

        // Require acknowledgement after successful
        // workflow processing and notification writeback.
        const acknowledgement = await response.json();

        if (
          acknowledgement?.success !== true ||
          acknowledgement?.eventId !== event.eventId
        ) {
          throw new Error(
            "Invalid n8n delivery acknowledgement"
          );
        }

        const result = await ctx.runMutation(
          internal.automation.markDelivered,
          {
            eventId: event._id,
            leaseToken,
          }
        );

        if (!result.success) {
          skipped++;

          console.warn(
            "Delivery acknowledgement received but worker lease was lost",
            event.eventId
          );

          continue;
        }

        delivered++;

        console.log(
          "Automation event delivered",
          {
            eventId: event.eventId,
            attempts: event.attempts,
          }
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown delivery error";

        const result = await ctx.runMutation(
          internal.automation.markDeliveryFailed,
          {
            eventId: event._id,
            leaseToken,
            error: message,
          }
        );

        if (!result.success) {
          skipped++;
        } else if (result.willRetry) {
          retried++;
        } else {
          failed++;
        }

        console.error(
          "Automation delivery failed",
          {
            eventId: event.eventId,
            attempt: event.attempts,
            willRetry: result.willRetry,
          }
        );
      } finally {
        if (timeout !== undefined) {
          clearTimeout(timeout);
        }
      }
    }

    return {
      recovered: recovery.recovered,
      processed,
      delivered,
      retried,
      failed: failed + recovery.failed,
      skipped,
    };
  },
});