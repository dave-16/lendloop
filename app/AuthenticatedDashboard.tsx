"use client";

import { useState } from "react";
import { useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";

import BrowseTools from "./BrowseTools";
import MyListings from "./MyListings";
import CreateToolForm from "./CreateToolForm";
import MyRequests from "./MyRequests";
import IncomingRequests from "./IncomingRequests";
import AdminDashboard from "./AdminDashboard";

type DashboardTab =
  | "browse"
  | "listings"
  | "create"
  | "requests"
  | "incoming"
  | "admin";

const TABS: {
  id: DashboardTab;
  label: string;
  adminOnly?: boolean;
}[] = [
  {
    id: "browse",
    label: "Browse Tools",
  },
  {
    id: "listings",
    label: "My Listings",
  },
  {
    id: "create",
    label: "List a Tool",
  },
  {
    id: "requests",
    label: "My Requests",
  },
  {
    id: "incoming",
    label: "Incoming Requests",
  },
  {
    id: "admin",
    label: "Admin Panel",
    adminOnly: true,
  },
];

export default function AuthenticatedDashboard() {
  const { isLoading, isAuthenticated } =
    useConvexAuth();

  const [activeTab, setActiveTab] =
    useState<DashboardTab>("browse");

  const user = useQuery(
    api.users.current,
    isAuthenticated ? {} : "skip"
  );

  const incomingRequests = useQuery(
    api.loans.listIncomingRequests,
    isAuthenticated && user ? {} : "skip"
  );

  if (isLoading) {
    return (
      <p className="mt-8 text-gray-400">
        Connecting to LendLoop...
      </p>
    );
  }

  if (!isAuthenticated) {
    return (
      <p className="mt-8 text-gray-400">
        Please sign in to continue.
      </p>
    );
  }

  if (user === undefined) {
    return (
      <p className="mt-8 text-gray-400">
        Loading your profile...
      </p>
    );
  }

  if (user === null) {
    return (
      <p className="mt-8 text-gray-400">
        Setting up your LendLoop account...
      </p>
    );
  }

  const isAdmin = user.role === "admin";

  const pendingCount =
    incomingRequests?.filter(
      (request) => request.status === "pending"
    ).length ?? 0;

  const visibleTabs = TABS.filter(
    (tab) => !tab.adminOnly || isAdmin
  );

  // Prevent an administrator-only tab from remaining
  // active if administrator permissions are revoked.
  const currentTab =
    activeTab === "admin" && !isAdmin
      ? "browse"
      : activeTab;

  return (
    <div className="mt-8">
      {/* Welcome section */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">
            Welcome, {user.name}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Borrow, lend and share tools with your
            community.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {user.trustedLender && (
            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
              Trusted Lender
            </span>
          )}

          {isAdmin && (
            <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-400">
              Administrator
            </span>
          )}
        </div>
      </div>

      {/* Dashboard navigation */}
      <nav
        aria-label="Dashboard navigation"
        className="flex flex-wrap gap-2 border-b border-gray-700 pb-4"
      >
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={currentTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              currentTab === tab.id
                ? "bg-white text-black"
                : tab.id === "admin"
                  ? "border border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                  : "text-gray-400 hover:bg-gray-500/10"
            }`}
          >
            {tab.label}

            {tab.id === "incoming" &&
              pendingCount > 0 && (
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                  {pendingCount}
                </span>
              )}
          </button>
        ))}
      </nav>

      {/* Dashboard content */}
      <main className="mt-6">
        {currentTab === "browse" && (
          <BrowseTools />
        )}

        {currentTab === "listings" && (
          <MyListings />
        )}

        {currentTab === "create" && (
          <CreateToolForm />
        )}

        {currentTab === "requests" && (
          <MyRequests />
        )}

        {currentTab === "incoming" && (
          <IncomingRequests />
        )}

        {currentTab === "admin" && isAdmin && (
          <AdminDashboard />
        )}
      </main>
    </div>
  );
}