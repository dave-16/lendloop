"use client";

import { useState } from "react";
import useUtcDate from "./hooks/useUtcDate";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

type LoanFilter =
  | "all"
  | "pending"
  | "approved"
  | "declined"
  | "returned"
  | "overdue";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-[#FFF3C4] text-amber-800",
  approved: "bg-[#E9F7EF] text-green-700",
  declined: "bg-red-50 text-red-700",
  returned: "bg-[#FFF3C4] text-[#806000]",
  overdue: "bg-orange-50 text-orange-800",
};

export default function AdminLoans() {
  const loans = useQuery(api.admin.listLoans);

  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<LoanFilter>("all");

  const today = useUtcDate();

  if (loans === undefined) {
    return (
      <p className="mt-6 text-neutral-600">
        Loading platform loans...
      </p>
    );
  }

  const pendingCount = loans.filter(
    (loan) => loan.status === "pending"
  ).length;

  const approvedCount = loans.filter(
    (loan) => loan.status === "approved"
  ).length;

  const declinedCount = loans.filter(
    (loan) => loan.status === "declined"
  ).length;

  const returnedCount = loans.filter(
    (loan) => loan.status === "returned"
  ).length;

  const overdueCount = loans.filter(
    (loan) =>
      loan.status === "approved" &&
      loan.endDate < today
  ).length;

  const statistics = [
    {
      label: "Total loans",
      value: loans.length,
      color: "text-current",
    },
    {
      label: "Pending",
      value: pendingCount,
      color: "text-amber-800",
    },
    {
      label: "Approved",
      value: approvedCount,
      color: "text-green-700",
    },
    {
      label: "Declined",
      value: declinedCount,
      color: "text-red-700",
    },
    {
      label: "Returned",
      value: returnedCount,
      color: "text-[#806000]",
    },
    {
      label: "Overdue",
      value: overdueCount,
      color: "text-orange-800",
    },
  ];

  const searchTerm = search.trim().toLowerCase();

  const filteredLoans = loans.filter((loan) => {
    const overdue =
      loan.status === "approved" &&
      loan.endDate < today;

    const matchesSearch =
      loan.toolName.toLowerCase().includes(searchTerm) ||
      loan.category.toLowerCase().includes(searchTerm) ||
      loan.lenderName.toLowerCase().includes(searchTerm) ||
      loan.borrowerName.toLowerCase().includes(searchTerm);

    const matchesFilter =
      filter === "all" ||
      (filter === "overdue" && overdue) ||
      loan.status === filter;

    return matchesSearch && matchesFilter;
  });

  return (
    <section className="mt-6 min-w-0">
      {/* Heading */}
      <div className="mb-6">
        <h3 className="text-2xl font-semibold tracking-tight">
          Platform loans
        </h3>

        <p className="mt-1 text-sm text-neutral-600">
          Monitor borrowing requests, active loans,
          returns and overdue tools across LendLoop.
        </p>
      </div>

      {/* Loan statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {statistics.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#E8E5DC] bg-white shadow-sm p-4"
          >
            <p className="text-sm text-neutral-600">
              {stat.label}
            </p>

            <p
              className={`mt-2 text-2xl font-bold ${stat.color}`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Overdue warning */}
      {overdueCount > 0 && (
        <div className="mb-6 rounded-xl border border-orange-500/30 bg-orange-50 p-4">
          <h4 className="font-semibold text-orange-800">
            Overdue loans require attention
          </h4>

          <p className="mt-2 text-sm text-neutral-600">
            {overdueCount} approved loan(s) have passed
            their expected return date.
          </p>

          <button
            type="button"
            onClick={() => setFilter("overdue")}
            className="mt-3 rounded-lg border border-orange-500/40 px-3 py-2 text-sm text-orange-800"
          >
            View overdue loans
          </button>
        </div>
      )}

      {/* Search and status filters */}
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search loans"
          placeholder="Search tools, lenders or borrowers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-0 flex-1 basis-56 rounded-lg border border-[#DCD8CC] bg-white p-3"
        />

        <select
          aria-label="Filter loans"
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as LoanFilter)
          }
          className="rounded-lg border border-[#DCD8CC] bg-white p-3"
        >
          <option value="all">All loans</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="declined">Declined</option>
          <option value="returned">Returned</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {/* Loans table */}
      {filteredLoans.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#E8E5DC] p-8 text-center">
          <p className="font-medium">
            No matching loans
          </p>

          <p className="mt-2 text-sm text-neutral-600">
            Try another search or status filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E8E5DC] bg-white shadow-sm">
          <table className="w-full min-w-max text-left text-sm">
            <thead className="border-b border-[#E8E5DC] bg-[#F5F3ED]">
              <tr>
                <th className="p-4">Tool</th>
                <th className="p-4">Lender</th>
                <th className="p-4">Borrower</th>
                <th className="p-4">Borrowing period</th>
                <th className="p-4">Status</th>
                <th className="p-4">Last reminder</th>
              </tr>
            </thead>

            <tbody>
              {filteredLoans.map((loan) => {
                const overdue =
                  loan.status === "approved" &&
                  loan.endDate < today;

                const displayStatus = overdue
                  ? "overdue"
                  : loan.status;

                const daysOverdue = overdue
                  ? Math.floor(
                      (new Date(today).getTime() -
                        new Date(loan.endDate).getTime()) /
                        86400000
                    )
                  : 0;

                return (
                  <tr
                    key={loan._id}
                    className="border-b border-[#E8E5DC] last:border-b-0 hover:bg-[#FAF9F6]"
                  >
                    {/* Tool */}
                    <td className="p-4">
                      <p className="font-medium">
                        {loan.toolName}
                      </p>
                      {loan.isArchived && <span className="text-xs text-neutral-500">Archived listing</span>}

                      <p className="mt-1 text-xs text-neutral-600">
                        {loan.category}
                      </p>
                    </td>

                    {/* Lender */}
                    <td className="p-4">
                      {loan.lenderName}
                    </td>

                    {/* Borrower */}
                    <td className="p-4">
                      {loan.borrowerName}
                    </td>

                    {/* Loan dates */}
                    <td className="whitespace-nowrap p-4">
                      <p>{loan.startDate}</p>

                      <p className="mt-1 text-xs text-neutral-600">
                        to {loan.endDate}
                      </p>
                    </td>

                    {/* Loan status */}
                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                          STATUS_STYLES[displayStatus]
                        }`}
                      >
                        {displayStatus}
                      </span>

                      {overdue && (
                        <p className="mt-2 text-xs text-orange-800">
                          {daysOverdue} day(s) overdue
                        </p>
                      )}
                    </td>

                    {/* Reminder history */}
                    <td className="whitespace-nowrap p-4">
                      {loan.lastReminderAt !== undefined ? (
                        <div>
                          <p className="text-xs text-[#806000]">
                            Reminder sent
                          </p>

                          <p className="mt-1 text-xs text-neutral-600">
                            {new Date(
                              loan.lastReminderAt
                            ).toLocaleString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-500">
                          Not sent
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <p className="text-xs text-neutral-500">
          Showing {filteredLoans.length} of {loans.length} loans.
        </p>

        <p className="text-xs text-neutral-500">
          Loan dates use UTC.
        </p>
      </div>
    </section>
  );
}
