"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import EditToolForm from "./EditToolForm";
import useUtcDate from "./hooks/useUtcDate";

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

export default function MyListings() {
  const refreshDate = useUtcDate();

const tools = useQuery(api.tools.listMine, {
  refreshDate,
});
  const removeTool = useMutation(api.tools.remove);

  const [editingId, setEditingId] =
    useState<Id<"tools"> | null>(null);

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

      setConfirmation(null);
      setEditingId(null);

      setSuccess(
        "Tool archived successfully. Your loan history has been preserved."
      );
    } catch (err) {
      console.error("Tool archive failed", err);

      setError(
        "Unable to archive this tool. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
  }

  if (tools === undefined) {
    return (
      <p className="mt-6 text-gray-400">
        Loading your listings...
      </p>
    );
  }

  const statistics = [
    {
      label: "My listings",
      value: tools.length,
      style: "text-current",
    },
    {
      label: "Available",
      value: tools.filter(
        (tool) => tool.isAvailable
      ).length,
      style: "text-green-500",
    },
    {
      label: "On loan",
      value: tools.filter(
        (tool) =>
          tool.availabilityStatus === "on_loan"
      ).length,
      style: "text-yellow-500",
    },
    {
      label: "Overdue",
      value: tools.filter(
        (tool) =>
          tool.availabilityStatus === "overdue"
      ).length,
      style: "text-red-400",
    },
  ];

  return (
    <section className="mt-6">
      {/* Heading */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold">
          My listings
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Manage your tools, monitor availability
          and track upcoming reservations.
        </p>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statistics.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-gray-700 p-4"
          >
            <p className="text-sm text-gray-400">
              {stat.label}
            </p>

            <p
              className={`mt-2 text-2xl font-bold ${stat.style}`}
            >
              {stat.value}
            </p>
          </div>
        ))}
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
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5">
          <h3 className="font-semibold text-red-400">
            Confirm listing archive
          </h3>

          <p className="mt-2 text-sm">
            Are you sure you want to archive{" "}
            <strong>{confirmation.name}</strong>?
          </p>

          <p className="mt-2 text-sm text-gray-400">
            This tool will no longer appear in community
            listings. Pending borrowing requests will
            be declined automatically. Approved loans
            and historical records will be preserved.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={processingId !== null}
              onClick={() =>
                handleArchive(confirmation.toolId)
              }
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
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

      {/* Listings */}
      {tools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-10 text-center">
          <h3 className="font-semibold">
            You have no active listings
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            Use the List a Tool tab to share your
            first tool with the community.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tools.map((tool) => {
            const availability =
              AVAILABILITY_STYLES[
                tool.availabilityStatus
              ];

            return (
              <article
                key={tool._id}
                className="flex flex-col rounded-xl border border-gray-700 p-5"
              >
                {/* Tool title */}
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
                </div>

                <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-400">
                  {tool.description}
                </p>

                {/* Availability details */}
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
                      <p className="font-medium text-yellow-500">
                        This tool is currently on loan.
                      </p>

                      {tool.expectedReturnDate && (
                        <p className="text-gray-400">
                          Expected return:{" "}
                          {tool.expectedReturnDate}
                        </p>
                      )}

                      <p className="text-gray-400">
                        Manage the loan under Incoming
                        Requests.
                      </p>
                    </>
                  )}

                  {tool.availabilityStatus ===
                    "overdue" && (
                    <>
                      <p className="font-medium text-red-400">
                        This tool has an overdue loan.
                      </p>

                      {tool.expectedReturnDate && (
                        <p className="text-gray-400">
                          Return was due:{" "}
                          {tool.expectedReturnDate}
                        </p>
                      )}

                      <p className="text-gray-400">
                        New borrowing requests are
                        blocked until the tool is returned.
                      </p>
                    </>
                  )}

                  {tool.availabilityStatus ===
                    "unavailable" && (
                    <p className="text-gray-400">
                      This tool is currently unavailable.
                    </p>
                  )}

                  {/* Upcoming reservations */}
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

                <p className="mt-4 text-xs text-gray-500">
                  Listed on{" "}
                  {new Date(
                    tool.createdAt
                  ).toLocaleDateString()}
                </p>

                {/* Management actions */}
                <div className="mt-auto pt-5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={processingId !== null}
                      onClick={() => {
                        setError("");
                        setSuccess("");
                        setConfirmation(null);

                        setEditingId(
                          editingId === tool._id
                            ? null
                            : tool._id
                        );
                      }}
                      className="flex-1 rounded-lg border border-blue-500/40 px-4 py-2 text-sm font-medium text-blue-400 hover:bg-blue-500/10 disabled:opacity-50"
                    >
                      {editingId === tool._id
                        ? "Cancel edit"
                        : "Edit"}
                    </button>

                    <button
                      type="button"
                      disabled={processingId !== null}
                      onClick={() => {
                        setError("");
                        setSuccess("");
                        setEditingId(null);

                        setConfirmation({
                          toolId: tool._id,
                          name: tool.name,
                        });
                      }}
                      className="flex-1 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Archive
                    </button>
                  </div>

                  {/* Edit form */}
                  {editingId === tool._id && (
                    <div className="mt-4 border-t border-gray-700 pt-4">
                      <EditToolForm
                        tool={tool}
                        onClose={() => setEditingId(null)}
                      />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        Showing {tools.length} active listing(s).
        Availability dates use UTC.
      </p>
    </section>
  );
}