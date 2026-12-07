"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type ToolFilter =
  | "all"
  | "active"
  | "available"
  | "archived";

export default function AdminTools() {
  const tools = useQuery(api.admin.listTools);
  const removeTool = useMutation(api.tools.remove);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ToolFilter>("all");

  const [processingId, setProcessingId] =
    useState<Id<"tools"> | null>(null);

  const [confirmation, setConfirmation] = useState<{
    toolId: Id<"tools">;
    name: string;
  } | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleArchive(toolId: Id<"tools">) {
    if (processingId !== null) return;

    setProcessingId(toolId);
    setError("");
    setSuccess("");

    try {
      await removeTool({ toolId });

      setSuccess(
        "Listing archived successfully. Loan history has been preserved."
      );

      setConfirmation(null);
    } catch (err) {
      console.error("Listing moderation failed", err);

      setError(
        "Unable to archive this listing. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
  }

  if (tools === undefined) {
    return (
      <p className="mt-6 text-gray-400">
        Loading tool listings...
      </p>
    );
  }

  const activeCount = tools.filter(
    (tool) => !tool.isArchived
  ).length;

  const archivedCount = tools.filter(
    (tool) => tool.isArchived
  ).length;

  const availableCount = tools.filter(
    (tool) =>
      !tool.isArchived && tool.isAvailable
  ).length;

  const searchTerm = search.trim().toLowerCase();

  const filteredTools = tools.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchTerm) ||
      tool.category.toLowerCase().includes(searchTerm) ||
      tool.ownerName.toLowerCase().includes(searchTerm);

    const matchesFilter =
      filter === "all" ||
      (filter === "active" && !tool.isArchived) ||
      (filter === "archived" && tool.isArchived) ||
      (
        filter === "available" &&
        !tool.isArchived &&
        tool.isAvailable
      );

    return matchesSearch && matchesFilter;
  });

  return (
    <section className="mt-6">
      <div className="mb-6">
        <h3 className="text-xl font-semibold">
          Tool moderation
        </h3>

        <p className="mt-1 text-sm text-gray-400">
          Manage community listings and preserve
          historical loan records.
        </p>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Total records
          </p>

          <p className="mt-2 text-2xl font-bold">
            {tools.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Active listings
          </p>

          <p className="mt-2 text-2xl font-bold">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Available listings
          </p>

          <p className="mt-2 text-2xl font-bold text-green-500">
            {availableCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Archived listings
          </p>

          <p className="mt-2 text-2xl font-bold text-orange-400">
            {archivedCount}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search tool listings"
          placeholder="Search tools, categories or owners..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-48 flex-1 rounded-lg border border-gray-600 bg-transparent p-3"
        />

        <select
          aria-label="Filter tool listings"
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as ToolFilter)
          }
          className="rounded-lg border border-gray-600 bg-transparent p-3"
        >
          <option value="all">All listings</option>
          <option value="active">Active listings</option>
          <option value="available">Available listings</option>
          <option value="archived">Archived listings</option>
        </select>
      </div>

      {/* Feedback */}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-500"
        >
          {success}
        </p>
      )}

      {/* Archive confirmation */}
      {confirmation && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-5">
          <h4 className="font-semibold text-red-400">
            Confirm listing removal
          </h4>

          <p className="mt-2 text-sm">
            Archive {confirmation.name}?
          </p>

          <p className="mt-2 text-sm text-gray-400">
            This listing will disappear from public
            and authenticated browsing. Pending requests
            will be declined automatically. Existing
            approved loans and historical records
            will be preserved.
          </p>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={processingId !== null}
              onClick={() =>
                handleArchive(confirmation.toolId)
              }
              className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {processingId !== null
                ? "Archiving..."
                : "Confirm archive"}
            </button>

            <button
              type="button"
              disabled={processingId !== null}
              onClick={() => setConfirmation(null)}
              className="rounded-lg border border-gray-600 px-4 py-2 text-sm disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Listings table */}
      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
          <p className="font-medium">
            No matching listings
          </p>

          <p className="mt-2 text-sm text-gray-400">
            Try another search or filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-700">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-700 bg-gray-500/5">
              <tr>
                <th className="p-4">Tool</th>
                <th className="p-4">Owner</th>
                <th className="p-4">Condition</th>
                <th className="p-4">Status</th>
                <th className="p-4">Listed on</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredTools.map((tool) => (
                <tr
                  key={tool._id}
                  className="border-b border-gray-800 last:border-b-0"
                >
                  <td className="p-4">
                    <p className="font-medium">
                      {tool.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {tool.category}
                    </p>
                  </td>

                  <td className="p-4">
                    <p>{tool.ownerName}</p>

                    {tool.trustedLender && (
                      <span className="mt-1 inline-block rounded-md bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
                        Trusted Lender
                      </span>
                    )}
                  </td>

                  <td className="p-4">
                    {tool.condition}
                  </td>

                  <td className="p-4">
                    {tool.isArchived ? (
                      <div>
                        <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs text-orange-400">
                          Archived
                        </span>

                        {tool.archivedAt !== undefined && (
                          <p className="mt-2 text-xs text-gray-500">
                            {new Date(
                              tool.archivedAt
                            ).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          tool.isAvailable
                            ? "bg-green-500/10 text-green-500"
                            : "bg-gray-500/10 text-gray-400"
                        }`}
                      >
                        {tool.isAvailable
                          ? "Available"
                          : "Unavailable"}
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap p-4 text-gray-400">
                    {new Date(
                      tool.createdAt
                    ).toLocaleDateString()}
                  </td>

                  <td className="p-4">
                    {tool.isArchived ? (
                      <span className="text-xs text-gray-500">
                        Record preserved
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={processingId !== null}
                        onClick={() => {
                          setError("");
                          setSuccess("");

                          setConfirmation({
                            toolId: tool._id,
                            name: tool.name,
                          });
                        }}
                        className="whitespace-nowrap rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Archive listing
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        Showing {filteredTools.length} of {tools.length} records.
      </p>
    </section>
  );
}