import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ==================================================
  // 1. Registered users
  // ==================================================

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

  // ==================================================
  // 2. Tool listings
  // ==================================================

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),

imageStorageId: v.optional(v.id("_storage")),

isAvailable: v.boolean(),

    isArchived: v.optional(v.boolean()),
    archivedAt: v.optional(v.number()),
    archivedBy: v.optional(v.id("users")),
  })
    .index("by_owner", ["ownerId"])
    .index("by_available", ["isAvailable"])
    .index("by_archived", ["isArchived"]),

  // ==================================================
  // 3. Borrowing requests and loans
  // ==================================================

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

  // ==================================================
  // 4. Transactional automation event outbox
  // ==================================================

  automationEvents: defineTable({
    eventId: v.string(),

    eventType: v.union(
      v.literal("loan.requested"),
      v.literal("loan.approved"),
      v.literal("loan.declined"),
      v.literal("loan.returned")
    ),

    loanId: v.id("loans"),

    // Immutable JSON event payload
    payload: v.string(),

    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("delivered"),
      v.literal("failed")
    ),

    attempts: v.number(),
    maxAttempts: v.number(),

    nextAttemptAt: v.number(),

    createdAt: v.number(),
    updatedAt: v.number(),

    lastAttemptAt: v.optional(v.number()),
    deliveredAt: v.optional(v.number()),

    // Recover events if a worker stops unexpectedly
    leaseExpiresAt: v.optional(v.number()),
    leaseToken: v.optional(v.string()),

    lastError: v.optional(v.string()),
  })
    .index("by_event_id", ["eventId"])
    .index("by_loan", ["loanId"])
    .index("by_status", ["status"])
    .index("by_status_next_attempt", [
      "status",
      "nextAttemptAt",
    ])
    .index("by_status_lease", [
      "status",
      "leaseExpiresAt",
    ]),

  // ==================================================
  // 5. Notification delivery history
  // ==================================================

  notifications: defineTable({
    idempotencyKey: v.string(),

    loanId: v.id("loans"),

    eventId: v.optional(v.string()),

    recipientId: v.id("users"),

    notificationType: v.union(
      v.literal("loan.requested"),
      v.literal("loan.approved"),
      v.literal("loan.declined"),
      v.literal("loan.returned"),
      v.literal("loan.overdue")
    ),

    channel: v.union(
      v.literal("mock"),
      v.literal("email")
    ),

    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("sent"),
      v.literal("failed")
    ),

    message: v.string(),

    createdAt: v.number(),
    updatedAt: v.number(),

    sentAt: v.optional(v.number()),

// Undefined means the notification is unread.
readAt: v.optional(v.number()),

    reminderDate: v.optional(v.string()),

    providerMessageId: v.optional(v.string()),

    leaseExpiresAt: v.optional(v.number()),
    leaseToken: v.optional(v.string()),

    lastError: v.optional(v.string()),
  })
    .index("by_idempotency_key", [
      "idempotencyKey",
    ])
    .index("by_loan", ["loanId"])
    .index("by_recipient", ["recipientId"])
.index("by_recipient_read", [
  "recipientId",
  "readAt",
])
    .index("by_event", ["eventId"])
    .index("by_status", ["status"]),

  // ==================================================
  // 6. HTTP request idempotency records
  // ==================================================



  toolImages: defineTable({
  ownerId: v.id("users"),
  storageId: v.id("_storage"),
  contentType: v.string(),
  size: v.number(),
  createdAt: v.number(),
  toolId: v.optional(v.id("tools")),
})
  .index("by_owner", ["ownerId"])
  .index("by_storage", ["storageId"])
  .index("by_tool", ["toolId"]),

  
  idempotencyKeys: defineTable({
    key: v.string(),

    scope: v.string(),

    requestHash: v.string(),

    responseBody: v.string(),
    responseStatus: v.number(),

    createdAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_scope_key", ["scope", "key"])
    .index("by_expiration", ["expiresAt"]),
});