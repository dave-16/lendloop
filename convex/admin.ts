import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./auth";
import type { Doc } from "./_generated/dataModel";

type AvailabilityStatus =
  | "available"
  | "on_loan"
  | "overdue"
  | "unavailable"
  | "archived";

// ==================================================
// Shared availability calculation
// ==================================================

function getAvailabilityStatus(
  tool: Doc<"tools">,
  loans: Doc<"loans">[],
  today: string
): AvailabilityStatus {
  if (tool.isArchived) {
    return "archived";
  }

  if (!tool.isAvailable) {
    return "unavailable";
  }

  const approvedLoans = loans.filter(
    (loan) => loan.status === "approved"
  );

  const hasOverdueLoan = approvedLoans.some(
    (loan) => loan.endDate < today
  );

  if (hasOverdueLoan) {
    return "overdue";
  }

  const hasCurrentLoan = approvedLoans.some(
    (loan) =>
      loan.startDate <= today &&
      loan.endDate >= today
  );

  if (hasCurrentLoan) {
    return "on_loan";
  }

  return "available";
}

// ==================================================
// 1. Platform statistics
// ==================================================

export const getStats = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [users, tools, loans] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("tools").collect(),
      ctx.db.query("loans").collect(),
    ]);

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    // Group loans by tool for efficient lookup.
    const loansByTool = new Map<
      string,
      Doc<"loans">[]
    >();

    for (const loan of loans) {
      const existing =
        loansByTool.get(loan.toolId) ?? [];

      existing.push(loan);

      loansByTool.set(loan.toolId, existing);
    }

    const toolStatuses = tools.map((tool) =>
      getAvailabilityStatus(
        tool,
        loansByTool.get(tool._id) ?? [],
        today
      )
    );

    return {
      totalUsers: users.length,

      trustedLenders: users.filter(
        (user) => user.trustedLender
      ).length,

      totalTools: tools.length,

      activeTools: toolStatuses.filter(
        (status) => status !== "archived"
      ).length,

      availableTools: toolStatuses.filter(
        (status) => status === "available"
      ).length,

      onLoanTools: toolStatuses.filter(
        (status) => status === "on_loan"
      ).length,

      overdueTools: toolStatuses.filter(
        (status) => status === "overdue"
      ).length,

      archivedTools: toolStatuses.filter(
        (status) => status === "archived"
      ).length,

      unavailableTools: toolStatuses.filter(
        (status) => status === "unavailable"
      ).length,

      totalLoans: loans.length,

      pendingLoans: loans.filter(
        (loan) => loan.status === "pending"
      ).length,

      approvedLoans: loans.filter(
        (loan) => loan.status === "approved"
      ).length,

      declinedLoans: loans.filter(
        (loan) => loan.status === "declined"
      ).length,

      returnedLoans: loans.filter(
        (loan) => loan.status === "returned"
      ).length,

      overdueLoans: loans.filter(
        (loan) =>
          loan.status === "approved" &&
          loan.endDate < today
      ).length,
    };
  },
});

// ==================================================
// 2. Registered users
// ==================================================

export const listUsers = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const users = await ctx.db
      .query("users")
      .order("desc")
      .collect();

    return users.map((user) => ({
      _id: user._id,
      name: user.name,
      role: user.role,
      trustedLender: user.trustedLender,
      createdAt: user._creationTime,
    }));
  },
});

// ==================================================
// 3. Trusted Lender management
// ==================================================

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    trusted: v.boolean(),
  },

  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);

    if (admin._id === args.userId) {
      throw new Error(
        "You cannot change your own trusted lender status"
      );
    }

    const user = await ctx.db.get(args.userId);

    if (!user) {
      throw new Error("User not found");
    }

    if (user.trustedLender !== args.trusted) {
      await ctx.db.patch(args.userId, {
        trustedLender: args.trusted,
      });
    }

    return {
      success: true,
      userId: args.userId,
      trustedLender: args.trusted,
    };
  },
});

// ==================================================
// 4. All tool listings with dynamic availability
// ==================================================

export const listTools = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const tools = await ctx.db
      .query("tools")
      .order("desc")
      .collect();

    return await Promise.all(
      tools.map(async (tool) => {
        const [owner, loans] = await Promise.all([
          ctx.db.get(tool.ownerId),

          ctx.db
            .query("loans")
            .withIndex("by_tool", (q) =>
              q.eq("toolId", tool._id)
            )
            .collect(),
        ]);

        const availabilityStatus =
          getAvailabilityStatus(
            tool,
            loans,
            today
          );

        const approvedLoans = loans.filter(
          (loan) => loan.status === "approved"
        );

        const overdueLoan = approvedLoans.find(
          (loan) => loan.endDate < today
        );

        const currentLoan = approvedLoans.find(
          (loan) =>
            loan.startDate <= today &&
            loan.endDate >= today
        );

        const upcomingLoans = approvedLoans
          .filter((loan) => loan.startDate > today)
          .sort((a, b) =>
            a.startDate.localeCompare(b.startDate)
          );

        const nextReservation = upcomingLoans[0];

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,

          // Dynamic availability
          isAvailable:
            availabilityStatus === "available",

          availabilityStatus,

          expectedReturnDate:
            overdueLoan?.endDate ??
            currentLoan?.endDate ??
            null,

          nextReservationStart:
            nextReservation?.startDate ?? null,

          nextReservationEnd:
            nextReservation?.endDate ?? null,

          upcomingReservationCount:
            upcomingLoans.length,

          // Archive information
          isArchived: tool.isArchived ?? false,
          archivedAt: tool.archivedAt,
          archivedBy: tool.archivedBy,

          // Owner information
          ownerName:
            owner?.name ?? "Unknown owner",

          trustedLender:
            owner?.trustedLender ?? false,

          createdAt: tool._creationTime,
        };
      })
    );
  },
});

// ==================================================
// 5. All platform loans
// ==================================================

export const listLoans = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const loans = await ctx.db
      .query("loans")
      .order("desc")
      .collect();

    return await Promise.all(
      loans.map(async (loan) => {
        const [tool, owner, borrower] =
          await Promise.all([
            ctx.db.get(loan.toolId),
            ctx.db.get(loan.ownerId),
            ctx.db.get(loan.borrowerId),
          ]);

        return {
          _id: loan._id,
          toolId: loan.toolId,

          toolName:
            tool?.name ?? "Removed tool",

          category:
            tool?.category ?? "Unknown",

          lenderName:
            owner?.name ?? "Unknown lender",

          borrowerName:
            borrower?.name ?? "Unknown borrower",

          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,

          lastReminderAt: loan.lastReminderAt,

          isArchived:
            tool?.isArchived ?? false,

          createdAt: loan._creationTime,
        };
      })
    );
  },
});