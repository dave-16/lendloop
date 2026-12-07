"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import EditToolForm from "./EditToolForm";

export default function MyListings() {
  const tools = useQuery(api.tools.listMine);
  const removeTool = useMutation(api.tools.remove);

  const [editingId, setEditingId] =
    useState<Id<"tools"> | null>(null);

  const [deletingId, setDeletingId] =
    useState<Id<"tools"> | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] =
    useState<Id<"tools"> | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleDelete(toolId: Id<"tools">) {
    if (deletingId !== null) return;

    setDeletingId(toolId);
    setError("");
    setSuccess("");

    try {
      await removeTool({ toolId });

      setSuccess("Tool removed successfully.");
      setConfirmDeleteId(null);

      if (editingId === toolId) {
        setEditingId(null);
      }
    } catch (err) {
      console.error("Tool deletion failed", err);

      setError(
        "Unable to remove this tool. It may have existing loan history."
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (tools === undefined) {
    return (
      <p className="mt-8 text-gray-400">
        Loading your listings...
      </p>
    );
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          My listings
        </h2>

        <span className="text-sm text-gray-400">
          {tools.length}{" "}
          {tools.length === 1 ? "tool" : "tools"}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500"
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

      {tools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
          <p className="font-medium">
            You have no listings yet.
          </p>

          <p className="mt-2 text-sm text-gray-400">
            List your first tool to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <article
              key={tool._id}
              className="rounded-xl border border-gray-700 p-5"
            >
              {editingId === tool._id ? (
                <EditToolForm
                  key={tool._id}
                  tool={tool}
                  onClose={() => setEditingId(null)}
                />
              ) : (
                <>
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
                  </div>

                  <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-400">
                    {tool.description}
                  </p>

                  <p className="mt-4 text-xs text-gray-500">
                    Listed on{" "}
                    {new Date(
                      tool.createdAt
                    ).toLocaleDateString()}
                  </p>

                  <div className="mt-4 border-t border-gray-800 pt-4">
                    {confirmDeleteId === tool._id ? (
                      <div className="space-y-3">
                        <p className="text-sm text-red-400">
                          Are you sure you want to remove
                          this listing?
                        </p>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={deletingId !== null}
                            onClick={() =>
                              handleDelete(tool._id)
                            }
                            className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                          >
                            {deletingId === tool._id
                              ? "Removing..."
                              : "Confirm delete"}
                          </button>

                          <button
                            type="button"
                            disabled={deletingId !== null}
                            onClick={() =>
                              setConfirmDeleteId(null)
                            }
                            className="rounded-lg border border-gray-600 px-3 py-2 text-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={deletingId !== null}
                          onClick={() => {
                            setEditingId(tool._id);
                            setConfirmDeleteId(null);
                            setError("");
                            setSuccess("");
                          }}
                          className="flex-1 rounded-lg border border-gray-600 px-4 py-2 text-sm hover:bg-gray-500/10 disabled:opacity-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={deletingId !== null}
                          onClick={() => {
                            setConfirmDeleteId(tool._id);
                            setError("");
                            setSuccess("");
                          }}
                          className="flex-1 rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}