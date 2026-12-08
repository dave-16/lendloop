import {
  internalMutation,
  internalQuery,
  query,
  mutation,
} from "./_generated/server";

import { requireUser } from "./auth";

import { v } from "convex/values";

// ==================================================
// 1. Record a loan event notification
// ==================================================

export const recordEventNotification = internalMutation({
  args: {
    eventId: v.string(),
  },

  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_id", (q) =>
        q.eq("eventId", args.eventId)
      )
      .unique();

    if (!event) {
      throw new Error("Automation event not found");
    }

    const idempotencyKey = `notification:${event.eventId}`;

    // Prevent duplicate notification writebacks.
    const existing = await ctx.db
      .query("notifications")
      .withIndex("by_idempotency_key", (q) =>
        q.eq("idempotencyKey", idempotencyKey)
      )
      .unique();

    if (existing) {
      return {
        success: true,
        duplicate: true,
        eventId: event.eventId,
        notificationId: existing._id,
      };
    }

    const loan = await ctx.db.get(event.loanId);

    if (!loan) {
      throw new Error("Loan not found");
    }

    const payload = JSON.parse(event.payload);

    const toolName =
      payload.tool?.name ?? "Unknown tool";

    const recipientId =
      event.eventType === "loan.requested"
        ? loan.ownerId
        : loan.borrowerId;

    let message: string;

    switch (event.eventType) {
      case "loan.requested":
        message =
          `A borrowing request was submitted for ${toolName} ` +
          `from ${loan.startDate} to ${loan.endDate}.`;
        break;

      case "loan.approved":
        message =
          `Your borrowing request for ${toolName} has been approved.`;
        break;

      case "loan.declined":
        message =
          `Your borrowing request for ${toolName} has been declined.`;
        break;

      case "loan.returned":
        message =
          `The return of ${toolName} has been recorded successfully.`;
        break;
    }

    const now = Date.now();

    const notificationId = await ctx.db.insert(
      "notifications",
      {
        idempotencyKey,

        loanId: loan._id,
        eventId: event.eventId,
        recipientId,

        notificationType: event.eventType,
        channel: "mock",
        status: "sent",

        message,

        createdAt: now,
        updatedAt: now,
        sentAt: now,
      }
    );

    return {
      success: true,
      duplicate: false,
      eventId: event.eventId,
      notificationId,
    };
  },
});

// ==================================================
// 2. Retrieve overdue loans requiring reminders
// ==================================================

export const listOverdueLoans = internalQuery({
  args: {},

  handler: async (ctx) => {
    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) =>
        q.eq("status", "approved")
      )
      .collect();

    const overdueLoans = approvedLoans.filter(
      (loan) => loan.endDate < today
    );

    const results = await Promise.all(
      overdueLoans.map(async (loan) => {
        const idempotencyKey =
          `overdue:${loan._id}:${today}`;

        const existing = await ctx.db
          .query("notifications")
          .withIndex("by_idempotency_key", (q) =>
            q.eq(
              "idempotencyKey",
              idempotencyKey
            )
          )
          .unique();

        // This loan has already received today's
        // reminder.
        if (existing?.status === "sent") {
          return null;
        }

        const tool = await ctx.db.get(loan.toolId);

        const daysOverdue = Math.floor(
          (new Date(today).getTime() -
            new Date(loan.endDate).getTime()) /
            86400000
        );

        return {
          loanId: loan._id,

          borrowerId: loan.borrowerId,

          toolName:
            tool?.name ?? "Removed tool",

          endDate: loan.endDate,

          daysOverdue,

          reminderDate: today,

          idempotencyKey,
        };
      })
    );

    return {
      date: today,

      loans: results.filter(
        (loan) => loan !== null
      ),
    };
  },
});

// ==================================================
// 3. Record an overdue reminder
// ==================================================

export const recordOverdueReminder = internalMutation({
  args: {
    loanId: v.id("loans"),
    reminderDate: v.string(),
  },

  handler: async (ctx, args) => {
    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const idempotencyKey =
      `overdue:${args.loanId}:${args.reminderDate}`;

    // Check for an existing successful reminder first.
    // Repeated requests must return the same result.
    const existing = await ctx.db
      .query("notifications")
      .withIndex("by_idempotency_key", (q) =>
        q.eq("idempotencyKey", idempotencyKey)
      )
      .unique();

    if (existing?.status === "sent") {
      return {
        success: true,
        duplicate: true,
        skipped: false,
        notificationId: existing._id,
      };
    }

    // New reminders must use today's UTC date.
    if (args.reminderDate !== today) {
      return {
        success: true,
        duplicate: false,
        skipped: true,
        reason: "Reminder date has expired",
      };
    }

    const loan = await ctx.db.get(args.loanId);

    if (!loan) {
      throw new Error("Loan not found");
    }

    // Revalidate the loan before recording a reminder.
    // It may have been returned since n8n retrieved it.
    if (
      loan.status !== "approved" ||
      loan.endDate >= today
    ) {
      return {
        success: true,
        duplicate: false,
        skipped: true,
        reason: "Loan is no longer overdue",
      };
    }

    const tool = await ctx.db.get(loan.toolId);

    const toolName =
      tool?.name ?? "Removed tool";

    const message =
      `Reminder: ${toolName} was due on ` +
      `${loan.endDate}. Please arrange its return.`;

    const now = Date.now();

    let notificationId;

    if (existing) {
      notificationId = existing._id;

      await ctx.db.patch(existing._id, {
        status: "sent",
        updatedAt: now,
        sentAt: now,
        message,
        lastError: undefined,
      });
    } else {
      notificationId = await ctx.db.insert(
        "notifications",
        {
          idempotencyKey,

          loanId: loan._id,
          recipientId: loan.borrowerId,

          notificationType: "loan.overdue",
          channel: "mock",
          status: "sent",

          message,

          reminderDate: today,

          createdAt: now,
          updatedAt: now,
          sentAt: now,
        }
      );
    }

    // Update the loan and notification in the same
    // transaction.
    await ctx.db.patch(loan._id, {
      lastReminderAt: now,
    });

    return {
      success: true,
      duplicate: false,
      skipped: false,
      notificationId,
    };
  },
});

// ==================================================
// 4. Internal notification statistics
// ==================================================

export const getNotificationStats = internalQuery({
  args: {},

  handler: async (ctx) => {
    const notifications = await ctx.db
      .query("notifications")
      .collect();

    return {
      total: notifications.length,

      sent: notifications.filter(
        (item) => item.status === "sent"
      ).length,

      failed: notifications.filter(
        (item) => item.status === "failed"
      ).length,

      pending: notifications.filter(
        (item) => item.status === "pending"
      ).length,

      overdueReminders: notifications.filter(
        (item) =>
          item.notificationType === "loan.overdue" &&
          item.status === "sent"
      ).length,

      eventNotifications: notifications.filter(
        (item) =>
          item.notificationType !== "loan.overdue" &&
          item.status === "sent"
      ).length,
    };
  },
});

// ==================================================
// 5. Retrieve current user's notifications
// ==================================================

export const listMine = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_recipient", (q) =>
        q.eq("recipientId", user._id)
      )
      .filter((q) =>
        q.eq(q.field("status"), "sent")
      )
      .order("desc")
      .take(50);

    return notifications.map((notification) => ({
      _id: notification._id,

      loanId: notification.loanId,

      type: notification.notificationType,

      message: notification.message,

      createdAt: notification.createdAt,

      sentAt: notification.sentAt,

      readAt: notification.readAt,

      isRead: notification.readAt !== undefined,
    }));
  },
});

// ==================================================
// 6. Count unread notifications
// ==================================================

export const unreadCount = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_recipient_read", (q) =>
        q
          .eq("recipientId", user._id)
          .eq("readAt", undefined)
      )
      .filter((q) =>
        q.eq(q.field("status"), "sent")
      )
      .take(100);

    return notifications.length;
  },
});

// ==================================================
// 7. Mark an individual notification as read
// ==================================================

export const markAsRead = mutation({
  args: {
    notificationId: v.id("notifications"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const notification = await ctx.db.get(
      args.notificationId
    );

    if (
      !notification ||
      notification.recipientId !== user._id ||
      notification.status !== "sent"
    ) {
      throw new Error(
        "Notification not found or access denied"
      );
    }

    // Idempotent: do not change the original read time.
    if (notification.readAt !== undefined) {
      return {
        success: true,
        alreadyRead: true,
      };
    }

    await ctx.db.patch(notification._id, {
      readAt: Date.now(),
    });

    return {
      success: true,
      alreadyRead: false,
    };
  },
});

// ==================================================
// 8. Mark notifications as read in batches
// ==================================================

export const markAllAsRead = mutation({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_recipient_read", (q) =>
        q
          .eq("recipientId", user._id)
          .eq("readAt", undefined)
      )
      .filter((q) =>
        q.eq(q.field("status"), "sent")
      )
      .take(101);

    const batch = notifications.slice(0, 100);

    const now = Date.now();

    for (const notification of batch) {
      await ctx.db.patch(notification._id, {
        readAt: now,
      });
    }

    return {
      success: true,
      markedCount: batch.length,
      hasMore: notifications.length > 100,
    };
  },
});