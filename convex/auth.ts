import type { QueryCtx, MutationCtx } from "./_generated/server";

type AuthContext = QueryCtx | MutationCtx;

export async function getCurrentUser(ctx: AuthContext) {
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    return null;
  }

  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier)
    )
    .unique();
}

export async function requireUser(ctx: AuthContext) {
  const user = await getCurrentUser(ctx);

  if (!user) {
    throw new Error("Authentication required");
  }

  return user;
}

export async function requireAdmin(ctx: AuthContext) {
  const user = await requireUser(ctx);

  if (user.role !== "admin") {
    throw new Error("Access denied: administrator required");
  }

  return user;
}