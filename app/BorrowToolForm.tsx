"use client";

import {
  useState,
  useEffect,
  useRef,
  useId,
  type FormEvent,
} from "react";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { ToolPicture } from "./EquipmentImages";
import useUtcDate from "./hooks/useUtcDate";

type Props = {
  toolId: Id<"tools">;
  toolName: string;
  onClose: () => void;

  imageUrl?: string | null;
  category?: string;
  condition?: string;
  description?: string;
  trustedLender?: boolean;
  expectedReturnDate?: string | null;
  nextReservationStart?: string | null;
  nextReservationEnd?: string | null;
};

function addDays(date: string, days: number) {
  const value = new Date(
    `${date}T00:00:00Z`
  );

  value.setUTCDate(
    value.getUTCDate() + days
  );

  return value.toISOString().slice(0, 10);
}

export default function BorrowToolForm({
  toolId,
  toolName,
  onClose,
  imageUrl,
  category,
  condition,
  description,
  trustedLender,
  expectedReturnDate,
  nextReservationStart,
  nextReservationEnd,
}: Props) {
  const requestLoan = useMutation(
    api.loans.request
  );

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);
  const titleId = useId();

  const today = useUtcDate();

  const earliestDate =
    expectedReturnDate &&
    expectedReturnDate >= today
      ? addDays(expectedReturnDate, 1)
      : today;

  const [startDate, setStartDate] =
    useState(earliestDate);

  const [endDate, setEndDate] =
    useState(earliestDate);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);


  // ================================================
  // Modal lifecycle
  // ================================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow =
        previousOverflow;
    };
  }, []);

  // ================================================
  // Borrowing duration and date validation
  // ================================================

  const duration =
    (Date.parse(`${endDate}T00:00:00Z`) -
      Date.parse(`${startDate}T00:00:00Z`)) /
      86400000 +
    1;

  const maximumReturnDate =
    startDate
      ? addDays(startDate, 29)
      : addDays(earliestDate, 29);

  const overlapsReservation =
    Boolean(
      nextReservationStart &&
      nextReservationEnd &&
      startDate &&
      endDate &&
      startDate <= nextReservationEnd &&
      endDate >= nextReservationStart
    );

  const validDates =
    Boolean(startDate && endDate) &&
    startDate >= earliestDate &&
    endDate >= startDate &&
    Number.isFinite(duration) &&
    duration >= 1 &&
    duration <= 30 &&
    !overlapsReservation;

  function closeModal() {
    if (submittingRef.current) return;

    onClose();
  }

  // ================================================
  // Submit borrowing request
  // ================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current || success) {
      return;
    }

    setError("");

    if (!startDate || !endDate) {
      setError("Please select both dates.");
      return;
    }

    const currentDate = new Date()
      .toISOString()
      .slice(0, 10);

    if (
      startDate < currentDate ||
      startDate < earliestDate
    ) {
      setError(
        "Please select an available future date."
      );
      return;
    }

    if (endDate < startDate) {
      setError(
        "Return date cannot be before the pickup date."
      );
      return;
    }

    if (
      !Number.isFinite(duration) ||
      duration < 1 ||
      duration > 30
    ) {
      setError(
        "Borrowing cannot exceed 30 days."
      );
      return;
    }

    if (overlapsReservation) {
      setError(
        "The selected dates overlap an upcoming reservation."
      );
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      await requestLoan({
        toolId,
        startDate,
        endDate,
      });

      setSuccess(true);
    } catch (err) {
      console.error(
        "Borrowing request failed",
        err
      );

      setError(
        "Unable to submit your request. The selected dates may be reserved, or you may already have an existing request. Please review your dates and try again."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-[#E8E5DC] bg-[#FAF9F6] px-4 py-3.5 text-sm text-[#171717] outline-none transition focus:border-[#D6A300] focus:ring-2 focus:ring-[#FFC400]/20 disabled:opacity-50";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        closeModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_24px)] max-w-[960px] overflow-y-auto rounded-[28px] border-0 bg-white p-0 text-[#171717] shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="relative">

        {/* Modal header */}

        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E8E5DC] bg-white px-5 py-4 sm:px-7">

          <p
            id={titleId}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500"
          >
            {success
              ? "Request confirmation"
              : "Tool details"}
          </p>

          <button
            type="button"
            aria-label="Close borrowing dialog"
            disabled={loading}
            onClick={closeModal}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F1EB] text-neutral-700 transition hover:bg-[#E8E5DC] disabled:opacity-50"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>

        </header>

        {success ? (

          /* Successful request */

          <section
            role="status"
            className="mx-auto max-w-lg px-6 py-12 text-center sm:py-16"
          >

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E9F7EF] text-green-700">

              <svg
                width="42"
                height="42"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>

            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-green-700">
              Request submitted
            </p>

            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              You're one step closer.
            </h2>

            <p className="mt-4 text-sm leading-7 text-neutral-600">
              Your request to borrow{" "}
              <strong>{toolName}</strong>{" "}
              has been sent to the lender.
              You will be notified when they
              respond.
            </p>

            <div className="mt-7 rounded-2xl border border-[#E8E5DC] bg-[#FAF9F6] p-5 text-left">

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-neutral-500">
                  Pickup date
                </span>
                <strong>{startDate}</strong>
              </div>

              <div className="mt-3 flex justify-between gap-3 text-sm">
                <span className="text-neutral-500">
                  Return date
                </span>
                <strong>{endDate}</strong>
              </div>

              <div className="mt-4 flex justify-between border-t border-[#E8E5DC] pt-4 text-sm">
                <span>Request status</span>

                <span className="rounded-full bg-[#FFF3C4] px-3 py-1 text-xs font-semibold text-yellow-800">
                  Pending approval
                </span>
              </div>

            </div>

            <button
              type="button"
              onClick={closeModal}
              className="mt-7 w-full rounded-full bg-[#FFC400] px-6 py-4 text-sm font-semibold transition hover:bg-[#EAB308]"
            >
              Continue exploring
            </button>

            <p className="mt-4 text-xs text-neutral-500">
              Track your request from My Requests.
            </p>

          </section>

        ) : (

          <div className="grid gap-7 p-5 sm:p-7 md:grid-cols-[1fr_1fr]">

            {/* Left column — equipment */}

            <section className="space-y-5">

              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[22px] bg-[#F3F1EB]">

                <ToolPicture key={imageUrl ?? category ?? "fallback"} imageUrl={imageUrl} category={category ?? "Other"} name={toolName} />
              </div>

              {category && (
                <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
                  {category}
                </p>
              )}

              <h2 className="break-words text-3xl font-semibold leading-tight tracking-[-0.04em]">
                {toolName}
              </h2>

              <div className="flex flex-wrap gap-2">

                {condition && (
                  <span className="rounded-full bg-[#F3F1EB] px-3 py-1.5 text-xs font-medium">
                    {condition} condition
                  </span>
                )}

                {trustedLender && (
                  <span className="rounded-full bg-[#E9F7EF] px-3 py-1.5 text-xs font-semibold text-green-700">
                    ✓ Trusted lender
                  </span>
                )}

              </div>

              {description && (
                <div>
                  <h3 className="text-sm font-semibold">
                    About this tool
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-neutral-600">
                    {description}
                  </p>
                </div>
              )}

            </section>

            {/* Right column — booking */}

            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-[22px] border border-[#E8E5DC] bg-[#FAF9F6] p-5 sm:p-6"
            >

              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
                  Borrowing request
                </p>

                <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                  Choose your dates.
                </h3>

                <p className="mt-2 text-sm leading-6 text-neutral-500">
                  Select when you would like to
                  collect and return the tool.
                </p>
              </div>

              {expectedReturnDate && (
                <div className="rounded-xl border border-[#F0E5B9] bg-[#FFF3C4] p-3 text-sm text-yellow-900">

                  <p className="font-semibold">
                    Currently on loan
                  </p>

                  <p className="mt-1 text-xs leading-5">
                    Expected return:{" "}
                    {expectedReturnDate}.
                    Future requests begin after
                    this date.
                  </p>

                </div>
              )}

              {/* Pickup date */}

              <label className="block">

                <span className="mb-2 block text-sm font-semibold">
                  Pickup date
                </span>

                <input
                  type="date"
                  value={startDate}
                  min={earliestDate}
                  disabled={loading}
                  required
                  className={inputClass}
                  onChange={(event) => {
                    const value =
                      event.target.value;

                    setStartDate(value);
                    setError("");

                    if (
                      value &&
                      (
                        !endDate ||
                        value > endDate ||
                        endDate >
                          addDays(value, 29)
                      )
                    ) {
                      setEndDate(value);
                    }
                  }}
                />

              </label>

              {/* Return date */}

              <label className="block">

                <span className="mb-2 block text-sm font-semibold">
                  Return date
                </span>

                <input
                  type="date"
                  value={endDate}
                  min={startDate || earliestDate}
                  max={maximumReturnDate}
                  disabled={loading}
                  required
                  className={inputClass}
                  onChange={(event) => {
                    setEndDate(
                      event.target.value
                    );

                    setError("");
                  }}
                />

              </label>

              {/* Duration summary */}

              <div className="rounded-xl border border-[#E8E5DC] bg-white p-4">

                <div className="flex items-center justify-between gap-3">

                  <span className="text-sm text-neutral-500">
                    Borrowing duration
                  </span>

                  <span className="text-lg font-semibold">
                    {Number.isFinite(duration) &&
                    duration > 0
                      ? `${duration} ${
                          duration === 1
                            ? "day"
                            : "days"
                        }`
                      : "—"}
                  </span>

                </div>

                <p className="mt-2 text-xs text-neutral-500">
                  Maximum 30 days, including
                  pickup and return dates.
                </p>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#F3F1EB]">

                  <div
                    className={`h-full rounded-full transition-all ${
                      duration > 30
                        ? "bg-red-500"
                        : "bg-[#FFC400]"
                    }`}
                    style={{
                      width: `${
                        Number.isFinite(duration)
                          ? Math.max(
                              0,
                              Math.min(
                                duration / 30 * 100,
                                100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />

                </div>

              </div>

              {/* Upcoming reservation */}

              {nextReservationStart &&
                nextReservationEnd && (

                  <div className="rounded-xl border border-[#E8E5DC] bg-white p-4">

                    <p className="text-xs font-semibold">
                      Upcoming reservation
                    </p>

                    <p className="mt-1 text-sm text-neutral-600">
                      {nextReservationStart}
                      {" — "}
                      {nextReservationEnd}
                    </p>

                    <p className="mt-2 text-xs text-neutral-500">
                      Choose dates outside this period.
                      Other reservations are checked
                      when you submit.
                    </p>

                  </div>
                )}

              {overlapsReservation && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-700"
                >
                  Your selected dates overlap
                  an upcoming reservation.
                </p>
              )}

              {/* Approval information */}

              <div className="rounded-xl bg-[#FFF3C4] p-4">

                <p className="text-sm font-semibold">
                  Free community borrowing
                </p>

                <p className="mt-1 text-xs leading-5 text-neutral-700">
                  No payment is required.
                  The lender must approve your
                  request before you collect
                  the equipment.
                </p>

              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm leading-6 text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={!validDates || loading}
                className="flex w-full items-center justify-center gap-3 rounded-full bg-[#FFC400] px-5 py-4 text-sm font-semibold text-[#171717] transition hover:bg-[#EAB308] disabled:cursor-not-allowed disabled:bg-[#E8E5DC] disabled:text-neutral-500"
              >

                {loading ? (

                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                    Sending request...
                  </>

                ) : (

                  <>
                    Request to borrow
                    <span
                      aria-hidden="true"
                      className="text-lg"
                    >
                      ↗
                    </span>
                  </>

                )}

              </button>

              <p className="text-center text-[11px] leading-5 text-neutral-500">
                Availability is verified when
                your request is submitted.
                All borrowing dates use UTC.
              </p>

            </form>

          </div>

        )}

      </div>
    </dialog>
  );
}
