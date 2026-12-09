"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import useUtcDate from "./hooks/useUtcDate";
type LoanStatus =
  | "pending"
  | "approved"
  | "declined"
  | "returned";

type StatusFilter = "all" | "overdue" | LoanStatus;

type LoanAction = "approve" | "decline" | "return";

const STATUS_STYLES: Record<LoanStatus, string> = {
  pending: "bg-[#FFF3C4] text-amber-800",
  approved: "bg-green-50 text-green-800",
  declined: "bg-red-50 text-red-700",
  returned: "bg-blue-50 text-blue-800",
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
  const busyRef = useRef(false);

  async function handleAction(
    loanId: Id<"loans">,
    action: LoanAction
  ) {
    if (busyRef.current) return;
    busyRef.current = true;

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
      busyRef.current = false;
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
      <p className="mt-8 text-neutral-600">
        Loading incoming requests...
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

  const overdueCount = loans.filter(
    (loan) =>
      loan.status === "approved" &&
      loan.endDate < today
  ).length;

  return (
    <section className="mx-auto max-w-[1280px] py-3">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-neutral-500">Your workspace / Lending</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
          Manage your lending.
        </h2>

        <p className="mt-3 text-sm leading-7 text-neutral-600 sm:text-base">
          Manage requests from neighbors who want to
          borrow your tools.
        </p>
      </div>

      {/* Statistics */}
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
            Overdue
          </p>
          <p className="mt-2 text-2xl font-bold text-red-700">
            {overdueCount}
          </p>
        </div>
      </div>

      {/* Operation feedback */}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </p>
      )}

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
              onClick={() => { setStatusFilter(status); setConfirmation(null); }}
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
            No incoming requests found
          </h3>

          <p className="mt-2 text-sm text-neutral-600">
            {loans.length === 0
              ? "Borrowing requests for your tools will appear here."
              : "Try selecting another status."}
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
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
                    Requested by
                  </p>

                  <p className="mt-1 font-medium">
                    {loan.borrowerName}
                  </p>
                </div>

                {/* Borrowing dates */}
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

                <p className="mt-3 text-xs text-neutral-600">
                  Borrowing duration: {Math.round((Date.parse(loan.endDate) - Date.parse(loan.startDate)) / 86400000) + 1} day(s)
                </p>

                {isOverdue && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    This tool is overdue and has not
                    been marked as returned.
                  </div>
                )}

                {/* Reminder activity */}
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

                {/* Loan actions */}
                <div className="mt-5 border-t border-[#E8E5DC] pt-4">
                  {confirmation?.loanId === loan._id ? (
                    <div className="space-y-3 rounded-xl bg-[#FAF9F6] p-4">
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
                          className={`rounded-full px-4 py-3 text-sm font-semibold disabled:opacity-50 ${
                            confirmation.action === "decline"
                              ? "bg-red-700 text-white"
                              : "bg-[#FFC400] text-[#171717]"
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
                          className="rounded-full border border-[#E8E5DC] px-4 py-3 text-sm font-medium hover:bg-[#F3F1EB]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : loan.status === "pending" ? (
                    <div>
                      {!canApprove && (
                        <p className="mb-3 text-sm text-amber-800">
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
                          className="flex-1 rounded-full bg-[#FFC400] px-4 py-3 text-sm font-semibold text-[#171717] hover:bg-[#EAB308] disabled:opacity-50"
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
                          className="flex-1 rounded-full border border-red-200 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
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
                        className="w-full rounded-full bg-[#FFC400] px-4 py-3 text-sm font-semibold text-black hover:bg-[#EAB308] disabled:opacity-50"
                      >
                        Mark as returned
                      </button>

                      {!canReturn && (
                        <p className="mt-2 text-xs text-neutral-600">
                          Available after the loan start date.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-600">
                      {loan.status === "returned"
                        ? "Loan completed successfully."
                        : "This request has been declined."}
                    </p>
                  )}
                </div>

                <p className="mt-4 text-xs text-neutral-500">
                  Requested on{" "}
                  {new Date(
                    loan.createdAt
                  ).toLocaleDateString("en-GB", { timeZone: "UTC" })}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
