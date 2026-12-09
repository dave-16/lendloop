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

type StatusFilter = "all" | "overdue" | LoanStatus;

const STATUS_STYLES: Record<LoanStatus, string> = {
  pending: "bg-[#FFF3C4] text-amber-800",
  approved: "bg-green-50 text-green-800",
  declined: "bg-red-50 text-red-700",
  returned: "bg-blue-50 text-blue-800",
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
      <p className="mt-8 text-neutral-600">
        Loading your requests...
      </p>
    );
  }

  const filteredLoans = loans.filter(
    (loan) =>
      statusFilter === "all" ||
      (statusFilter === "overdue" ? loan.status === "approved" && loan.endDate < today : loan.status === statusFilter)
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
    <section className="mx-auto max-w-[1280px] py-3">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-neutral-500">Your workspace / Borrowing</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
          Your borrowing journey.
        </h2>

        <p className="mt-3 text-sm leading-7 text-neutral-600 sm:text-base">
          Track the tools you have requested to borrow.
        </p>
      </div>

      {/* Request statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E5DC] bg-white p-5 shadow-sm">
          <p className="text-sm text-neutral-600">
            Total requests
          </p>
          <p className="mt-2 text-2xl font-bold">
            {loans.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E5DC] bg-white p-5 shadow-sm">
          <p className="text-sm text-neutral-600">
            Pending
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E5DC] bg-white p-5 shadow-sm">
          <p className="text-sm text-neutral-600">
            Approved
          </p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {approvedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E5DC] bg-white p-5 shadow-sm">
          <p className="text-sm text-neutral-600">
            Returned
          </p>
          <p className="mt-2 text-2xl font-bold text-blue-700">
            {returnedCount}
          </p>
        </div>
      </div>

      {/* Status filter */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-600">
          {filteredLoans.length}{" "}
          {filteredLoans.length === 1
            ? "request"
            : "requests"}
        </p>

        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {(["all", "pending", "approved", "overdue", "declined", "returned"] as const).map((status) => (
            <button key={status} type="button" aria-pressed={statusFilter === status}
              onClick={() => { setStatusFilter(status);  }}
              className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition ${statusFilter === status ? "bg-[#171717] text-white" : "bg-[#F0EDE5] text-neutral-700 hover:bg-[#FFF3C4]"}`}>
              {status === "all" ? "All requests" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Request cards */}
      {filteredLoans.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#D8D3C6] bg-white p-12 text-center">
          <h3 className="font-medium">
            No borrowing requests found
          </h3>

          <p className="mt-2 text-sm text-neutral-600">
            {loans.length === 0
              ? "Browse available tools to make your first request."
              : "Try selecting a different status."}
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredLoans.map((loan) => {
            const isOverdue =
              loan.status === "approved" &&
              loan.endDate < today;

            return (
              <article
                key={loan._id}
                className="flex min-w-0 flex-col rounded-[24px] border border-[#E8E5DC] bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3C4]" aria-hidden="true">
                      <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z" /></svg>
                    </div>
                    <h3 className="min-w-0 break-words text-lg font-semibold tracking-tight">{loan.toolName}</h3>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs capitalize ${
                      isOverdue ? "bg-red-50 text-red-800" : STATUS_STYLES[loan.status]
                    }`}
                  >
                    {isOverdue ? "Overdue" : loan.status}
                  </span>
                </div>

                <p className="mt-2 text-sm text-neutral-600">
                  {loan.category}
                </p>

                <div className="mt-4">
                  <p className="text-xs text-neutral-500">
                    Lender
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {loan.lenderName}
                  </p>

                  {loan.trustedLender && (
                    <span className="mt-2 inline-block rounded-md bg-green-50 px-3 py-1 text-xs text-green-800">
                      Trusted Lender
                    </span>
                  )}
                </div>

                {/* Loan dates */}
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#E8E5DC] bg-[#FAF9F6] p-4">
                  <div>
                    <p className="text-xs text-neutral-500">
                      Start date
                    </p>
                    <p className="mt-1 text-sm">
                      {formatDate(loan.startDate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-neutral-500">
                      Return date
                    </p>
                    <p className="mt-1 text-sm">
                      {formatDate(loan.endDate)}
                    </p>
                  </div>
                </div>

                {/* Status information */}
                <p className="mt-4 text-sm text-neutral-600">
                  {STATUS_MESSAGES[loan.status]}
                </p>

                <p className="mt-3 text-xs text-neutral-600">
                  Borrowing duration: {Math.round((Date.parse(loan.endDate) - Date.parse(loan.startDate)) / 86400000) + 1} day(s)
                </p>

                {isOverdue && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    This loan is overdue. Please arrange
                    to return the tool to its lender.
                  </div>
                )}

                {/* Automation activity */}
                {loan.lastReminderAt !== undefined && (
                  <div className="mt-3 rounded-xl bg-[#F3F1EB] p-4">
                    <p className="text-xs text-neutral-600">
                      Last automated reminder
                    </p>

                    <p className="mt-1 text-sm">
                      {new Date(
                        loan.lastReminderAt
                      ).toLocaleString("en-GB", { timeZone: "UTC" })}
                    </p>
                  </div>
                )}

                <div className="mt-4 border-t border-[#E8E5DC] pt-3">
                  <p className="text-xs text-neutral-500">
                    Requested on{" "}
                    {new Date(
                      loan.createdAt
                    ).toLocaleDateString("en-GB", { timeZone: "UTC" })}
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
