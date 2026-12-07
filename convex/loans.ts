import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./auth";

// Validate a calendar date in YYYY-MM-DD format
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

// Validate the requested borrowing period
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

  const today = new Date()
    .toISOString()
    .slice(0, 10);

  if (startDate < today) {
    throw new Error(
      "Borrowing cannot start in the past"
    );
  }

  if (endDate < startDate) {
    throw new Error(
      "End date cannot be before the start date"
    );
  }

  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();

  const duration =
    (end - start) / (1000 * 60 * 60 * 24) + 1;

  if (duration > 30) {
    throw new Error(
      "Borrowing period cannot exceed 30 days"
    );
  }
}

// Check whether two date ranges overlap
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

// Create a borrowing request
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

    // Prevent users from borrowing their own tools
    if (tool.ownerId === borrower._id) {
      throw new Error(
        "You cannot borrow your own tool"
      );
    }

    if (!tool.isAvailable) {
      throw new Error(
        "This tool is currently unavailable"
      );
    }

    validateDateRange(
      args.startDate,
      args.endDate
    );

    // Retrieve existing requests for this tool
    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) =>
        q.eq("toolId", args.toolId)
      )
      .collect();

    // Prevent overlapping approved reservations
    const conflictingLoan = existingLoans.find(
      (loan) =>
        loan.status === "approved" &&
        datesOverlap(
          args.startDate,
          args.endDate,
          loan.startDate,
          loan.endDate
        )
    );

    if (conflictingLoan) {
      throw new Error(
        "This tool is already reserved for the selected dates"
      );
    }

    // Prevent duplicate or overlapping requests
    // from the same borrower
    const duplicateRequest = existingLoans.find(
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

    // Create the request with server-controlled ownership
    return await ctx.db.insert("loans", {
      toolId: tool._id,
      ownerId: tool.ownerId,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
    });
  },


});




// Approve a borrowing request
export const approve = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error("Loan not found or access denied");
    }

    // Only pending requests can be approved
    if (loan.status !== "pending") {
      throw new Error(
        "Only pending requests can be approved"
      );
    }

    const tool = await ctx.db.get(loan.toolId);

    if (!tool || tool.ownerId !== user._id) {
      throw new Error("Tool not found or access denied");
    }

    if (!tool.isAvailable) {
      throw new Error("This tool is unavailable");
    }

    // Revalidate dates before approval
    validateDateRange(
      loan.startDate,
      loan.endDate
    );

    // Check for competing approved reservations
    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) =>
        q.eq("toolId", loan.toolId)
      )
      .collect();

    const conflictingLoan = existingLoans.find(
      (existing) =>
        existing._id !== loan._id &&
        existing.status === "approved" &&
        datesOverlap(
          loan.startDate,
          loan.endDate,
          existing.startDate,
          existing.endDate
        )
    );

    if (conflictingLoan) {
      throw new Error(
        "Cannot approve: this tool is already reserved for overlapping dates"
      );
    }

    await ctx.db.patch(loan._id, {
      status: "approved",
    });

    return {
      success: true,
      loanId: loan._id,
      status: "approved",
    };
  },
});



// Decline a borrowing request
export const decline = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error("Loan not found or access denied");
    }

    // Only pending requests can be declined
    if (loan.status !== "pending") {
      throw new Error(
        "Only pending requests can be declined"
      );
    }

    await ctx.db.patch(loan._id, {
      status: "declined",
    });

    return {
      success: true,
      loanId: loan._id,
      status: "declined",
    };
  },
});



// Mark a borrowed tool as returned
export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error("Loan not found or access denied");
    }

    // Make repeated return requests safe
    if (loan.status === "returned") {
      return {
        success: true,
        loanId: loan._id,
        status: "returned",
      };
    }

    // Only approved loans can be returned
    if (loan.status !== "approved") {
      throw new Error(
        "Only approved loans can be marked as returned"
      );
    }

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    // Prevent marking future reservations as returned
    if (today < loan.startDate) {
      throw new Error(
        "Cannot return a tool before the loan start date"
      );
    }

    await ctx.db.patch(loan._id, {
      status: "returned",
    });

    return {
      success: true,
      loanId: loan._id,
      status: "returned",
    };
  },
});



// Mark a borrowed tool as returned
export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);

    if (!loan || loan.ownerId !== user._id) {
      throw new Error("Loan not found or access denied");
    }

    // Make repeated return requests safe
    if (loan.status === "returned") {
      return {
        success: true,
        loanId: loan._id,
        status: "returned",
      };
    }

    // Only approved loans can be returned
    if (loan.status !== "approved") {
      throw new Error(
        "Only approved loans can be marked as returned"
      );
    }

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    // Prevent marking future reservations as returned
    if (today < loan.startDate) {
      throw new Error(
        "Cannot return a tool before the loan start date"
      );
    }

    await ctx.db.patch(loan._id, {
      status: "returned",
    });

    return {
      success: true,
      loanId: loan._id,
      status: "returned",
    };
  },
});