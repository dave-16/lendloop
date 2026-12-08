import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

import {
  getRequiredSecret,
  verifySignedRequest,
} from "./hmac";

import type { Id } from "./_generated/dataModel";

const http = httpRouter();

const MAX_BODY_SIZE = 16_384;

// ==================================================
// Shared JSON response helper
// ==================================================

function jsonResponse(
  data: unknown,
  status = 200
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// ==================================================
// Authenticate incoming n8n requests
// ==================================================

async function authenticate(
  request: Request,
  body: string
): Promise<boolean> {
  const secret = getRequiredSecret(
    "N8N_TO_CONVEX_SECRET"
  );

  return await verifySignedRequest(
    request,
    body,
    secret
  );
}

// ==================================================
// Read and limit request bodies
// ==================================================

async function readBody(
  request: Request
): Promise<string | null> {
  const reader = request.body?.getReader();

  if (!reader) {
    return "";
  }

  const decoder = new TextDecoder();

  let size = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      size += value.byteLength;

      if (size > MAX_BODY_SIZE) {
        await reader.cancel();
        return null;
      }

      body += decoder.decode(value, {
        stream: true,
      });
    }

    body += decoder.decode();

    return body;
  } finally {
    reader.releaseLock();
  }
}

// ==================================================
// Parse JSON safely
// ==================================================

function parseJsonObject(
  body: string
): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(body);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return null;
    }

    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

// ==================================================
// 1. Record loan event notification
// POST /automation/notifications
// ==================================================

http.route({
  path: "/automation/notifications",
  method: "POST",

  handler: httpAction(async (ctx, request) => {
    try {
      const body = await readBody(request);

      if (body === null) {
        return jsonResponse(
          {
            success: false,
            error: "Request body too large",
          },
          413
        );
      }

      if (!(await authenticate(request, body))) {
        return jsonResponse(
          {
            success: false,
            error: "Invalid or expired signature",
          },
          401
        );
      }

      const payload = parseJsonObject(body);

      if (
        !payload ||
        typeof payload.eventId !== "string" ||
        payload.eventId.length === 0 ||
        payload.eventId.length > 256
      ) {
        return jsonResponse(
          {
            success: false,
            error: "Invalid eventId",
          },
          400
        );
      }

      const result = await ctx.runMutation(
        internal.notifications.recordEventNotification,
        {
          eventId: payload.eventId,
        }
      );

      return jsonResponse(result);
    } catch {
      console.error(
        "Notification writeback failed"
      );

      return jsonResponse(
        {
          success: false,
          error: "Notification processing failed",
        },
        500
      );
    }
  }),
});

// ==================================================
// 2. Retrieve overdue loans
// GET /automation/overdue
// ==================================================

http.route({
  path: "/automation/overdue",
  method: "GET",

  handler: httpAction(async (ctx, request) => {
    try {
      if (!(await authenticate(request, ""))) {
        return jsonResponse(
          {
            success: false,
            error: "Invalid or expired signature",
          },
          401
        );
      }

      const result = await ctx.runQuery(
        internal.notifications.listOverdueLoans,
        {}
      );

      return jsonResponse({
        success: true,
        ...result,
      });
    } catch {
      console.error(
        "Overdue loan retrieval failed"
      );

      return jsonResponse(
        {
          success: false,
          error: "Unable to retrieve overdue loans",
        },
        500
      );
    }
  }),
});

// ==================================================
// 3. Record daily overdue reminder
// POST /automation/reminders
// ==================================================

http.route({
  path: "/automation/reminders",
  method: "POST",

  handler: httpAction(async (ctx, request) => {
    try {
      const body = await readBody(request);

      if (body === null) {
        return jsonResponse(
          {
            success: false,
            error: "Request body too large",
          },
          413
        );
      }

      if (!(await authenticate(request, body))) {
        return jsonResponse(
          {
            success: false,
            error: "Invalid or expired signature",
          },
          401
        );
      }

      const payload = parseJsonObject(body);

      if (
        !payload ||
        typeof payload.loanId !== "string" ||
        payload.loanId.length === 0 ||
        payload.loanId.length > 128 ||
        typeof payload.reminderDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(
          payload.reminderDate
        )
      ) {
        return jsonResponse(
          {
            success: false,
            error: "Invalid reminder payload",
          },
          400
        );
      }

      const result = await ctx.runMutation(
        internal.notifications.recordOverdueReminder,
        {
          loanId: payload.loanId as Id<"loans">,
          reminderDate: payload.reminderDate,
        }
      );

      return jsonResponse(result);
    } catch {
      console.error(
        "Overdue reminder writeback failed"
      );

      return jsonResponse(
        {
          success: false,
          error: "Reminder processing failed",
        },
        500
      );
    }
  }),
});

export default http;