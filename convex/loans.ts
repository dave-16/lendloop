import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./auth";
import { enqueueLoanEvent } from "./automation";

import type { Doc } from "./_generated/dataModel";

// ==================================================
// Date and reservation validation
// ==================================================

function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function validateDateRange(
  startDate: string,
  endDate: string
) {
  if (
    !isValidDate(startDate) ||
    !isValidDate(endDate)
  ) {
    throw new Error("Invalid date format");
  }

  if (startDate < getToday()) {
    throw new Error(
      "Borrowing cannot start in the past"
    );
  }

  if (endDate < startDate) {
    throw new Error(
      "End date cannot be before the start date"
    );
  }

  const duration =
    (new Date(endDate).getTime() -
      new Date(startDate).getTime()) /
      86400000 +
    1;

  if (duration > 30) {
    throw new Error(
      "Borrowing period cannot exceed 30 days"
    );
  }
}

function datesOverlap(
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string
): boolean {
  return (
    firstStart <= secondEnd &&
    secondStart <= firstEnd
  );
}

function isOverdue(
  loan: Doc<"loans">
): boolean {
  return (
    loan.status === "approved" &&
    loan.endDate < getToday()
  );
}

function validateToolAvailability(
  tool: Doc<"tools">
) {
  if (tool.isArchived) {
    throw new Error(
      "This tool listing has been archived"
    );
  }

  if (!tool.isAvailable) {
    throw new Error(
      "This tool is currently unavailable"
    );
  }
}

function validateReservation(
  loans: Doc<"loans">[],
  startDate: string,
  endDate: string
) {
  if (loans.some(isOverdue)) {
    throw new Error(
      "This tool has an overdue loan and must be returned first"
    );
  }

  const hasConflict = loans.some(
    (loan) =>
      loan.status === "approved" &&
      datesOverlap(
        startDate,
        endDate,
        loan.startDate,
        loan.endDate
      )
  );

  if (hasConflict) {
    throw new Error(
      "This tool is already reserved for the selected dates"
    );
  }
}

// ==================================================
// 1. Create a borrowing request
// ==================================================

export const request = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },

  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);

    const tool = await ctx.db.get(args.toolId);

    if (!tool) {
      throw new Error("Tool not found");
    }

    if (tool.ownerId === borrower._id) {
      throw new Error(
        "You cannot borrow your own tool"
      );
    }

    validateToolAvailability(tool);

    validateDateRange(
      args.startDate,
      args.endDate
    );

    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) =>
        q.eq("toolId", args.toolId)
      )
      .collect();

    validateReservation(
      existingLoans,
      args.startDate,
      args.endDate
    );

    const duplicateRequest = existingLoans.some(
      (loan) =>
        loan.borrowerId === borrower._id &&
        (
          loan.status === "pending" ||
          loan.status === "approved"
        ) &&
        datesOverlap(
          args.startDate,
          args.endDate,
          loan.startDate,
          loan.endDate
        )
    );

    if (duplicateRequest) {
      throw new Error(
        "You already have a request for this tool during the selected dates"
      );
    }

    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      ownerId: tool.ownerId,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
    });

    // Create notification event in the same transaction.
    await enqueueLoanEvent(
      ctx,
      loanId,
      "loan.requested"
    );

    return loanId;
  },
});

// ==================================================
// 2. Approve a borrowing request
// ==================================================

export const approve = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error(
        "Loan not found or access denied"
      );
    }

    if (loan.status !== "pending") {
      throw new Error(
        "Only pending requests can be approved"
      );
    }

    const tool = await ctx.db.get(loan.toolId);

    if (!tool || tool.ownerId !== user._id) {
      throw new Error(
        "Tool not found or access denied"
      );
    }

    validateToolAvailability(tool);

    validateDateRange(
      loan.startDate,
      loan.endDate
    );

    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) =>
        q.eq("toolId", loan.toolId)
      )
      .collect();

    validateReservation(
      existingLoans.filter(
        (existing) => existing._id !== loan._id
      ),
      loan.startDate,
      loan.endDate
    );

    await ctx.db.patch(loan._id, {
      status: "approved",
    });

    // Notify the borrower.
    await enqueueLoanEvent(
      ctx,
      loan._id,
      "loan.approved"
    );

    return {
      success: true,
      loanId: loan._id,
      status: "approved",
    };
  },
});

// ==================================================
// 3. Decline a borrowing request
// ==================================================

export const decline = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error(
        "Loan not found or access denied"
      );
    }

    if (loan.status !== "pending") {
      throw new Error(
        "Only pending requests can be declined"
      );
    }

    await ctx.db.patch(loan._id, {
      status: "declined",
    });

    // Notify the borrower.
    await enqueueLoanEvent(
      ctx,
      loan._id,
      "loan.declined"
    );

    return {
      success: true,
      loanId: loan._id,
      status: "declined",
    };
  },
});

// ==================================================
// 4. Mark a borrowed tool as returned
// ==================================================

export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error(
        "Loan not found or access denied"
      );
    }

    // Idempotent return operation.
    if (loan.status === "returned") {
      return {
        success: true,
        loanId: loan._id,
        status: "returned",
      };
    }

    if (loan.status !== "approved") {
      throw new Error(
        "Only approved loans can be marked as returned"
      );
    }

    if (getToday() < loan.startDate) {
      throw new Error(
        "Cannot return a tool before the loan start date"
      );
    }

    await ctx.db.patch(loan._id, {
      status: "returned",
    });

    // Notify the borrower that the return was recorded.
    await enqueueLoanEvent(
      ctx,
      loan._id,
      "loan.returned"
    );

    return {
      success: true,
      loanId: loan._id,
      status: "returned",
    };
  },
});

// ==================================================
// 5. Retrieve my borrowing requests
// ==================================================

export const listMyRequests = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) =>
        q.eq("borrowerId", user._id)
      )
      .order("desc")
      .collect();

    return await Promise.all(
      loans.map(async (loan) => {
        const tool = await ctx.db.get(loan.toolId);
        const owner = await ctx.db.get(loan.ownerId);

        return {
          _id: loan._id,
          toolId: loan.toolId,

          toolName:
            tool?.name ?? "Removed tool",

          category:
            tool?.category ?? "Unknown",

          lenderName:
            owner?.name ?? "Unknown lender",

          trustedLender:
            owner?.trustedLender ?? false,

          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
          createdAt: loan._creationTime,
          lastReminderAt: loan.lastReminderAt,

          isArchived:
            tool?.isArchived ?? false,
        };
      })
    );
  },
});

// ==================================================
// 6. Retrieve incoming borrowing requests
// ==================================================

export const listIncomingRequests = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const loans = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) =>
        q.eq("ownerId", user._id)
      )
      .order("desc")
      .collect();

    return await Promise.all(
      loans.map(async (loan) => {
        const tool = await ctx.db.get(loan.toolId);

        const borrower = await ctx.db.get(
          loan.borrowerId
        );

        return {
          _id: loan._id,
          toolId: loan.toolId,

          toolName:
            tool?.name ?? "Removed tool",

          category:
            tool?.category ?? "Unknown",

          borrowerName:
            borrower?.name ?? "Unknown borrower",

          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
          createdAt: loan._creationTime,
          lastReminderAt: loan.lastReminderAt,

          isArchived:
            tool?.isArchived ?? false,
        };
      })
    );
  },
});