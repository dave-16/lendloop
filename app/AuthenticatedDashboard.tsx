"use client";

import { useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

import CreateToolForm from "./CreateToolForm";
import MyListings from "./MyListings";
import BrowseTools from "./BrowseTools";

type DashboardTab = "browse" | "listings" | "create";

const TABS: {
  id: DashboardTab;
  label: string;
}[] = [
  { id: "browse", label: "Browse Tools" },
  { id: "listings", label: "My Listings" },
  { id: "create", label: "List a Tool" },
];

export default function AuthenticatedDashboard() {
  const { isAuthenticated, isLoading } = useConvexAuth();

  const [activeTab, setActiveTab] =
    useState<DashboardTab>("browse");

  const user = useQuery(
    api.users.current,
    isAuthenticated ? {} : "skip"
  );

  if (isLoading) {
    return (
      <p className="mt-4 text-gray-400">
        Checking authentication...
      </p>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (user === undefined) {
    return (
      <p className="mt-4 text-gray-400">
        Loading your account...
      </p>
    );
  }

  if (user === null) {
    return (
      <p className="mt-4 text-gray-400">
        Initializing your account...
      </p>
    );
  }

  return (
    <section className="mx-auto mt-8 max-w-7xl">

      {/* Dashboard header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">
            Welcome, {user.name}
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Discover, lend and borrow tools in your neighborhood.
          </p>
        </div>

        {user.trustedLender && (
          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-sm text-blue-400">
            Trusted Lender
          </span>
        )}
      </div>

      {/* Dashboard navigation */}
      <nav
        aria-label="Dashboard navigation"
        className="mt-8 flex flex-wrap gap-2 border-b border-gray-700 pb-3"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-white text-black"
                : "text-gray-400 hover:bg-gray-500/10"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Active dashboard view */}
      <div className="min-h-64">
        {activeTab === "browse" && <BrowseTools />}

        {activeTab === "listings" && <MyListings />}

        {activeTab === "create" && <CreateToolForm />}
      </div>

    </section>
  );
}