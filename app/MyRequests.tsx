"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import useUtcDate from "./hooks/useUtcDate";
type LoanStatus =
  | "pending"
  | "approved"
  | "declined"
  | "returned";

type StatusFilter = "all" | LoanStatus;

const STATUS_STYLES: Record<LoanStatus, string> = {
  pending: "bg-yellow-500/10 text-yellow-500",
  approved: "bg-green-500/10 text-green-500",
  declined: "bg-red-500/10 text-red-500",
  returned: "bg-blue-500/10 text-blue-400",
};

const STATUS_MESSAGES: Record<LoanStatus, string> = {
  pending: "Waiting for lender approval.",
  approved: "Your borrowing request has been approved.",
  declined: "The lender declined your request.",
  returned: "This tool has been successfully returned.",
};

function formatDate(value: string) {
  return new Date(
    `${value}T00:00:00.000Z`
  ).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function MyRequests() {
  const loans = useQuery(api.loans.listMyRequests);

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const today = useUtcDate();

  if (loans === undefined) {
    return (
      <p className="mt-8 text-gray-400">
        Loading your requests...
      </p>
    );
  }

  const filteredLoans = loans.filter(
    (loan) =>
      statusFilter === "all" ||
      loan.status === statusFilter
  );

  const pendingCount = loans.filter(
    (loan) => loan.status === "pending"
  ).length;

  const approvedCount = loans.filter(
    (loan) => loan.status === "approved"
  ).length;

  const returnedCount = loans.filter(
    (loan) => loan.status === "returned"
  ).length;

  return (
    <section className="mt-8">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">
          My requests
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Track the tools you have requested to borrow.
        </p>
      </div>

      {/* Request statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Total requests
          </p>
          <p className="mt-2 text-2xl font-bold">
            {loans.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Pending
          </p>
          <p className="mt-2 text-2xl font-bold text-yellow-500">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Approved
          </p>
          <p className="mt-2 text-2xl font-bold text-green-500">
            {approvedCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-700 p-4">
          <p className="text-sm text-gray-400">
            Returned
          </p>
          <p className="mt-2 text-2xl font-bold text-blue-400">
            {returnedCount}
          </p>
        </div>
      </div>

      {/* Status filter */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-400">
          {filteredLoans.length}{" "}
          {filteredLoans.length === 1
            ? "request"
            : "requests"}
        </p>

        <select
          aria-label="Filter requests by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as StatusFilter)
          }
          className="rounded-lg border border-gray-600 bg-transparent p-2 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="declined">Declined</option>
          <option value="returned">Returned</option>
        </select>
      </div>

      {/* Request cards */}
      {filteredLoans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
          <h3 className="font-medium">
            No borrowing requests found
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            {loans.length === 0
              ? "Browse available tools to make your first request."
              : "Try selecting a different status."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLoans.map((loan) => {
            const isOverdue =
              loan.status === "approved" &&
              loan.endDate < today;

            return (
              <article
                key={loan._id}
                className="rounded-xl border border-gray-700 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="break-words text-lg font-semibold">
                    {loan.toolName}
                  </h3>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs capitalize ${
                      STATUS_STYLES[loan.status]
                    }`}
                  >
                    {loan.status}
                  </span>
                </div>

                <p className="mt-2 text-sm text-gray-400">
                  {loan.category}
                </p>

                <div className="mt-4">
                  <p className="text-xs text-gray-500">
                    Lender
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {loan.lenderName}
                  </p>

                  {loan.trustedLender && (
                    <span className="mt-2 inline-block rounded-md bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
                      Trusted Lender
                    </span>
                  )}
                </div>

                {/* Loan dates */}
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-gray-700 p-3">
                  <div>
                    <p className="text-xs text-gray-500">
                      Start date
                    </p>
                    <p className="mt-1 text-sm">
                      {formatDate(loan.startDate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      Return date
                    </p>
                    <p className="mt-1 text-sm">
                      {formatDate(loan.endDate)}
                    </p>
                  </div>
                </div>

                {/* Status information */}
                <p className="mt-4 text-sm text-gray-400">
                  {STATUS_MESSAGES[loan.status]}
                </p>

                {isOverdue && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                    This loan is overdue. Please arrange
                    to return the tool to its lender.
                  </div>
                )}

                {/* Automation activity */}
                {loan.lastReminderAt !== undefined && (
                  <div className="mt-3 rounded-lg bg-gray-500/10 p-3">
                    <p className="text-xs text-gray-400">
                      Last automated reminder
                    </p>

                    <p className="mt-1 text-sm">
                      {new Date(
                        loan.lastReminderAt
                      ).toLocaleString()}
                    </p>
                  </div>
                )}

                <div className="mt-4 border-t border-gray-800 pt-3">
                  <p className="text-xs text-gray-500">
                    Requested on{" "}
                    {new Date(
                      loan.createdAt
                    ).toLocaleDateString()}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}