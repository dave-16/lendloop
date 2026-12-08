"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import NotificationToasts from "./NotificationToasts";
import { api } from "@/convex/_generated/api";

import BrowseTools from "./BrowseTools";
import MyListings from "./MyListings";
import CreateToolForm from "./CreateToolForm";
import MyRequests from "./MyRequests";
import IncomingRequests from "./IncomingRequests";
import AdminDashboard from "./AdminDashboard";
import NotificationBell from "./NotificationBell";

type DashboardTab =
  | "browse"
  | "listings"
  | "create"
  | "requests"
  | "incoming"
  | "admin";

export default function AuthenticatedDashboard() {
  const [activeTab, setActiveTab] =
    useState<DashboardTab>("browse");

  const currentUser = useQuery(
    api.users.current
  );

  const incomingRequests = useQuery(
    api.loans.listIncomingRequests,
    currentUser ? {} : "skip"
  );

  const pendingCount =
    incomingRequests?.filter(
      (request) => request.status === "pending"
    ).length ?? 0;

  const isAdmin =
    currentUser?.role === "admin";

  const tabs: {
    id: DashboardTab;
    label: string;
    count?: number;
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
      label: "+ List a Tool",
    },
    {
      id: "requests",
      label: "My Requests",
    },
    {
      id: "incoming",
      label: "Incoming Requests",
      count: pendingCount,
    },
  ];

  if (isAdmin) {
    tabs.push({
      id: "admin",
      label: "Admin Dashboard",
    });
  }

  if (!currentUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

          <p className="mt-4 text-sm text-gray-500">
            Preparing your dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

        <NotificationToasts />
      {/* Dashboard header */}

      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          <div className="flex min-h-20 items-center justify-between gap-4">

            {/* Brand */}

            <button
              type="button"
              onClick={() => setActiveTab("browse")}
              className="flex items-center gap-3 text-left"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
                L
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-gray-900">
                  LendLoop
                </h1>

                <p className="hidden text-xs text-gray-500 sm:block">
                  Borrow. Lend. Connect.
                </p>
              </div>
            </button>

            {/* Account and notifications */}

            <div className="flex items-center gap-3">

              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-gray-900">
                  {currentUser.name}
                </p>

                <div className="flex items-center justify-end gap-2">

                  {isAdmin && (
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                      Admin
                    </span>
                  )}

                  {currentUser.trustedLender && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                      Trusted Lender
                    </span>
                  )}

                  {!isAdmin &&
                    !currentUser.trustedLender && (
                      <span className="text-xs text-gray-500">
                        Member
                      </span>
                    )}

                </div>
              </div>

              <NotificationBell
                onNavigate={(tab) =>
                  setActiveTab(tab)
                }
              />

              <UserButton />

            </div>
          </div>

          {/* Dashboard navigation */}

          <nav
            aria-label="Dashboard navigation"
            className="flex gap-2 overflow-x-auto pb-3"
          >
            {tabs.map((tab) => {
              const isActive =
                activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={
                    isActive ? "page" : undefined
                  }
                  onClick={() =>
                    setActiveTab(tab.id)
                  }
                  className={`
                    flex shrink-0 items-center gap-2
                    rounded-lg px-4 py-2.5
                    text-sm font-medium transition
                    ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }
                  `}
                >
                  {tab.label}

                  {tab.count !== undefined &&
                    tab.count > 0 && (
                      <span
                        className={`
                          rounded-full px-2 py-0.5
                          text-[10px] font-bold
                          ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-red-100 text-red-700"
                          }
                        `}
                      >
                        {tab.count >= 100
                          ? "99+"
                          : tab.count}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>

        </div>
      </header>

      {/* Dashboard content */}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {activeTab === "browse" && (
          <BrowseTools />
        )}

        {activeTab === "listings" && (
          <MyListings />
        )}

        {activeTab === "create" && (
          <CreateToolForm />
        )}

        {activeTab === "requests" && (
          <MyRequests />
        )}

        {activeTab === "incoming" && (
          <IncomingRequests />
        )}

        {activeTab === "admin" && isAdmin && (
          <AdminDashboard />
        )}

        {activeTab === "admin" && !isAdmin && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6">
            <h2 className="font-semibold text-red-800">
              Access denied
            </h2>

            <p className="mt-2 text-sm text-red-600">
              Administrator privileges are required.
            </p>
          </div>
        )}

      </main>

      {/* Footer */}

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-gray-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} LendLoop
          </p>

          <p>
            Borrow responsibly. Share confidently.
          </p>
        </div>
      </footer>

    </div>
  );
}