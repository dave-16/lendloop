import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./auth";

// ==================================================
// 1. Retrieve platform statistics
// ==================================================

export const getStats = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const users = await ctx.db.query("users").collect();
    const tools = await ctx.db.query("tools").collect();
    const loans = await ctx.db.query("loans").collect();

    const today = new Date().toISOString().slice(0, 10);

    return {
      totalUsers: users.length,

      trustedLenders: users.filter(
        (user) => user.trustedLender
      ).length,

      totalTools: tools.length,

      availableTools: tools.filter(
        (tool) => tool.isAvailable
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
// 2. Retrieve registered users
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
// 3. Assign or revoke Trusted Lender status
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

    // Idempotent operation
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
// 4. Retrieve all tool listings
// ==================================================

export const listTools = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const tools = await ctx.db
      .query("tools")
      .order("desc")
      .collect();

    return await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          isAvailable: tool.isAvailable,

          // Archive metadata
          isArchived: tool.isArchived ?? false,
          archivedAt: tool.archivedAt,

          ownerName: owner?.name ?? "Unknown owner",
          trustedLender: owner?.trustedLender ?? false,
          createdAt: tool._creationTime,
        };
      })
    );
  },
});
// ==================================================
// 5. Retrieve all platform loans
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
          toolName: tool?.name ?? "Removed tool",
          category: tool?.category ?? "Unknown",
          lenderName: owner?.name ?? "Unknown lender",
          borrowerName:
            borrower?.name ?? "Unknown borrower",
          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
          lastReminderAt: loan.lastReminderAt,
          createdAt: loan._creationTime,
        };
      })
    );
  },
});