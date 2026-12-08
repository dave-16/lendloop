import {
  internalMutation,
  internalQuery,
} from "./_generated/server";

import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

// ==================================================
// Configuration
// ==================================================

const MAX_ATTEMPTS = 5;
const LEASE_DURATION_MS = 2 * 60 * 1000;
const INITIAL_RETRY_DELAY_MS = 30 * 1000;
const MAX_RETRY_DELAY_MS = 15 * 60 * 1000;

export type LoanEventType =
  | "loan.requested"
  | "loan.approved"
  | "loan.declined"
  | "loan.returned";

// ==================================================
// 1. Transactional event creation
// ==================================================

export async function enqueueLoanEvent(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  eventType: LoanEventType
) {
  // Each lifecycle transition has a stable event ID.
  const eventId = `${loanId}:${eventType}`;

  const existing = await ctx.db
    .query("automationEvents")
    .withIndex("by_event_id", (q) =>
      q.eq("eventId", eventId)
    )
    .unique();

  if (existing) {
    return existing._id;
  }

  const loan = await ctx.db.get(loanId);

  if (!loan) {
    throw new Error(
      "Cannot create automation event: loan not found"
    );
  }

  const expectedStatus = {
    "loan.requested": "pending",
    "loan.approved": "approved",
    "loan.declined": "declined",
    "loan.returned": "returned",
  } as const;

  if (loan.status !== expectedStatus[eventType]) {
    throw new Error(
      "Automation event does not match loan status"
    );
  }

  const tool = await ctx.db.get(loan.toolId);

  if (!tool) {
    throw new Error(
      "Cannot create automation event: tool not found"
    );
  }

  // Notify the lender when a request is created.
  // Notify the borrower for subsequent status changes.
  const recipientId =
    eventType === "loan.requested"
      ? loan.ownerId
      : loan.borrowerId;

  const now = Date.now();

  // Minimal immutable event payload.
  const payload = JSON.stringify({
    version: 1,
    eventId,
    eventType,
    occurredAt: now,

    loanId: loan._id,

    tool: {
      id: tool._id,
      name: tool.name,
      category: tool.category,
    },

    loan: {
      startDate: loan.startDate,
      endDate: loan.endDate,
      status: loan.status,
    },

    recipientId,
  });

 const automationEventId = await ctx.db.insert(
  "automationEvents",
  {
    eventId,
    eventType,
    loanId,
    payload,

    status: "pending",

    attempts: 0,
    maxAttempts: MAX_ATTEMPTS,

    nextAttemptAt: now,

    createdAt: now,
    updatedAt: now,
  }
);

// Trigger immediate notification delivery after
// the current database transaction commits.
await ctx.scheduler.runAfter(
  0,
  internal.automationWorker.deliverPendingEvents,
  {}
);

return automationEventId;
}

// ==================================================
// 2. Calculate exponential retry delay
// ==================================================

function getRetryDelay(attempts: number): number {
  return Math.min(
    INITIAL_RETRY_DELAY_MS *
      Math.pow(2, Math.max(0, attempts - 1)),
    MAX_RETRY_DELAY_MS
  );
}

// ==================================================
// 3. Retrieve events ready for delivery
// ==================================================

export const getDueEvents = internalQuery({
  args: {
    limit: v.optional(v.number()),
  },

  handler: async (ctx, args) => {
    const now = Date.now();

    const limit = Math.max(
      1,
      Math.min(50, Math.floor(args.limit ?? 10))
    );

    const events = await ctx.db
      .query("automationEvents")
      .withIndex(
        "by_status_next_attempt",
        (q) =>
          q
            .eq("status", "pending")
            .lte("nextAttemptAt", now)
      )
      .take(limit);

    return events.map((event) => ({
      _id: event._id,
      eventId: event.eventId,
    }));
  },
});

// ==================================================
// 4. Claim an event for delivery
// ==================================================

export const claimEvent = internalMutation({
  args: {
    eventId: v.id("automationEvents"),
    leaseToken: v.string(),
  },

  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);

    if (!event) {
      return null;
    }

    if (event.status !== "pending") {
      return null;
    }

    const now = Date.now();

    if (event.nextAttemptAt > now) {
      return null;
    }

    if (event.attempts >= event.maxAttempts) {
      await ctx.db.patch(event._id, {
        status: "failed",
        updatedAt: now,
        lastError: "Maximum delivery attempts exceeded",
      });

      return null;
    }

    if (args.leaseToken.length < 16) {
      throw new Error("Invalid worker lease token");
    }

    const attempts = event.attempts + 1;

    await ctx.db.patch(event._id, {
      status: "processing",

      attempts,

      lastAttemptAt: now,
      updatedAt: now,

      leaseToken: args.leaseToken,
      leaseExpiresAt: now + LEASE_DURATION_MS,
    });

    return {
      _id: event._id,
      eventId: event.eventId,
      eventType: event.eventType,
      payload: event.payload,
      attempts,
      maxAttempts: event.maxAttempts,
      leaseToken: args.leaseToken,
    };
  },
});

// ==================================================
// 5. Mark an event successfully delivered
// ==================================================

export const markDelivered = internalMutation({
  args: {
    eventId: v.id("automationEvents"),
    leaseToken: v.string(),
  },

  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);

    if (!event) {
      return { success: false };
    }

    if (event.status === "delivered") {
      return {
        success: true,
        alreadyDelivered: true,
      };
    }

    const now = Date.now();

    if (
      event.status !== "processing" ||
      event.leaseToken !== args.leaseToken ||
      (event.leaseExpiresAt ?? 0) <= now
    ) {
      return { success: false };
    }

    await ctx.db.patch(event._id, {
      status: "delivered",

      deliveredAt: now,
      updatedAt: now,

      leaseToken: undefined,
      leaseExpiresAt: undefined,
      lastError: undefined,
    });

    return {
      success: true,
      alreadyDelivered: false,
    };
  },
});

// ==================================================
// 6. Record failed delivery and schedule retry
// ==================================================

export const markDeliveryFailed = internalMutation({
  args: {
    eventId: v.id("automationEvents"),
    leaseToken: v.string(),
    error: v.string(),
  },

  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);

    const now = Date.now();

    if (
      !event ||
      event.status !== "processing" ||
      event.leaseToken !== args.leaseToken ||
      (event.leaseExpiresAt ?? 0) <= now
    ) {
      return {
        success: false,
        willRetry: false,
      };
    }

    const exhausted =
      event.attempts >= event.maxAttempts;

    const retryDelay = getRetryDelay(
      event.attempts
    );

    const nextAttemptAt = exhausted
      ? now
      : now + retryDelay;

    await ctx.db.patch(event._id, {
      status: exhausted ? "failed" : "pending",

      nextAttemptAt,
      updatedAt: now,

      lastError: args.error.slice(0, 1000),

      leaseToken: undefined,
      leaseExpiresAt: undefined,
    });

    return {
      success: true,
      willRetry: !exhausted,
      nextAttemptAt,
    };
  },
});

// ==================================================
// 7. Recover expired worker leases
// ==================================================

export const recoverExpiredEvents = internalMutation({
  args: {},

  handler: async (ctx) => {
    const now = Date.now();

    const expiredEvents = await ctx.db
      .query("automationEvents")
      .withIndex(
        "by_status_lease",
        (q) =>
          q
            .eq("status", "processing")
            .lte("leaseExpiresAt", now)
      )
      .take(50);

    let recovered = 0;
    let failed = 0;

    for (const event of expiredEvents) {
      const exhausted =
        event.attempts >= event.maxAttempts;

      await ctx.db.patch(event._id, {
        status: exhausted ? "failed" : "pending",

        nextAttemptAt: exhausted
          ? now
          : now + getRetryDelay(event.attempts),

        updatedAt: now,

        lastError:
          "Worker lease expired before delivery completed",

        leaseToken: undefined,
        leaseExpiresAt: undefined,
      });

      if (exhausted) {
        failed++;
      } else {
        recovered++;
      }
    }

    return {
      recovered,
      failed,
    };
  },
});

// ==================================================
// 8. Internal automation statistics
// ==================================================

export const getAutomationStats = internalQuery({
  args: {},

  handler: async (ctx) => {
    const events = await ctx.db
      .query("automationEvents")
      .collect();

    return {
      total: events.length,

      pending: events.filter(
        (event) => event.status === "pending"
      ).length,

      processing: events.filter(
        (event) => event.status === "processing"
      ).length,

      delivered: events.filter(
        (event) => event.status === "delivered"
      ).length,

      failed: events.filter(
        (event) => event.status === "failed"
      ).length,

      totalAttempts: events.reduce(
        (total, event) =>
          total + event.attempts,
        0
      ),
    };
  },
});