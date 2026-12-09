"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";

import { api } from "@/convex/_generated/api";

import { HeroPicture } from "./EquipmentImages";
import BrowseTools from "./BrowseTools";
import MyListings from "./MyListings";
import CreateToolForm from "./CreateToolForm";
import MyRequests from "./MyRequests";
import IncomingRequests from "./IncomingRequests";
import AdminDashboard from "./AdminDashboard";
import NotificationBell from "./NotificationBell";
import NotificationToasts from "./NotificationToasts";

type DashboardTab =
  | "browse"
  | "listings"
  | "create"
  | "requests"
  | "incoming"
  | "admin";

const NAV_ITEMS: {
  id: DashboardTab;
  label: string;
}[] = [
  { id: "browse", label: "Explore tools" },
  { id: "listings", label: "My listings" },
  { id: "requests", label: "My requests" },
  { id: "incoming", label: "Incoming requests" },
];

function BrandLogo() {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#FFC400] text-[#171717]">
        <svg
          width="27"
          height="27"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
          <path d="M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
        </svg>
      </div>

      <span className="text-[23px] sm:text-[27px] font-bold tracking-[-0.07em] text-[#171717]">
        lendloop
        <span className="text-[#D6A300]">.</span>
      </span>
    </div>
  );
}

export default function AuthenticatedDashboard() {
  const [activeTab, setActiveTab] =
    useState<DashboardTab>("browse");

  const currentUser = useQuery(api.users.current);

  const incomingRequests = useQuery(
    api.loans.listIncomingRequests,
    currentUser ? {} : "skip"
  );

  const pendingCount =
    incomingRequests?.filter(
      (request) => request.status === "pending"
    ).length ?? 0;

  const isAdmin = currentUser?.role === "admin";

  const tabs = isAdmin
    ? [
        ...NAV_ITEMS,
        {
          id: "admin" as const,
          label: "Administration",
        },
      ]
    : NAV_ITEMS;

  function navigate(tab: DashboardTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  }

  if (!currentUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6]">
        <div className="flex flex-col items-center gap-5">
          <BrandLogo />

          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#FFF1B8] border-t-[#171717]" />

          <p className="text-sm text-neutral-500">
            Getting your workspace ready...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#171717]">

      <NotificationToasts />

      {/* Main navigation */}

      <header className="sticky top-0 z-40 border-b border-[#E8E5DC] bg-white">

        <div className="mx-auto max-w-[1440px] px-3 sm:px-8 lg:px-12">

          <div className="flex min-h-[76px] items-center justify-between gap-2 sm:gap-4">

            <button
              type="button"
              aria-label="LendLoop home"
              onClick={() => navigate("browse")}
            >
              <BrandLogo />
            </button>

            {/* Desktop navigation */}

            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-1 2xl:flex"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={
                    activeTab === tab.id
                      ? "page"
                      : undefined
                  }
                  onClick={() => navigate(tab.id)}
                  className={`relative whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-[#FFF3C4] text-[#171717]"
                      : "text-neutral-500 hover:bg-[#F5F3ED] hover:text-black"
                  }`}
                >
                  {tab.label}

                  {tab.id === "incoming" &&
                    pendingCount > 0 && (
                      <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-[#FFC400] px-1.5 py-0.5 text-[10px] font-bold text-black">
                        {pendingCount >= 100
                          ? "99+"
                          : pendingCount}
                      </span>
                    )}
                </button>
              ))}
            </nav>

            {/* Account controls */}

            <div className="flex shrink-0 items-center gap-3 sm:gap-4">

              <button
                type="button"
                onClick={() => navigate("create")}
                className="hidden items-center gap-2 rounded-full bg-[#FFC400] px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#EAB308] sm:inline-flex"
              >
                <span className="text-xl leading-none">
                  +
                </span>
                List a tool
              </button>

              <NotificationBell
                onNavigate={(tab) => navigate(tab)}
              />

              <div className="hidden h-8 w-px bg-[#E8E5DC] sm:block" />

              <div className="flex items-center gap-3">

                <div className="hidden text-right lg:block">
                  <p className="max-w-[130px] truncate text-sm font-semibold">
                    {currentUser.name}
                  </p>

                  <p className="text-[11px] text-neutral-500">
                    {isAdmin
                      ? "Administrator"
                      : currentUser.trustedLender
                        ? "Trusted lender"
                        : "Community member"}
                  </p>
                </div>

                <UserButton />

              </div>
            </div>
          </div>

          {/* Tablet and mobile navigation */}

          <nav
            aria-label="Mobile navigation"
            className="ll-hide-scrollbar flex items-center gap-2 overflow-x-auto pb-4 2xl:hidden"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={
                  activeTab === tab.id
                    ? "page"
                    : undefined
                }
                onClick={() => navigate(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#171717] text-white"
                    : "bg-[#F3F1EB] text-neutral-600"
                }`}
              >
                {tab.label}

                {tab.id === "incoming" &&
                  pendingCount > 0 && (
                    <span className="rounded-full bg-[#FFC400] px-2 py-0.5 text-[10px] font-bold text-black">
                      {pendingCount >= 100
                        ? "99+"
                        : pendingCount}
                    </span>
                  )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => navigate("create")}
              className="shrink-0 rounded-full bg-[#FFC400] px-4 py-2.5 text-sm font-semibold sm:hidden"
            >
              + List a tool
            </button>
          </nav>

        </div>
      </header>

      {/* Main workspace */}

      <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-9 lg:px-12">

        {activeTab === "browse" && (
          <div>

            {/* Marketplace hero */}

            <section className="relative overflow-hidden rounded-[28px] border border-[#F0E5B9] bg-gradient-to-br from-[#FFF0B5] via-[#FFF7DB] to-[#FAF9F6]">

              {/* Decorative background */}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-32 h-[440px] w-[440px] rounded-full border-[60px] border-white/30"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-40 right-32 h-[340px] w-[340px] rounded-full bg-[#FFC400]/10"
              />

              <div className="relative grid items-center gap-8 p-7 sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:p-14">

                <div>

                  <span className="inline-flex items-center gap-2 rounded-full border border-[#E8D794] bg-white/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
                    <span className="h-2 w-2 rounded-full bg-[#D6A300]" />
                    Your community toolbox
                  </span>

                  <h1 className="mt-5 text-[38px] font-semibold leading-[1.07] tracking-[-0.055em] sm:text-[52px] lg:text-[60px]">
                    Make more.
                    <br />
                    Own less.
                  </h1>

                  <p className="mt-5 max-w-[450px] text-sm leading-7 text-neutral-600 sm:text-base">
                    Discover useful tools in your community.
                    Borrow what you need, share what you own,
                    and make your next project happen.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-3">

                    <a
                      href="#marketplace-tools"
                      className="inline-flex items-center gap-3 rounded-full bg-[#171717] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                    >
                      Explore tools
                      <span aria-hidden="true">↗</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => navigate("create")}
                      className="rounded-full border border-[#D9C98D] bg-white/50 px-6 py-3.5 text-sm font-medium transition hover:bg-white"
                    >
                      Share a tool
                    </button>

                  </div>

                </div>

                <HeroPicture />
              </div>
            </section>

            {/* Marketplace content */}

            <div
              id="marketplace-tools"
              className="mt-8 scroll-mt-44"
            >
              <BrowseTools />
            </div>

          </div>
        )}

        {activeTab === "listings" && (
          <MyListings onCreate={() => navigate("create")} />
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
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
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

      <footer className="mt-12 border-t border-[#E8E5DC]">

        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-5 px-5 py-7 sm:px-8 lg:px-12">

          <div>
            <span className="text-lg font-bold tracking-tight">
              lendloop.
            </span>

            <p className="mt-1 text-xs text-neutral-500">
              A little sharing goes a long way.
            </p>
          </div>

          <p className="text-xs text-neutral-500">
            © 2026 LendLoop
          </p>

        </div>
      </footer>

    </div>
  );
}
