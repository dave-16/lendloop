"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import BorrowToolForm from "./BorrowToolForm";
import { CategoryArt, CategoryPhoto, ToolPicture } from "./EquipmentImages";
import useUtcDate from "./hooks/useUtcDate";

const CATEGORIES = ["Power Tools", "Hand Tools", "Garden", "Kitchen", "Camping", "Cleaning", "Automotive", "Other"];

const STATUS = {
  available: { label: "Available today", style: "bg-[#E9F7EF] text-[#166534]" },
  on_loan: { label: "On loan", style: "bg-[#FFF1CE] text-[#92400E]" },
  overdue: { label: "Overdue", style: "bg-red-50 text-red-700" },
  unavailable: { label: "Unavailable", style: "bg-neutral-100 text-neutral-600" },
  archived: { label: "Archived", style: "bg-neutral-100 text-neutral-600" },
};

export default function BrowseTools() {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedToolId, setSelectedToolId] = useState<Id<"tools"> | null>(null);
  const refreshDate = useUtcDate();
  const tools = useQuery(api.tools.listAll, { refreshDate });
  const term = search.trim().toLowerCase();
  const filtered = tools?.filter((tool) =>
    (!category || tool.category === category) &&
    (!availableOnly || tool.isAvailable) &&
    [tool.name, tool.category, tool.description].some((value) => value.toLowerCase().includes(term))
  ) ?? [];

  function chooseCategory(value: string) {
    setCategory(value);
    setSelectedToolId(null);
  }

  function clearFilters() {
    setSearch("");
    setCategory("");
    setAvailableOnly(false);
    setSelectedToolId(null);
  }

  return (
    <section className="space-y-8 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">Community marketplace</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-[#171717] sm:text-4xl">Find your next tool.</h2>
          <p className="mt-2 text-sm text-neutral-600">Discover equipment shared by your community.</p>
        </div>
        {tools && <p className="text-sm text-neutral-600"><span className="font-semibold text-[#166534]">{tools.filter((tool) => tool.isAvailable).length}</span> available today</p>}
      </div>

      {/* Search and availability */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-[#E8E5DC] bg-white px-5 py-3.5 focus-within:ring-2 focus-within:ring-[#FFC400]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-neutral-500" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
          <input type="search" aria-label="Search tools and equipment" placeholder="What are you looking for?" value={search} onChange={(e) => { setSearch(e.target.value); setSelectedToolId(null); }} className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-500" />
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-full border border-[#E8E5DC] bg-white px-5 py-3.5 text-sm font-medium text-neutral-700">
          <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setSelectedToolId(null); }} className="h-4 w-4 accent-[#D6A300]" />
          Available today only
        </label>
      </div>

      {/* Visual categories */}
      <div>
        <h3 className="mb-4 text-lg font-semibold tracking-tight">Explore categories</h3>
        <div role="group" aria-label="Filter by category" className="grid w-full min-w-0 grid-flow-col auto-cols-[104px] gap-3 overflow-x-auto px-1 pb-4 pt-2 sm:auto-cols-[120px] xl:grid-flow-row xl:grid-cols-9 xl:gap-3">
          {["", ...CATEGORIES].map((item) => (
            <button
              key={item || "all"}
              type="button"
              aria-pressed={category === item}
              onClick={() => chooseCategory(item)}
              className={`group flex min-w-0 flex-col items-center gap-2 rounded-2xl border p-2 text-center shadow-sm transition duration-200 motion-safe:hover:-translate-y-1 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A87900] ${category === item ? "border-[#D6A300] bg-[#FFF8DD] shadow-md" : "border-[#E8E5DC] bg-white hover:border-[#D6A300]/50"}`}
            >
              <span className={`mx-auto block aspect-square w-full max-w-[100px] overflow-hidden rounded-xl border ${category === item ? "border-[#EAB308] bg-[#FFF0B5]" : "border-[#F0E4BF] bg-[#FFF3D1]"}`}>
                <CategoryPhoto key={item} category={item} className="h-full w-full" />
              </span>
              <span className="flex min-h-8 items-center justify-center text-xs font-semibold leading-tight text-neutral-800">{item || "All tools"}</span>
              <span aria-hidden="true" className={`h-[3px] w-8 rounded-full ${category === item ? "bg-[#D6A300]" : "bg-transparent"}`} />
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xl font-semibold tracking-tight">{category || "Discover tools"}</h3>
          <div className="flex items-center gap-3 text-sm text-neutral-500">
            {tools && <span>{filtered.length} {filtered.length === 1 ? "listing" : "listings"}</span>}
            {(search || category || availableOnly) && <button type="button" onClick={clearFilters} className="font-semibold text-neutral-800 underline underline-offset-4">Clear filters</button>}
          </div>
        </div>

        {tools === undefined ? (
          <div role="status" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="animate-pulse rounded-[24px] border border-[#E8E5DC] bg-white p-3"><div className="aspect-[4/3] rounded-[18px] bg-[#F3F1EB]"/><div className="mt-4 h-5 w-2/3 rounded bg-neutral-100"/><div className="mt-3 h-4 w-1/2 rounded bg-neutral-100"/></div>)}
            <span className="sr-only">Loading tools</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#D9D5CA] bg-white px-6 py-14 text-center">
            <CategoryArt category="Other" className="mx-auto h-20 w-20" />
            <h3 className="mt-4 text-lg font-semibold">No matching tools</h3>
            <p className="mt-2 text-sm text-neutral-500">Try a different search or change your filters.</p>
            <button type="button" onClick={clearFilters} className="mt-5 rounded-full bg-[#FFC400] px-5 py-3 text-sm font-semibold">Clear filters</button>
          </div>
        ) : (
          <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((tool) => {
              const status = STATUS[tool.availabilityStatus];
              const expanded = selectedToolId === tool._id;
              return (
                <article key={tool._id} className="flex h-full min-w-0 flex-col overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white shadow-sm transition hover:shadow-md">
                  <div className="relative m-3 aspect-[4/3] overflow-hidden rounded-[18px] bg-[#F3F1EB]">
                    <ToolPicture key={tool.imageUrl ?? "fallback"} imageUrl={tool.imageUrl} category={tool.category} name={tool.name} />
                    <span className={`absolute left-2 top-2 rounded-full px-2.5 py-1.5 text-[10px] font-semibold shadow-sm ${status.style}`}>{status.label}</span>
                    {tool.isOwner && <span className="absolute right-2 top-2 rounded-full bg-white px-2.5 py-1.5 text-[10px] font-semibold text-neutral-700 shadow-sm">Your tool</span>}
                  </div>
                  <div className="flex flex-1 flex-col px-4 pb-4 pt-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{tool.category}</p>
                    <h4 className="mt-1 break-words text-lg font-semibold leading-tight tracking-tight text-neutral-900">{tool.name}</h4>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-[#F3F1EB] px-2.5 py-1 text-neutral-700">{tool.condition}</span>
                      {tool.trustedLender && <span className="rounded-full bg-[#E9F7EF] px-2.5 py-1 font-medium text-green-800">✓ Trusted lender</span>}
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600">{tool.description}</p>
                    <div className="mt-4 space-y-2 rounded-xl bg-[#FAF9F6] p-3 text-xs leading-5 text-neutral-600">
                      {tool.availabilityStatus === "available" && <p className="font-medium text-green-800">Ready to borrow today.</p>}
                      {tool.availabilityStatus === "on_loan" && <><p className="font-medium text-amber-800">Currently borrowed.</p>{tool.expectedReturnDate && <p>Expected return: {tool.expectedReturnDate}</p>}<p>Request non-conflicting future dates.</p></>}
                      {tool.availabilityStatus === "overdue" && <><p className="font-medium text-red-700">Awaiting overdue return.</p>{tool.expectedReturnDate && <p>Return was due: {tool.expectedReturnDate}</p>}<p>New requests are temporarily disabled.</p></>}
                      {tool.availabilityStatus === "unavailable" && <p>This listing is unavailable.</p>}
                      {tool.nextReservationStart && tool.nextReservationEnd && <div className="border-t border-[#E8E5DC] pt-2"><p className="font-semibold text-neutral-800">Upcoming reservation</p><p>{tool.nextReservationStart} – {tool.nextReservationEnd}</p>{tool.upcomingReservationCount > 1 && <p>{tool.upcomingReservationCount - 1} additional reservation(s)</p>}</div>}
                    </div>
                    <div className="mt-auto pt-4">
                      {tool.isOwner ? <p className="rounded-full bg-[#F3F1EB] px-3 py-3 text-center text-xs font-medium text-neutral-600">Manage in My Listings</p> : tool.canRequest ? (
                        <>
                          <button type="button" aria-expanded={expanded} onClick={() => setSelectedToolId(expanded ? null : tool._id)} className={`flex w-full items-center justify-between gap-2 rounded-full px-4 py-3 text-left text-sm font-semibold transition ${expanded ? "bg-neutral-100 text-neutral-800" : "bg-[#FFC400] text-[#171717] hover:bg-[#EAB308]"}`}>
                            {expanded ? "Close request" : tool.availabilityStatus === "on_loan" ? "Request future dates" : "Request to borrow"}<span aria-hidden="true">{expanded ? "×" : "↗"}</span>
                          </button>
                          {expanded && <div className="mt-4 border-t border-[#E8E5DC] pt-4">

                            <BorrowToolForm
                                toolId={tool._id}
                                toolName={tool.name}
                                imageUrl={tool.imageUrl}
                                category={tool.category}
                                condition={tool.condition}
                                description={tool.description}
                                trustedLender={tool.trustedLender}
                                expectedReturnDate={tool.expectedReturnDate}
                                nextReservationStart={tool.nextReservationStart}
                                nextReservationEnd={tool.nextReservationEnd}
                                onClose={() => setSelectedToolId(null)}
                              />

                              </div>}
                        </>
                      ) : <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-neutral-100 px-3 py-3 text-xs font-medium text-neutral-500">Temporarily unavailable</button>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {tools && <p className="mt-5 text-xs text-neutral-500">Showing {filtered.length} of {tools.length} listings. Availability dates use UTC.</p>}
      </div>
    </section>
  );
}
