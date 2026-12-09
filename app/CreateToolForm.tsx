
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

import ToolImageUpload from "./ToolImageUpload";

const CATEGORIES = [
  "Power Tools",
  "Hand Tools",
  "Garden",
  "Kitchen",
  "Camping",
  "Cleaning",
  "Automotive",
  "Other",
] as const;

const CONDITIONS = [
  {
    value: "Like New",
    description: "Almost unused",
  },
  {
    value: "Good",
    description: "Works perfectly",
  },
  {
    value: "Fair",
    description: "Visible wear",
  },
] as const;

type UploadedImage = {
  storageId: Id<"_storage">;
  imageUrl: string | null;
};

export default function CreateToolForm() {
  const createTool = useMutation(
    api.tools.create
  );

  const [name, setName] = useState("");

  const [category, setCategory] =
    useState("");

  const [condition, setCondition] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [image, setImage] =
    useState<UploadedImage | null>(null);

  const [isUploading, setIsUploading] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState(false);

  const [publishedName, setPublishedName] =
    useState("");

  const [formVersion, setFormVersion] =
    useState(0);

  const locked =
    isSubmitting || isUploading;

  const isValid =
    name.trim().length >= 2 &&
    name.trim().length <= 100 &&
    CATEGORIES.some(
      (item) => item === category
    ) &&
    CONDITIONS.some(
      (item) => item.value === condition
    ) &&
    description.trim().length >= 5 &&
    description.trim().length <= 1000;

  // ================================================
  // Publish listing
  // ================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (locked) return;

    setError(null);

    if (!isValid) {
      setError(
        "Please complete all required tool details."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await createTool({
        name: name.trim(),
        category,
        condition,
        description: description.trim(),

        ...(image
          ? {
              imageStorageId:
                image.storageId,
            }
          : {}),
      });

      setPublishedName(name.trim());

      setSuccess(true);

      setName("");
      setCategory("");
      setCondition("");
      setDescription("");
      setImage(null);

      setFormVersion(
        (previous) => previous + 1
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to publish your listing."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // ================================================
  // Successful listing
  // ================================================

  if (success) {
    return (
      <section className="mx-auto max-w-2xl py-12">

        <div className="rounded-[28px] border border-[#E8E5DC] bg-white px-6 py-14 text-center shadow-sm sm:px-12">

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E9F7EF] text-green-700">

            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>

          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-green-700">
            Listing published
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Your tool is ready to share.
          </h1>

          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-neutral-500">
            <strong className="text-neutral-800">
              {publishedName}
            </strong>{" "}
            has been added to the community
            marketplace. Members can now
            request to borrow it.
          </p>

          <button
            type="button"
            onClick={() => setSuccess(false)}
            className="mt-8 rounded-full bg-[#FFC400] px-7 py-3.5 text-sm font-semibold text-black transition hover:bg-[#EAB308]"
          >
            + List another tool
          </button>

          <p className="mt-5 text-xs text-neutral-500">
            Manage your published tools
            from My Listings.
          </p>

        </div>

      </section>
    );
  }

  // ================================================
  // Listing form
  // ================================================

  return (
    <section className="mx-auto max-w-6xl">

      {/* Page heading */}

      <div className="mb-8">

        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-neutral-500">
          Marketplace / New listing
        </p>

        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-[#171717] sm:text-5xl">
          Share your tools.
        </h1>

        <p className="mt-3 max-w-xl text-sm leading-7 text-neutral-500 sm:text-base">
          Give your unused equipment a second
          life. Add a tool to the community
          and help someone build something great.
        </p>

      </div>

      <form onSubmit={handleSubmit}>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">

          {/* Left column — photograph */}

          <div className="space-y-5">

            <div className="rounded-[24px] border border-[#E8E5DC] bg-white p-5 shadow-sm sm:p-7">

              <div className="mb-6 flex items-center gap-3">

                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3C4] text-sm font-bold">
                  01
                </span>

                <h2 className="text-lg font-semibold">
                  Equipment photograph
                </h2>

              </div>

              <ToolImageUpload
                key={formVersion}
                value={image}
                onChange={setImage}
                onUploadingChange={setIsUploading}
                disabled={isSubmitting}
              />

            </div>

            {/* Listing tips */}

            <div className="rounded-[22px] border border-[#F0E5B9] bg-[#FFF7DC] p-5 sm:p-6">

              <div className="flex items-center gap-3">

                <svg
                  width="23"
                  height="23"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 18h6M10 22h4" />
                  <path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.3h6c0-1 .3-1.8 1-2.3A7 7 0 0 0 12 2Z" />
                </svg>

                <h3 className="text-sm font-semibold">
                  Make your listing stand out
                </h3>

              </div>

              <ul className="mt-4 space-y-3 text-sm leading-6 text-neutral-600">

                <li>
                  ✓ Use a clear, well-lit photograph.
                </li>

                <li>
                  ✓ Describe the actual condition.
                </li>

                <li>
                  ✓ Mention included accessories.
                </li>

                <li>
                  ✓ Only list safe, working equipment.
                </li>

              </ul>

            </div>
          </div>

          {/* Right column — tool details */}

          <div className="rounded-[24px] border border-[#E8E5DC] bg-white p-5 shadow-sm sm:p-7">

            <div className="mb-7 flex items-center gap-3">

              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3C4] text-sm font-bold">
                02
              </span>

              <h2 className="text-lg font-semibold">
                Tool details
              </h2>

            </div>

            <div className="space-y-6">

              {/* Tool name */}

              <div>

                <label
                  htmlFor="tool-name"
                  className="mb-2 block text-sm font-semibold"
                >
                  Tool name
                  <span className="ml-1 text-red-500">
                    *
                  </span>
                </label>

                <input
                  id="tool-name"
                  type="text"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="e.g. Bosch Cordless Drill"
                  minLength={2}
                  maxLength={100}
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-[#E8E5DC] bg-[#FAF9F6] px-4 py-3.5 text-sm outline-none transition focus:border-[#D6A300] focus:ring-2 focus:ring-[#FFC400]/20"
                />

                <p className="mt-2 text-right text-xs text-neutral-400">
                  {name.length}/100
                </p>

              </div>

              {/* Category */}

              <div>

                <label
                  htmlFor="tool-category"
                  className="mb-2 block text-sm font-semibold"
                >
                  Category
                  <span className="ml-1 text-red-500">
                    *
                  </span>
                </label>

                <select
                  id="tool-category"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value)
                  }
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-[#E8E5DC] bg-[#FAF9F6] px-4 py-3.5 text-sm outline-none transition focus:border-[#D6A300] focus:ring-2 focus:ring-[#FFC400]/20"
                >
                  <option value="">
                    Select a category
                  </option>

                  {CATEGORIES.map((item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  ))}

                </select>

              </div>

              {/* Equipment condition */}

              <fieldset
                disabled={isSubmitting}
              >

                <legend className="mb-3 text-sm font-semibold">
                  Condition
                  <span className="ml-1 text-red-500">
                    *
                  </span>
                </legend>

                <div className="grid grid-cols-3 gap-2">

                  {CONDITIONS.map((item) => {
                    const selected =
                      condition === item.value;

                    return (
                      <label
                        key={item.value}
                        className={`relative cursor-pointer rounded-xl border p-3 text-left transition focus-within:ring-2 focus-within:ring-[#FFC400] ${
                          selected
                            ? "border-[#D6A300] bg-[#FFF3C4]"
                            : "border-[#E8E5DC] bg-[#FAF9F6] hover:border-[#D6A300]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="tool-condition"
                          value={item.value}
                          checked={selected}
                          onChange={() =>
                            setCondition(item.value)
                          }
                          required
                          className="sr-only"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-1">

                          <span className="text-sm font-semibold">
                            {item.value}
                          </span>

                          {selected && (
                            <span
                              aria-hidden="true"
                              className="text-xs font-bold"
                            >
                              ✓
                            </span>
                          )}

                        </div>

                        <p className="mt-1 text-[11px] leading-4 text-neutral-500">
                          {item.description}
                        </p>

                      </label>
                    );
                  })}

                </div>

              </fieldset>

              {/* Description */}

              <div>

                <label
                  htmlFor="tool-description"
                  className="mb-2 block text-sm font-semibold"
                >
                  Description
                  <span className="ml-1 text-red-500">
                    *
                  </span>
                </label>

                <textarea
                  id="tool-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(
                      event.target.value
                    )
                  }
                  placeholder="Describe your tool, its condition, accessories and anything a borrower should know..."
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={6}
                  disabled={isSubmitting}
                  className="w-full resize-y rounded-xl border border-[#E8E5DC] bg-[#FAF9F6] px-4 py-3.5 text-sm leading-6 outline-none transition focus:border-[#D6A300] focus:ring-2 focus:ring-[#FFC400]/20"
                />

                <p className="mt-2 text-right text-xs text-neutral-400">
                  {description.length}/1000
                </p>

              </div>

            </div>

            {/* Availability information */}

            <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#E9F7EF] p-4">

              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-green-600" />

              <div>

                <p className="text-sm font-semibold text-green-800">
                  Available to borrow
                </p>

                <p className="mt-1 text-xs leading-5 text-green-700">
                  Your tool will be available
                  immediately after publishing.
                  You control which borrowing
                  requests you approve.
                </p>

              </div>

            </div>

            {/* Error message */}

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Publish listing */}

            <button
              type="submit"
              disabled={!isValid || locked}
              className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-[#FFC400] px-6 py-4 text-sm font-semibold text-[#171717] transition hover:bg-[#EAB308] disabled:cursor-not-allowed disabled:bg-[#E8E5DC] disabled:text-neutral-500"
            >
              {isSubmitting ? (

                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                  Publishing listing...
                </>

              ) : isUploading ? (

                "Uploading photograph..."

              ) : (

                <>
                  Publish listing
                  <span
                    aria-hidden="true"
                    className="text-lg"
                  >
                    ↗
                  </span>
                </>

              )}
            </button>

            <p className="mt-4 text-center text-xs leading-5 text-neutral-500">
              By publishing, you confirm that
              you own or have permission to
              lend this equipment.
            </p>

          </div>
        </div>
      </form>

    </section>
  );
}
