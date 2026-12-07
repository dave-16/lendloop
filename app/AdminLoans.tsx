"use client";

import { useState } from "react";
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
  pending: "bg-yellow-500/10 text-yellow-500",
  approved: "bg-green-500/10 text-green-500",
  declined: "bg-red-500/10 text-red-400",
  returned: "bg-blue-500/10 text-blue-400",
  overdue: "bg-orange-500/10 text-orange-400",
};

export default function AdminLoans() {
  const loans = useQuery(api.admin.listLoans);

  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<LoanFilter>("all");

  const today = new Date()
    .toISOString()
    .slice(0, 10);

  if (loans === undefined) {
    return (
      <p className="mt-6 text-gray-400">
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
      color: "text-yellow-500",
    },
    {
      label: "Approved",
      value: approvedCount,
      color: "text-green-500",
    },
    {
      label: "Declined",
      value: declinedCount,
      color: "text-red-400",
    },
    {
      label: "Returned",
      value: returnedCount,
      color: "text-blue-400",
    },
    {
      label: "Overdue",
      value: overdueCount,
      color: "text-orange-400",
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
    <section className="mt-6">
      {/* Heading */}
      <div className="mb-6">
        <h3 className="text-xl font-semibold">
          Platform loans
        </h3>

        <p className="mt-1 text-sm text-gray-400">
          Monitor borrowing requests, active loans,
          returns and overdue tools across LendLoop.
        </p>
      </div>

      {/* Loan statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {statistics.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-gray-700 p-4"
          >
            <p className="text-sm text-gray-400">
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
        <div className="mb-6 rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
          <h4 className="font-semibold text-orange-400">
            Overdue loans require attention
          </h4>

          <p className="mt-2 text-sm text-gray-400">
            {overdueCount} approved loan(s) have passed
            their expected return date.
          </p>

          <button
            type="button"
            onClick={() => setFilter("overdue")}
            className="mt-3 rounded-lg border border-orange-500/40 px-3 py-2 text-sm text-orange-400"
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
          className="min-w-48 flex-1 rounded-lg border border-gray-600 bg-transparent p-3"
        />

        <select
          aria-label="Filter loans"
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as LoanFilter)
          }
          className="rounded-lg border border-gray-600 bg-transparent p-3"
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
        <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
          <p className="font-medium">
            No matching loans
          </p>

          <p className="mt-2 text-sm text-gray-400">
            Try another search or status filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-700">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-700 bg-gray-500/5">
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
                    className="border-b border-gray-800 last:border-b-0"
                  >
                    {/* Tool */}
                    <td className="p-4">
                      <p className="font-medium">
                        {loan.toolName}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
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

                      <p className="mt-1 text-xs text-gray-400">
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
                        <p className="mt-2 text-xs text-orange-400">
                          {daysOverdue} day(s) overdue
                        </p>
                      )}
                    </td>

                    {/* Reminder history */}
                    <td className="whitespace-nowrap p-4">
                      {loan.lastReminderAt !== undefined ? (
                        <div>
                          <p className="text-xs text-blue-400">
                            Reminder sent
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {new Date(
                              loan.lastReminderAt
                            ).toLocaleString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-500">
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
        <p className="text-xs text-gray-500">
          Showing {filteredLoans.length} of {loans.length} loans.
        </p>

        <p className="text-xs text-gray-500">
          Loan dates use UTC.
        </p>
      </div>
    </section>
  );
}