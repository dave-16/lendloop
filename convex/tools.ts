import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./auth";

const ALLOWED_CATEGORIES = [
  "Power Tools",
  "Hand Tools",
  "Garden",
  "Kitchen",
  "Camping",
  "Cleaning",
  "Automotive",
  "Other",
];

const ALLOWED_CONDITIONS = [
  "Like New",
  "Good",
  "Fair",
];

// Public tool listings
export const listPublic = query({
  args: {},

  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_available", (q) =>
        q.eq("isAvailable", true)
      )
      .collect();

    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
    }));
  },
});

// Create a new tool listing
export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const name = args.name.trim();
    const description = args.description.trim();

    if (name.length < 2 || name.length > 100) {
      throw new Error(
        "Tool name must be between 2 and 100 characters"
      );
    }

    if (!ALLOWED_CATEGORIES.includes(args.category)) {
      throw new Error("Invalid tool category");
    }

    if (!ALLOWED_CONDITIONS.includes(args.condition)) {
      throw new Error("Invalid tool condition");
    }

    if (description.length < 5 || description.length > 1000) {
      throw new Error(
        "Description must be between 5 and 1000 characters"
      );
    }

    return await ctx.db.insert("tools", {
      ownerId: user._id,
      name,
      category: args.category,
      condition: args.condition,
      description,
      isAvailable: true,
    });
  },
});



// Update an existing tool listing
export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);

    if (!tool || tool.ownerId !== user._id) {
      throw new Error("Tool not found or access denied");
    }

    const name = args.name.trim();
    const description = args.description.trim();

    if (name.length < 2 || name.length > 100) {
      throw new Error(
        "Tool name must be between 2 and 100 characters"
      );
    }

    if (!ALLOWED_CATEGORIES.includes(args.category)) {
      throw new Error("Invalid tool category");
    }

    if (!ALLOWED_CONDITIONS.includes(args.condition)) {
      throw new Error("Invalid tool condition");
    }

    if (description.length < 5 || description.length > 1000) {
      throw new Error(
        "Description must be between 5 and 1000 characters"
      );
    }

    await ctx.db.patch(args.toolId, {
      name,
      category: args.category,
      condition: args.condition,
      description,
    });

    return args.toolId;
  },
});



// Delete a tool listing
export const remove = mutation({
  args: {
    toolId: v.id("tools"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);

    if (
      !tool ||
      (tool.ownerId !== user._id && user.role !== "admin")
    ) {
      throw new Error("Tool not found or access denied");
    }

    const existingLoan = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) =>
        q.eq("toolId", args.toolId)
      )
      .first();

    if (existingLoan) {
      throw new Error(
        "Cannot delete a tool with loan history"
      );
    }

    await ctx.db.delete(args.toolId);

    return { success: true };
  },
});


// List tools for authenticated users
export const listAll = query({
  args: {
    category: v.optional(v.string()),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    if (
      args.category !== undefined &&
      !ALLOWED_CATEGORIES.includes(args.category)
    ) {
      throw new Error("Invalid tool category");
    }

    const tools = await ctx.db.query("tools").collect();

    const filteredTools = args.category
      ? tools.filter((tool) => tool.category === args.category)
      : tools;

    return await Promise.all(
      filteredTools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          isAvailable: tool.isAvailable,
          isOwner: tool.ownerId === user._id,
          trustedLender: owner?.trustedLender ?? false,
        };
      })
    );
  },
});



// Retrieve the authenticated user's own listings
export const listMine = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) =>
        q.eq("ownerId", user._id)
      )
      .collect();

    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      isAvailable: tool.isAvailable,
      createdAt: tool._creationTime,
    }));
  },
});



// List tools for authenticated users
export const listAll = query({
  args: {
    category: v.optional(v.string()),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    if (
      args.category !== undefined &&
      !ALLOWED_CATEGORIES.includes(args.category)
    ) {
      throw new Error("Invalid tool category");
    }

    const tools = await ctx.db.query("tools").collect();

    const filteredTools = args.category
      ? tools.filter((tool) => tool.category === args.category)
      : tools;

    return await Promise.all(
      filteredTools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          isAvailable: tool.isAvailable,
          isOwner: tool.ownerId === user._id,
          trustedLender: owner?.trustedLender ?? false,
        };
      })
    );
  },
});

// Retrieve the authenticated user's own listings
export const listMine = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) =>
        q.eq("ownerId", user._id)
      )
      .collect();

    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      isAvailable: tool.isAvailable,
      createdAt: tool._creationTime,
    }));
  },
});