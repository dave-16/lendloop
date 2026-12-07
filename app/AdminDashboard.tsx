"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

type AdminTab = "overview" | "users" | "tools" | "loans";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "tools", label: "Tools" },
  { id: "loans", label: "Loans" },
];

function StatCard({
  label,
  value,
  color = "text-current",
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-700 p-5">
      <p className="text-sm text-gray-400">
        {label}
      </p>

      <p className={`mt-3 text-3xl font-bold ${color}`}>
        {value}
      </p>
    </div>
  );
}

function AdminOverview() {
  const stats = useQuery(api.admin.getStats);

  if (stats === undefined) {
    return (
      <p className="mt-6 text-gray-400">
        Loading platform statistics...
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-8">
      <section>
        <h3 className="mb-4 text-lg font-semibold">
          Platform overview
        </h3>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Registered users"
            value={stats.totalUsers}
          />

          <StatCard
            label="Trusted lenders"
            value={stats.trustedLenders}
            color="text-blue-400"
          />

          <StatCard
            label="Total tool records"
            value={stats.totalTools}
          />

          <StatCard
            label="Available listings"
            value={stats.availableTools}
            color="text-green-500"
          />
        </div>
      </section>

      <section>
        <h3 className="mb-4 text-lg font-semibold">
          Loan activity
        </h3>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <StatCard
            label="Total loans"
            value={stats.totalLoans}
          />

          <StatCard
            label="Pending requests"
            value={stats.pendingLoans}
            color="text-yellow-500"
          />

          <StatCard
            label="Approved loans"
            value={stats.approvedLoans}
            color="text-green-500"
          />

          <StatCard
            label="Declined requests"
            value={stats.declinedLoans}
            color="text-red-500"
          />

          <StatCard
            label="Returned tools"
            value={stats.returnedLoans}
            color="text-blue-400"
          />

          <StatCard
            label="Overdue loans"
            value={stats.overdueLoans}
            color="text-orange-500"
          />
        </div>
      </section>

      {stats.overdueLoans > 0 && (
        <div
          role="status"
          className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4"
        >
          <h4 className="font-semibold text-orange-400">
            Overdue loans require attention
          </h4>

          <p className="mt-2 text-sm text-gray-400">
            There are {stats.overdueLoans} overdue loans
            that have not been marked as returned.
          </p>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const user = useQuery(api.users.current);

  const [activeTab, setActiveTab] =
    useState<AdminTab>("overview");

  if (user === undefined) {
    return (
      <p className="mt-6 text-gray-400">
        Verifying administrator permissions...
      </p>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div
        role="alert"
        className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5"
      >
        <h3 className="font-semibold text-red-400">
          Access denied
        </h3>

        <p className="mt-2 text-sm text-gray-400">
          Administrator permissions are required.
        </p>
      </div>
    );
  }

  return (
    <section className="mt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">
            Admin dashboard
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Monitor platform activity and manage
            community resources.
          </p>
        </div>

        <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-400">
          Administrator
        </span>
      </div>

      <nav
        aria-label="Administrator navigation"
        className="flex flex-wrap gap-2 border-b border-gray-700 pb-3"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === tab.id
                ? "bg-white text-black"
                : "text-gray-400 hover:bg-gray-500/10"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && (
        <AdminOverview />
      )}

      {activeTab === "users" && (
        <p className="mt-6 text-gray-400">
          User management is coming next.
        </p>
      )}

      {activeTab === "tools" && (
        <p className="mt-6 text-gray-400">
          Tool moderation is coming next.
        </p>
      )}

      {activeTab === "loans" && (
        <p className="mt-6 text-gray-400">
          Platform loan management is coming next.
        </p>
      )}
    </section>
  );
}