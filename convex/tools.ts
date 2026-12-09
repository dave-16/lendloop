import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./auth";

import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { enqueueLoanEvent } from "./automation";
import {
  requireOwnedImage,
  attachImageToTool,
} from "./images";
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

// ==================================================
// Shared input validation
// ==================================================

function validateToolInput(args: {
  name: string;
  category: string;
  condition: string;
  description: string;
  
}) {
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

  return {
    name,
    category: args.category,
    condition: args.condition,
    description,
  };
}

// ==================================================
// Dynamic availability calculation
// ==================================================

type AvailabilityStatus =
  | "available"
  | "on_loan"
  | "overdue"
  | "unavailable"
  | "archived";

async function getToolAvailability(
  ctx: QueryCtx,
  tool: Doc<"tools">,
  today: string
) {
  const loans = await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) =>
      q.eq("toolId", tool._id)
    )
    .collect();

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

  let availabilityStatus: AvailabilityStatus =
    "available";

  if (tool.isArchived) {
    availabilityStatus = "archived";
  } else if (!tool.isAvailable) {
    availabilityStatus = "unavailable";
  } else if (overdueLoan) {
    availabilityStatus = "overdue";
  } else if (currentLoan) {
    availabilityStatus = "on_loan";
  }

  return {
    availabilityStatus,

    isAvailable:
      availabilityStatus === "available",

    canRequest:
      !tool.isArchived &&
      tool.isAvailable &&
      !overdueLoan,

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
  };
}

// ==================================================
// 1. Public tool listings
// ==================================================

export const listPublic = query({
  args: {
    refreshDate: v.optional(v.string()),
  },

  handler: async (ctx) => {
    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_available", (q) =>
        q.eq("isAvailable", true)
      )
      .collect();

    const activeTools = tools.filter(
      (tool) => !tool.isArchived
    );

    const results = await Promise.all(
      activeTools.map(async (tool) => {
        const availability =
          await getToolAvailability(
            ctx,
            tool,
            today
          );

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          availableNow: availability.isAvailable,
        };
      })
    );

    // Public users receive only currently
    // available tool names and categories.
    return results
      .filter((tool) => tool.availableNow)
      .map((tool) => ({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
      }));
  },
});

// ==================================================
// 2. Create a tool listing
// ==================================================

export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const validated = validateToolInput(args);

    const toolId = await ctx.db.insert("tools", {
      ownerId: user._id,
      ...validated,
      imageStorageId: args.imageStorageId,
      isAvailable: true,
      isArchived: false,
    });

    if (args.imageStorageId) {
      await attachImageToTool(ctx, args.imageStorageId, toolId, user._id);
    }

    return toolId;
  },
});

// ==================================================
// 3. Update an existing listing
// ==================================================

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    removeImage: v.optional(v.boolean()),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const tool = await ctx.db.get(args.toolId);

    if (!tool || tool.ownerId !== user._id) {
      throw new Error(
        "Tool not found or access denied"
      );
    }

    if (tool.isArchived) {
      throw new Error(
        "Archived listings cannot be edited"
      );
    }

    const validated = validateToolInput(args);

    if (args.removeImage && args.imageStorageId) {
      throw new Error("Cannot replace and remove an image simultaneously");
    }

    const previousImageId = tool.imageStorageId;
    let nextImageId = previousImageId;

    if (args.removeImage) {
      nextImageId = undefined;
    } else if (args.imageStorageId) {
      nextImageId = args.imageStorageId;
      await attachImageToTool(ctx, nextImageId, tool._id, user._id);
    }

    await ctx.db.patch(tool._id, {
      ...validated,
      imageStorageId: nextImageId,
    });

    if (previousImageId && previousImageId !== nextImageId) {
      const previousImage = await requireOwnedImage(ctx, previousImageId, user._id);
      if (previousImage.toolId !== tool._id) {
        throw new Error("Image attachment mismatch");
      }
      await ctx.db.patch(previousImage._id, { toolId: undefined });
    }

    return args.toolId;
  },
});

// ==================================================
// 4. Archive a tool listing
// ==================================================

export const remove = mutation({
  args: {
    toolId: v.id("tools"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const tool = await ctx.db.get(args.toolId);

    if (
      !tool ||
      (tool.ownerId !== user._id &&
        user.role !== "admin")
    ) {
      throw new Error(
        "Tool not found or access denied"
      );
    }

    if (tool.isArchived) {
      return {
        success: true,
        archived: true,
      };
    }

    await ctx.db.patch(tool._id, {
      isArchived: true,
      isAvailable: false,
      archivedAt: Date.now(),
      archivedBy: user._id,
    });

    const loans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) =>
        q.eq("toolId", tool._id)
      )
      .collect();

    for (const loan of loans) {
      if (loan.status === "pending") {
        await ctx.db.patch(loan._id, { status: "declined" });
        // Notify the borrower when a listing is archived.
        await enqueueLoanEvent(ctx, loan._id, "loan.declined");
      }
    }

    return {
      success: true,
      archived: true,
    };
  },
});

// ==================================================
// 5. List authenticated tools
// ==================================================

export const listAll = query({
  args: {
    category: v.optional(v.string()),
    refreshDate: v.optional(v.string()),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    if (
      args.category !== undefined &&
      !ALLOWED_CATEGORIES.includes(args.category)
    ) {
      throw new Error("Invalid tool category");
    }

    const tools = await ctx.db
      .query("tools")
      .collect();

    const filteredTools = tools.filter((tool) => {
      if (tool.isArchived) {
        return false;
      }

      if (args.category) {
        return tool.category === args.category;
      }

      return true;
    });

    return await Promise.all(
      filteredTools.map(async (tool) => {
        const [owner, availability] =
          await Promise.all([
            ctx.db.get(tool.ownerId),

            getToolAvailability(
              ctx,
              tool,
              today
            ),
          ]);

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          imageStorageId: tool.imageStorageId,
          imageUrl: tool.imageStorageId
            ? await ctx.storage.getUrl(tool.imageStorageId)
            : null,

          ...availability,

          isOwner:
            tool.ownerId === user._id,

          trustedLender:
            owner?.trustedLender ?? false,
        };
      })
    );
  },
});

// ==================================================
// 6. List user's own tools
// ==================================================

export const listMine = query({
  args: {
    refreshDate: v.optional(v.string()),
  },

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) =>
        q.eq("ownerId", user._id)
      )
      .collect();

    const activeTools = tools.filter(
      (tool) => !tool.isArchived
    );

    return await Promise.all(
      activeTools.map(async (tool) => {
        const availability =
          await getToolAvailability(
            ctx,
            tool,
            today
          );

        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          imageStorageId: tool.imageStorageId,
          imageUrl: tool.imageStorageId
            ? await ctx.storage.getUrl(tool.imageStorageId)
            : null,

          ...availability,

          createdAt: tool._creationTime,
        };
      })
    );
  },
});
