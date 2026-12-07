"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import BorrowToolForm from "./BorrowToolForm";

const CATEGORIES = [
  "All Categories",
  "Power Tools",
  "Hand Tools",
  "Garden",
  "Kitchen",
  "Camping",
  "Cleaning",
  "Automotive",
  "Other",
];

export default function BrowseTools() {
  const [category, setCategory] = useState("All Categories");
  const [search, setSearch] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);

  const [borrowingId, setBorrowingId] =
    useState<Id<"tools"> | null>(null);

  const tools = useQuery(
    api.tools.listAll,
    category === "All Categories" ? {} : { category }
  );

  const searchTerm = search.trim().toLowerCase();

  const filteredTools = tools?.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchTerm) ||
      tool.description.toLowerCase().includes(searchTerm);

    const matchesAvailability =
      !availableOnly || tool.isAvailable;

    return matchesSearch && matchesAvailability;
  });

  return (
    <section className="mt-10">
      <div className="mb-5">
        <h2 className="text-2xl font-semibold">
          Browse tools
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Discover tools available in your neighborhood.
        </p>
      </div>

      {/* Search and filters */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search tools"
          placeholder="Search tools..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-48 flex-1 rounded-lg border border-gray-600 bg-transparent p-3"
        />

        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-gray-600 bg-transparent p-3"
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) =>
              setAvailableOnly(e.target.checked)
            }
          />

          Available only
        </label>
      </div>

      {/* Loading state */}
      {filteredTools === undefined ? (
        <p className="text-gray-400">
          Loading tools...
        </p>
      ) : (
        <>
          <p className="mb-4 text-sm text-gray-400">
            {filteredTools.length}{" "}
            {filteredTools.length === 1 ? "tool" : "tools"} found
          </p>

          {filteredTools.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
              <h3 className="font-medium">
                No matching tools
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                Try another category or search term.
              </p>

              <button
                type="button"
                onClick={() => {
                  setCategory("All Categories");
                  setSearch("");
                  setAvailableOnly(false);
                }}
                className="mt-4 rounded-lg border border-gray-600 px-4 py-2 text-sm"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTools.map((tool) => (
                <article
                  key={tool._id}
                  className="rounded-xl border border-gray-700 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="break-words text-lg font-semibold">
                      {tool.name}
                    </h3>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                        tool.isAvailable
                          ? "bg-green-500/10 text-green-500"
                          : "bg-orange-500/10 text-orange-500"
                      }`}
                    >
                      {tool.isAvailable
                        ? "Available"
                        : "Unavailable"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md border border-gray-700 px-2 py-1 text-xs">
                      {tool.category}
                    </span>

                    <span className="rounded-md border border-gray-700 px-2 py-1 text-xs">
                      {tool.condition}
                    </span>

                    {tool.trustedLender && (
                      <span className="rounded-md bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
                        Trusted Lender
                      </span>
                    )}
                  </div>

                  <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-400">
                    {tool.description}
                  </p>

                  {/* Borrowing controls */}
                  <div className="mt-4 border-t border-gray-800 pt-4">
                    {tool.isOwner ? (
                      <p className="text-sm text-gray-400">
                        Your listing
                      </p>
                    ) : !tool.isAvailable ? (
                      <p className="text-sm text-orange-400">
                        Currently unavailable
                      </p>
                    ) : borrowingId === tool._id ? (
                      <BorrowToolForm
                        key={tool._id}
                        toolId={tool._id}
                        toolName={tool.name}
                        onClose={() => setBorrowingId(null)}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setBorrowingId(tool._id)
                        }
                        className="w-full rounded-lg bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-200"
                      >
                        Request to borrow
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}