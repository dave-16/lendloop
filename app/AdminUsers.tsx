"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type UserFilter = "all" | "admin" | "user" | "trusted";

export default function AdminUsers() {
  const currentUser = useQuery(api.users.current);
  const users = useQuery(api.admin.listUsers);

  const setTrustedLender = useMutation(
    api.admin.setTrustedLender
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");

  const [processingId, setProcessingId] =
    useState<Id<"users"> | null>(null);

  const [confirmation, setConfirmation] = useState<{
    userId: Id<"users">;
    name: string;
    trusted: boolean;
  } | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleTrustedStatus(
    userId: Id<"users">,
    trusted: boolean
  ) {
    if (processingId !== null) return;

    setProcessingId(userId);
    setError("");
    setSuccess("");

    try {
      await setTrustedLender({
        userId,
        trusted,
      });

      setSuccess(
        trusted
          ? "Trusted Lender status assigned successfully."
          : "Trusted Lender status revoked successfully."
      );

      setConfirmation(null);
    } catch (err) {
      console.error("Trusted Lender update failed", err);

      setError(
        "Unable to update Trusted Lender status. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
  }

  if (users === undefined || currentUser === undefined) {
    return (
      <p className="mt-6 text-gray-400">
        Loading registered users...
      </p>
    );
  }

  const searchTerm = search.trim().toLowerCase();

  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.name
      .toLowerCase()
      .includes(searchTerm);

    const matchesFilter =
      filter === "all" ||
      (filter === "trusted" && user.trustedLender) ||
      user.role === filter;

    return matchesSearch && matchesFilter;
  });

  const trustedCount = users.filter(
    (user) => user.trustedLender
  ).length;

  const adminCount = users.filter(
    (user) => user.role === "admin"
  ).length;

  return (
    <section className="mt-6">
      <div className="mb-6">
        <h3 className="text-xl font-semibold">
          User management
        </h3>

        <p className="mt-1 text-sm text-gray-400">
          Manage registered users and trusted lenders.
        </p>
      </div>

      {/* User statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Total users
          </p>

          <p className="mt-2 text-2xl font-bold">
            {users.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Administrators
          </p>

          <p className="mt-2 text-2xl font-bold text-purple-400">
            {adminCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Trusted lenders
          </p>

          <p className="mt-2 text-2xl font-bold text-blue-400">
            {trustedCount}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search users"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-48 flex-1 rounded-lg border border-gray-600 bg-transparent p-3"
        />

        <select
          aria-label="Filter users"
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as UserFilter)
          }
          className="rounded-lg border border-gray-600 bg-transparent p-3"
        >
          <option value="all">All users</option>
          <option value="admin">Administrators</option>
          <option value="user">Regular users</option>
          <option value="trusted">Trusted lenders</option>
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

      {/* Confirmation */}
      {confirmation && (
        <div className="mb-5 rounded-xl border border-blue-500/30 bg-blue-500/10 p-5">
          <h4 className="font-semibold">
            Confirm status change
          </h4>

          <p className="mt-2 text-sm text-gray-400">
            {confirmation.trusted
              ? `Assign Trusted Lender status to ${confirmation.name}?`
              : `Revoke Trusted Lender status from ${confirmation.name}?`}
          </p>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={processingId !== null}
              onClick={() =>
                handleTrustedStatus(
                  confirmation.userId,
                  confirmation.trusted
                )
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {processingId !== null
                ? "Processing..."
                : "Confirm"}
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

      {/* Users table */}
      {filteredUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
          <p className="font-medium">
            No matching users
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
                <th className="p-4">Name</th>
                <th className="p-4">Role</th>
                <th className="p-4">Lender status</th>
                <th className="p-4">Joined</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => {
                const isCurrentUser =
                  currentUser?._id === user._id;

                return (
                  <tr
                    key={user._id}
                    className="border-b border-gray-800 last:border-b-0"
                  >
                    <td className="p-4">
                      <p className="font-medium">
                        {user.name}
                      </p>

                      {isCurrentUser && (
                        <p className="mt-1 text-xs text-gray-400">
                          Your account
                        </p>
                      )}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs capitalize ${
                          user.role === "admin"
                            ? "bg-purple-500/10 text-purple-400"
                            : "bg-gray-500/10 text-gray-400"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="p-4">
                      {user.trustedLender ? (
                        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                          Trusted Lender
                        </span>
                      ) : (
                        <span className="text-gray-400">
                          Standard
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap p-4 text-gray-400">
                      {new Date(
                        user.createdAt
                      ).toLocaleDateString()}
                    </td>

                    <td className="p-4">
                      {isCurrentUser ? (
                        <span className="text-xs text-gray-500">
                          Self-modification restricted
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() => {
                            setError("");
                            setSuccess("");

                            setConfirmation({
                              userId: user._id,
                              name: user.name,
                              trusted: !user.trustedLender,
                            });
                          }}
                          className={`whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                            user.trustedLender
                              ? "border-red-500/40 text-red-400"
                              : "border-blue-500/40 text-blue-400"
                          }`}
                        >
                          {user.trustedLender
                            ? "Revoke trusted status"
                            : "Mark as trusted"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        Showing {filteredUsers.length} of {users.length} users.
      </p>
    </section>
  );
}