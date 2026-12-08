"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import useUtcDate from "./hooks/useUtcDate";
type LoanStatus =
  | "pending"
  | "approved"
  | "declined"
  | "returned";

type StatusFilter = "all" | LoanStatus;

type LoanAction = "approve" | "decline" | "return";

const STATUS_STYLES: Record<LoanStatus, string> = {
  pending: "bg-yellow-500/10 text-yellow-500",
  approved: "bg-green-500/10 text-green-500",
  declined: "bg-red-500/10 text-red-500",
  returned: "bg-blue-500/10 text-blue-400",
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

export default function IncomingRequests() {
  const loans = useQuery(api.loans.listIncomingRequests);

  const approveLoan = useMutation(api.loans.approve);
  const declineLoan = useMutation(api.loans.decline);
  const returnLoan = useMutation(api.loans.markReturned);

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [processingId, setProcessingId] =
    useState<Id<"loans"> | null>(null);

  const [confirmation, setConfirmation] = useState<{
    loanId: Id<"loans">;
    action: LoanAction;
  } | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = useUtcDate();

  async function handleAction(
    loanId: Id<"loans">,
    action: LoanAction
  ) {
    if (processingId !== null) return;

    setProcessingId(loanId);
    setError("");
    setSuccess("");

    try {
      if (action === "approve") {
        await approveLoan({ loanId });
        setSuccess("Borrowing request approved.");
      }

      if (action === "decline") {
        await declineLoan({ loanId });
        setSuccess("Borrowing request declined.");
      }

      if (action === "return") {
        await returnLoan({ loanId });
        setSuccess("Tool marked as returned.");
      }

      setConfirmation(null);
    } catch (err) {
      console.error("Loan operation failed", err);

      setError(
        action === "approve"
          ? "Unable to approve this request. Check for overlapping reservations or expired borrowing dates."
          : "Unable to complete this operation. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
  }

  function confirmAction(
    loanId: Id<"loans">,
    action: LoanAction
  ) {
    setError("");
    setSuccess("");
    setConfirmation({ loanId, action });
  }

  if (loans === undefined) {
    return (
      <p className="mt-8 text-gray-400">
        Loading incoming requests...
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

  const overdueCount = loans.filter(
    (loan) =>
      loan.status === "approved" &&
      loan.endDate < today
  ).length;

  return (
    <section className="mt-8">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">
          Incoming requests
        </h2>

        <p className="mt-1 text-sm text-gray-400">
          Manage requests from neighbors who want to
          borrow your tools.
        </p>
      </div>

      {/* Statistics */}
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
            Overdue
          </p>
          <p className="mt-2 text-2xl font-bold text-red-500">
            {overdueCount}
          </p>
        </div>
      </div>

      {/* Operation feedback */}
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

      {/* Status filter */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-400">
          {filteredLoans.length}{" "}
          {filteredLoans.length === 1
            ? "request"
            : "requests"}
        </p>

        <select
          aria-label="Filter incoming requests"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(
              e.target.value as StatusFilter
            );
            setConfirmation(null);
          }}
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
            No incoming requests found
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            {loans.length === 0
              ? "Borrowing requests for your tools will appear here."
              : "Try selecting another status."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLoans.map((loan) => {
            const isOverdue =
              loan.status === "approved" &&
              loan.endDate < today;

            const canReturn =
              loan.status === "approved" &&
              today >= loan.startDate;

            const canApprove =
              loan.status === "pending" &&
              loan.startDate >= today;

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
                    Requested by
                  </p>

                  <p className="mt-1 font-medium">
                    {loan.borrowerName}
                  </p>
                </div>

                {/* Borrowing dates */}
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

                {isOverdue && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                    This tool is overdue and has not
                    been marked as returned.
                  </div>
                )}

                {/* Reminder activity */}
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

                {/* Loan actions */}
                <div className="mt-4 border-t border-gray-800 pt-4">
                  {confirmation?.loanId === loan._id ? (
                    <div className="space-y-3">
                      <p className="text-sm">
                        {confirmation.action === "approve"
                          ? "Approve this borrowing request?"
                          : confirmation.action === "decline"
                            ? "Decline this borrowing request?"
                            : "Confirm that this tool has been physically returned?"}
                      </p>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            handleAction(
                              loan._id,
                              confirmation.action
                            )
                          }
                          className={`rounded-lg px-4 py-2 text-sm text-white disabled:opacity-50 ${
                            confirmation.action === "decline"
                              ? "bg-red-600"
                              : "bg-green-700"
                          }`}
                        >
                          {processingId === loan._id
                            ? "Processing..."
                            : "Confirm"}
                        </button>

                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            setConfirmation(null)
                          }
                          className="rounded-lg border border-gray-600 px-4 py-2 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : loan.status === "pending" ? (
                    <div>
                      {!canApprove && (
                        <p className="mb-3 text-sm text-orange-400">
                          The requested start date has passed.
                        </p>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={
                            processingId !== null ||
                            !canApprove
                          }
                          onClick={() =>
                            confirmAction(
                              loan._id,
                              "approve"
                            )
                          }
                          className="flex-1 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                        >
                          Approve
                        </button>

                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            confirmAction(
                              loan._id,
                              "decline"
                            )
                          }
                          className="flex-1 rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-400 disabled:opacity-50"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ) : loan.status === "approved" ? (
                    <div>
                      <button
                        type="button"
                        disabled={
                          processingId !== null ||
                          !canReturn
                        }
                        onClick={() =>
                          confirmAction(
                            loan._id,
                            "return"
                          )
                        }
                        className="w-full rounded-lg bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
                      >
                        Mark as returned
                      </button>

                      {!canReturn && (
                        <p className="mt-2 text-xs text-gray-400">
                          Available after the loan start date.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">
                      {loan.status === "returned"
                        ? "Loan completed successfully."
                        : "This request has been declined."}
                    </p>
                  )}
                </div>

                <p className="mt-4 text-xs text-gray-500">
                  Requested on{" "}
                  {new Date(
                    loan.createdAt
                  ).toLocaleDateString()}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}