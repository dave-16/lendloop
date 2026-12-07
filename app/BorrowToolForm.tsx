"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type Props = {
  toolId: Id<"tools">;
  toolName: string;
  onClose: () => void;
};

export default function BorrowToolForm({
  toolId,
  toolName,
  onClose,
}: Props) {
  const requestLoan = useMutation(api.loans.request);

  const today = new Date().toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const duration =
    (new Date(endDate).getTime() -
      new Date(startDate).getTime()) /
      86400000 +
    1;

  async function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (loading || success) return;

    setError("");

    if (!startDate || !endDate) {
      setError("Please select both dates.");
      return;
    }

    if (startDate < today) {
      setError("Start date cannot be in the past.");
      return;
    }

    if (endDate < startDate) {
      setError("Return date cannot be before the start date.");
      return;
    }

    if (!Number.isFinite(duration) || duration > 30) {
      setError("Borrowing cannot exceed 30 days.");
      return;
    }

    setLoading(true);

    try {
      await requestLoan({
        toolId,
        startDate,
        endDate,
      });

      setSuccess(true);
    } catch (err) {
      console.error("Borrowing request failed", err);

      setError(
        "Unable to submit your request. The selected dates may be reserved, or you may already have an existing request."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-600 bg-transparent p-3";

  if (success) {
    return (
      <div className="mt-4 rounded-lg border border-green-500/30 bg-green-500/10 p-4">
        <h4
          role="status"
          className="font-semibold text-green-500"
        >
          Request submitted successfully!
        </h4>

        <p className="mt-2 text-sm text-gray-400">
          Your request is pending approval from the tool owner.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 rounded-lg border border-gray-600 px-4 py-2 text-sm"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 space-y-4 rounded-lg border border-gray-700 p-4"
    >
      <div>
        <h4 className="font-semibold">
          Request to borrow
        </h4>

        <p className="mt-1 text-sm text-gray-400">
          {toolName}
        </p>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm">
          Start date
        </span>

        <input
          type="date"
          className={inputClass}
          value={startDate}
          min={today}
          onChange={(e) => {
            const value = e.target.value;

            setStartDate(value);

            if (value > endDate) {
              setEndDate(value);
            }
          }}
          required
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">
          Return date
        </span>

        <input
          type="date"
          className={inputClass}
          value={endDate}
          min={startDate || today}
          onChange={(e) => setEndDate(e.target.value)}
          required
        />
      </label>

      {Number.isFinite(duration) && duration > 0 && (
        <p className="text-sm text-gray-400">
          Borrowing duration: {duration}{" "}
          {duration === 1 ? "day" : "days"}
        </p>
      )}

      <p className="text-xs text-gray-500">
        Maximum borrowing period is 30 days.
        All requests require lender approval.
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Send request"}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          className="rounded-lg border border-gray-600 px-4 py-2 text-sm disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}