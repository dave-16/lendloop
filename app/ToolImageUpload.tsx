
"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type UploadedImage = {
  storageId: Id<"_storage">;
  imageUrl: string | null;
};

type ToolImageUploadProps = {
  value: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
};

const MAX_INPUT_SIZE = 20 * 1024 * 1024;
const MAX_UPLOAD_SIZE = 600 * 1024;
const MAX_DIMENSION = 1400;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// ==================================================
// Image compression
// ==================================================

async function compressImage(
  file: File
): Promise<Blob> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      "Please select a JPG, PNG or WebP image."
    );
  }

  if (file.size === 0) {
    throw new Error("The selected image is empty.");
  }

  if (file.size > MAX_INPUT_SIZE) {
    throw new Error(
      "Please select an image smaller than 20 MB."
    );
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new Image();

    image.src = objectUrl;

    await image.decode();

    if (
      !image.naturalWidth ||
      !image.naturalHeight
    ) {
      throw new Error("Invalid image dimensions.");
    }

    const scale = Math.min(
      1,
      MAX_DIMENSION /
        Math.max(
          image.naturalWidth,
          image.naturalHeight
        )
    );

    const canvas =
      document.createElement("canvas");

    canvas.width = Math.max(
      1,
      Math.round(image.naturalWidth * scale)
    );

    canvas.height = Math.max(
      1,
      Math.round(image.naturalHeight * scale)
    );

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error(
        "Image compression is unavailable."
      );
    }

    context.fillStyle = "#FFFFFF";

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    for (const quality of [
      0.88,
      0.75,
      0.6,
      0.45,
      0.3,
      0.2,
    ]) {
      const blob = await new Promise<Blob | null>(
        (resolve) => {
          canvas.toBlob(
            resolve,
            "image/jpeg",
            quality
          );
        }
      );

      if (
        blob &&
        blob.size <= MAX_UPLOAD_SIZE
      ) {
        return blob;
      }
    }

    throw new Error(
      "Unable to compress this image sufficiently. Please select a smaller image."
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// ==================================================
// Image upload component
// ==================================================

export default function ToolImageUpload({
  value,
  onChange,
  onUploadingChange,
  disabled = false,
}: ToolImageUploadProps) {
  const uploadImage = useMutation(
    api.images.upload
  );

  const removeUnusedImage = useMutation(
    api.images.removeUnusedImage
  );

  const inputRef =
    useRef<HTMLInputElement>(null);

  const busyRef = useRef(false);

  const temporaryImages = useRef(
    new Set<Id<"_storage">>()
  );

  const [isDragging, setIsDragging] =
    useState(false);

  const [isUploading, setIsUploading] =
    useState(false);

  const [stage, setStage] = useState("");

  const [error, setError] = useState<
    string | null
  >(null);

  const locked = disabled || isUploading;

  // ================================================
  // Clean up images uploaded but not attached
  // ================================================

  async function cleanupTemporaryImage(
    storageId: Id<"_storage">
  ) {
    if (
      !temporaryImages.current.has(storageId)
    ) {
      return;
    }

    try {
      await removeUnusedImage({ storageId });

      temporaryImages.current.delete(storageId);
    } catch {
      // Never delete an image that has already
      // been attached to a listing.
      console.warn(
        "Temporary image cleanup was unsuccessful."
      );
    }
  }

  // ================================================
  // Compress and upload selected photograph
  // ================================================

  async function handleFile(file: File) {
    if (disabled || busyRef.current) {
      return;
    }

    busyRef.current = true;

    setError(null);
    setIsUploading(true);
    onUploadingChange?.(true);

    try {
      setStage("Preparing photograph...");

      const compressed =
        await compressImage(file);

      setStage("Uploading photograph...");

      const data =
        await compressed.arrayBuffer();

      const result = await uploadImage({
        data,
        contentType: compressed.type,
      });

      temporaryImages.current.add(
        result.storageId
      );

      onChange({
        storageId: result.storageId,
        imageUrl: result.imageUrl,
      });

      if (
        value &&
        value.storageId !== result.storageId
      ) {
        await cleanupTemporaryImage(
          value.storageId
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload photograph."
      );
    } finally {
      busyRef.current = false;

      setIsUploading(false);
      setStage("");
      onUploadingChange?.(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function handleInputChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (file) {
      void handleFile(file);
    }
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();

    setIsDragging(false);

    if (locked) return;

    const file = event.dataTransfer.files[0];

    if (file) {
      void handleFile(file);
    }
  }

  async function handleRemove() {
    if (
      !value ||
      locked ||
      busyRef.current
    ) {
      return;
    }

    busyRef.current = true;

    setIsUploading(true);
    setStage("Removing photograph...");
    onUploadingChange?.(true);

    try {
      await cleanupTemporaryImage(
        value.storageId
      );

      onChange(null);
      setError(null);
    } finally {
      busyRef.current = false;
      setIsUploading(false);
      setStage("");
      onUploadingChange?.(false);
    }
  }

  return (
    <div className="space-y-3">

      {/* Section heading */}

      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-[#171717]">
          Tool photograph
        </label>

        <span className="text-xs text-neutral-500">
          Optional
        </span>
      </div>

      <p className="text-sm text-neutral-500">
        Show your community what they are borrowing.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Select tool photograph"
        onChange={handleInputChange}
        disabled={locked}
        className="hidden"
      />

      {value ? (

        /* Uploaded image preview */

        <div className="overflow-hidden rounded-[22px] border border-[#E8E5DC] bg-white">

          <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#F3F1EB]">

            {value.imageUrl ? (
              <img
                src={value.imageUrl}
                alt="Uploaded equipment photograph"
                className="h-full w-full object-contain"
              />
            ) : (
              <p className="text-sm text-neutral-500">
                Photograph preview unavailable
              </p>
            )}

            {isUploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/90">

                <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#FFF1B8] border-t-[#D6A300]" />

                <p className="text-sm font-medium">
                  {stage}
                </p>

              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">

            <div className="flex items-center gap-3">

              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-700">
                ✓
              </span>

              <div>
                <p className="text-sm font-semibold">
                  Photograph ready
                </p>

                <p className="text-xs text-neutral-500">
                  Securely uploaded
                </p>
              </div>

            </div>

            <div className="flex items-center gap-2">

              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  inputRef.current?.click()
                }
                className="rounded-full border border-[#E8E5DC] px-4 py-2 text-xs font-medium transition hover:bg-[#F3F1EB] disabled:opacity-50"
              >
                Replace
              </button>

              <button
                type="button"
                disabled={locked}
                onClick={() => void handleRemove()}
                className="rounded-full bg-red-50 px-4 py-2 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              >
                Remove
              </button>

            </div>
          </div>
        </div>

      ) : (

        /* Drag and drop upload area */

        <div
          onDragOver={(event) => {
            event.preventDefault();

            if (!locked) {
              setIsDragging(true);
            }
          }}
          onDragLeave={() =>
            setIsDragging(false)
          }
          onDrop={handleDrop}
          className={`
            flex min-h-[260px] flex-col
            items-center justify-center gap-4
            rounded-[22px] border-2 border-dashed
            px-6 py-10 text-center transition-colors
            ${
              isDragging
                ? "border-[#D6A300] bg-[#FFF0B5]"
                : "border-[#E4D7AA] bg-[#FFFCF1]"
            }
            ${disabled ? "opacity-60" : ""}
          `}
        >
          {isUploading ? (

            <>
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#FFF1B8] border-t-[#D6A300]" />

              <p className="font-semibold text-[#171717]">
                {stage}
              </p>

              <p className="text-xs text-neutral-500">
                Please keep this page open.
              </p>
            </>

          ) : (

            <>
              <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#FFF0B5] text-[#171717]">

                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="3"
                    width="18"
                    height="18"
                    rx="3"
                  />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" />
                  <path d="M17 3v6M14 6h6" />
                </svg>

              </div>

              <div>
                <p className="font-semibold text-[#171717]">
                  Drag and drop your photograph
                </p>

                <p className="mt-1 text-sm text-neutral-500">
                  or select an image from your device
                </p>
              </div>

              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  inputRef.current?.click()
                }
                className="ll-button ll-button-primary disabled:opacity-50"
              >
                Choose photograph
                <span aria-hidden="true">↗</span>
              </button>

              <p className="text-xs text-neutral-500">
                JPG, PNG or WebP · Up to 20 MB before compression
              </p>
            </>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-neutral-500">
        Photographs are automatically resized and
        compressed for faster loading.
        Only upload images you have permission
        to share.
      </p>
    </div>
  );
}
