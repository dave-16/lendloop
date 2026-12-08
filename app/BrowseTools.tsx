"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import BorrowToolForm from "./BorrowToolForm";
import useUtcDate from "./hooks/useUtcDate";
const CATEGORIES = [
  "Power Tools",
  "Hand Tools",
  "Garden",
  "Kitchen",
  "Camping",
  "Cleaning",
  "Automotive",
  "Other",
];

const AVAILABILITY_STYLES = {
  available: {
    label: "Available",
    style: "bg-green-500/10 text-green-500",
  },

  on_loan: {
    label: "On Loan",
    style: "bg-yellow-500/10 text-yellow-500",
  },

  overdue: {
    label: "Overdue",
    style: "bg-red-500/10 text-red-400",
  },

  unavailable: {
    label: "Unavailable",
    style: "bg-gray-500/10 text-gray-400",
  },

  archived: {
    label: "Archived",
    style: "bg-orange-500/10 text-orange-400",
  },
};

export default function BrowseTools() {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const [availableOnly, setAvailableOnly] =
    useState(false);

  const [selectedToolId, setSelectedToolId] =
    useState<Id<"tools"> | null>(null);

  const refreshDate = useUtcDate();

const tools = useQuery(
  api.tools.listAll,
  category
    ? { category, refreshDate }
    : { refreshDate }
);

  if (tools === undefined) {
    return (
      <p className="mt-6 text-gray-400">
        Loading community tools...
      </p>
    );
  }

  const searchTerm = search.trim().toLowerCase();

  const filteredTools = tools.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchTerm) ||
      tool.category.toLowerCase().includes(searchTerm) ||
      tool.description.toLowerCase().includes(searchTerm);

    const matchesAvailability =
      !availableOnly || tool.isAvailable;

    return matchesSearch && matchesAvailability;
  });

  const availableCount = tools.filter(
    (tool) => tool.isAvailable
  ).length;

  const onLoanCount = tools.filter(
    (tool) => tool.availabilityStatus === "on_loan"
  ).length;

  return (
    <section className="mt-6">
      {/* Heading */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold">
          Browse community tools
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Find tools, check availability and request
          borrowing dates.
        </p>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-xs text-gray-400">
            Total listings
          </p>

          <p className="mt-2 text-2xl font-bold">
            {tools.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-xs text-gray-400">
            Available today
          </p>

          <p className="mt-2 text-2xl font-bold text-green-500">
            {availableCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-xs text-gray-400">
            On loan
          </p>

          <p className="mt-2 text-2xl font-bold text-yellow-500">
            {onLoanCount}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-6 space-y-4">
        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            aria-label="Search community tools"
            placeholder="Search tools..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-48 flex-1 rounded-lg border border-gray-600 bg-transparent p-3"
          />

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSelectedToolId(null);
            }}
            className="rounded-lg border border-gray-600 bg-transparent p-3"
          >
            <option value="">
              All categories
            </option>

            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) =>
              setAvailableOnly(e.target.checked)
            }
            className="h-4 w-4"
          />

          Available today only
        </label>
      </div>

      {/* Tool cards */}
      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-10 text-center">
          <h3 className="font-semibold">
            No matching tools
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            Try another search or change your filters.
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("");
              setAvailableOnly(false);
            }}
            className="mt-4 rounded-lg border border-gray-600 px-4 py-2 text-sm"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTools.map((tool) => {
            const availability =
              AVAILABILITY_STYLES[
                tool.availabilityStatus
              ];

            return (
              <article
                key={tool._id}
                className="flex flex-col rounded-xl border border-gray-700 p-5"
              >
                {/* Tool title and status */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold">
                    {tool.name}
                  </h3>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${availability.style}`}
                  >
                    {availability.label}
                  </span>
                </div>

                {/* Tool metadata */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-md bg-gray-500/10 px-2 py-1 text-xs text-gray-400">
                    {tool.category}
                  </span>

                  <span className="rounded-md bg-gray-500/10 px-2 py-1 text-xs text-gray-400">
                    {tool.condition}
                  </span>

                  {tool.trustedLender && (
                    <span className="rounded-md bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
                      Trusted Lender
                    </span>
                  )}

                  {tool.isOwner && (
                    <span className="rounded-md bg-purple-500/10 px-2 py-1 text-xs text-purple-400">
                      Your listing
                    </span>
                  )}
                </div>

                <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-400">
                  {tool.description}
                </p>

                {/* Dynamic availability information */}
                <div className="mt-4 space-y-2 rounded-lg border border-gray-700 p-3 text-xs">
                  {tool.availabilityStatus ===
                    "available" && (
                    <p className="text-green-500">
                      Available to borrow today.
                    </p>
                  )}

                  {tool.availabilityStatus ===
                    "on_loan" && (
                    <>
                      <p className="text-yellow-500">
                        Currently borrowed.
                      </p>

                      {tool.expectedReturnDate && (
                        <p className="text-gray-400">
                          Expected return:{" "}
                          {tool.expectedReturnDate}
                        </p>
                      )}

                      <p className="text-gray-400">
                        You can request non-conflicting
                        future dates.
                      </p>
                    </>
                  )}

                  {tool.availabilityStatus ===
                    "overdue" && (
                    <>
                      <p className="text-red-400">
                        Awaiting overdue return.
                      </p>

                      {tool.expectedReturnDate && (
                        <p className="text-gray-400">
                          Return was due:{" "}
                          {tool.expectedReturnDate}
                        </p>
                      )}

                      <p className="text-gray-400">
                        New requests are temporarily
                        disabled.
                      </p>
                    </>
                  )}

                  {tool.availabilityStatus ===
                    "unavailable" && (
                    <p className="text-gray-400">
                      This listing is unavailable.
                    </p>
                  )}

                  {tool.nextReservationStart &&
                    tool.nextReservationEnd && (
                      <div className="border-t border-gray-700 pt-2">
                        <p className="font-medium text-blue-400">
                          Upcoming reservation
                        </p>

                        <p className="mt-1 text-gray-400">
                          {tool.nextReservationStart}
                          {" — "}
                          {tool.nextReservationEnd}
                        </p>

                        {tool.upcomingReservationCount >
                          1 && (
                          <p className="mt-1 text-gray-500">
                            {
                              tool.upcomingReservationCount -
                              1
                            }{" "}
                            additional reservation(s)
                          </p>
                        )}
                      </div>
                    )}
                </div>

                {/* Borrowing controls */}
                <div className="mt-auto pt-5">
                  {tool.isOwner ? (
                    <p className="text-sm text-gray-500">
                      Manage this tool in My Listings.
                    </p>
                  ) : tool.canRequest ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedToolId(
                            selectedToolId === tool._id
                              ? null
                              : tool._id
                          )
                        }
                        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        {selectedToolId === tool._id
                          ? "Cancel"
                          : tool.availabilityStatus ===
                              "on_loan"
                            ? "Request future dates"
                            : "Request to borrow"}
                      </button>

                      {selectedToolId === tool._id && (
                        <div className="mt-4">
                          <BorrowToolForm
                            toolId={tool._id}
                            toolName={tool.name}
                            onClose={() => setSelectedToolId(null)}
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full cursor-not-allowed rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-500 opacity-60"
                    >
                      Temporarily unavailable
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        Showing {filteredTools.length} of {tools.length} listings.
        Availability dates use UTC.
      </p>
    </section>
  );
}