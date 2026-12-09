
import {
  mutation,
  query,
} from "./_generated/server";

import { v } from "convex/values";
import { requireUser } from "./auth";

import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// ==================================================
// 1. Upload image securely
// ==================================================

export const upload = mutation({
  args: {
    data: v.bytes(),
    contentType: v.string(),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const contentType =
      args.contentType.toLowerCase().trim();

    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      throw new Error(
        "Only JPG, PNG and WebP images are supported"
      );
    }

    if (args.data.byteLength === 0) {
      throw new Error("Image file is empty");
    }

    if (args.data.byteLength > MAX_IMAGE_SIZE) {
      throw new Error("Image must be smaller than 5 MB");
    }

    // Verify the file's binary signature.
    const bytes = new Uint8Array(args.data);

    const isJpeg =
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff;

    const isPng =
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a;

    const isWebp =
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;

    const valid =
      (contentType === "image/jpeg" && isJpeg) ||
      (contentType === "image/png" && isPng) ||
      (contentType === "image/webp" && isWebp);

    if (!valid) {
      throw new Error(
        "The uploaded file is not a valid supported image"
      );
    }

    const blob = new Blob([args.data], {
      type: contentType,
    });

    const storageId = await ctx.storage.store(blob);

    await ctx.db.insert("toolImages", {
      ownerId: user._id,
      storageId,
      contentType,
      size: args.data.byteLength,
      createdAt: Date.now(),
    });

    return {
      storageId,
      imageUrl: await ctx.storage.getUrl(storageId),
    };
  },
});

// ==================================================
// 2. Validate image ownership
// ==================================================

export async function requireOwnedImage(
  ctx: MutationCtx,
  storageId: Id<"_storage">,
  ownerId: Id<"users">
) {
  const image = await ctx.db
    .query("toolImages")
    .withIndex("by_storage", (q) =>
      q.eq("storageId", storageId)
    )
    .unique();

  if (!image || image.ownerId !== ownerId) {
    throw new Error(
      "Image not found or access denied"
    );
  }

  return image;
}

// ==================================================
// 3. Attach an image to a tool
// ==================================================

export async function attachImageToTool(
  ctx: MutationCtx,
  storageId: Id<"_storage">,
  toolId: Id<"tools">,
  ownerId: Id<"users">
) {
  const image = await requireOwnedImage(
    ctx,
    storageId,
    ownerId
  );

  const tool = await ctx.db.get(toolId);

  if (
    !tool ||
    tool.ownerId !== ownerId ||
    tool.isArchived
  ) {
    throw new Error("Tool not found or access denied");
  }

  if (image.toolId && image.toolId !== toolId) {
    throw new Error(
      "This image is already attached to another listing"
    );
  }

  await ctx.db.patch(image._id, {
    toolId,
  });
}

// ==================================================
// 4. Delete an image belonging to the current user
// ==================================================

export const removeUnusedImage = mutation({
  args: {
    storageId: v.id("_storage"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const image = await requireOwnedImage(
      ctx,
      args.storageId,
      user._id
    );

    if (image.toolId) {
      throw new Error(
        "Cannot delete an image attached to a listing"
      );
    }

    await ctx.storage.delete(image.storageId);
    await ctx.db.delete(image._id);

    return {
      success: true,
    };
  },
});

// ==================================================
// 5. Retrieve current user's uploaded images
// ==================================================

export const listMine = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const images = await ctx.db
      .query("toolImages")
      .withIndex("by_owner", (q) =>
        q.eq("ownerId", user._id)
      )
      .order("desc")
      .take(50);

    return await Promise.all(
      images.map(async (image) => ({
        storageId: image.storageId,
        toolId: image.toolId,
        contentType: image.contentType,
        size: image.size,
        createdAt: image.createdAt,
        imageUrl: await ctx.storage.getUrl(
          image.storageId
        ),
      }))
    );
  },
});
