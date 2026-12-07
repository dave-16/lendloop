import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Registered users
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.optional(v.string()),

    role: v.union(
      v.literal("admin"),
      v.literal("user")
    ),

    trustedLender: v.boolean(),
  }).index("by_token", ["tokenIdentifier"]),

  // Tool listings
  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    isAvailable: v.boolean(),

    // Soft deletion and audit information
    isArchived: v.optional(v.boolean()),
    archivedAt: v.optional(v.number()),
    archivedBy: v.optional(v.id("users")),
  })
    .index("by_owner", ["ownerId"])
    .index("by_available", ["isAvailable"])
    .index("by_archived", ["isArchived"]),

  // Borrowing requests and loans
  loans: defineTable({
    toolId: v.id("tools"),
    ownerId: v.id("users"),
    borrowerId: v.id("users"),

    startDate: v.string(),
    endDate: v.string(),

    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("returned")
    ),

    lastReminderAt: v.optional(v.number()),
  })
    .index("by_owner", ["ownerId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_tool", ["toolId"])
    .index("by_status", ["status"]),
});