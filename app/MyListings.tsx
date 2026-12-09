"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import EditToolForm from "./EditToolForm";
import { CategoryArt, ToolPicture } from "./EquipmentImages";
import useUtcDate from "./hooks/useUtcDate";

const STATUS = {
  available: { label: "Available today", style: "bg-[#E9F7EF] text-[#166534]" },
  on_loan: { label: "On loan", style: "bg-[#FFF1CE] text-[#92400E]" },
  overdue: { label: "Overdue", style: "bg-red-50 text-red-700" },
  unavailable: { label: "Unavailable", style: "bg-neutral-100 text-neutral-600" },
  archived: { label: "Archived", style: "bg-neutral-100 text-neutral-600" },
};

type Confirmation = { toolId: Id<"tools">; name: string };
function ArchiveDialog({ item, busy, error, onClose, onConfirm }: { item: Confirmation; busy: boolean; error: string; onClose: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => { const d = ref.current; if (!d) return; d.showModal(); const old = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { d.close(); document.body.style.overflow = old; }; }, []);
  return <dialog ref={ref} aria-labelledby={title} onCancel={e => { e.preventDefault(); if (!busy) onClose(); }} onClick={e => { if (e.target === e.currentTarget && !busy) onClose(); }} className="fixed inset-0 m-auto w-[calc(100%_-_32px)] max-w-md rounded-[24px] border-0 bg-white p-0 text-[#171717] shadow-xl backdrop:bg-black/50">
    <div className="p-6 sm:p-8"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl font-bold text-red-700">!</div><h2 id={title} className="text-2xl font-semibold tracking-tight">Archive this listing?</h2><p className="mt-3 break-words text-sm leading-6 text-neutral-600"><strong>{item.name}</strong> will no longer appear in the marketplace. Pending requests will be declined automatically. Approved loans and historical records will be preserved.</p>{error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="mt-6 flex gap-3"><button type="button" autoFocus disabled={busy} onClick={onClose} className="flex-1 rounded-full border border-[#E8E5DC] py-3 text-sm font-semibold disabled:opacity-50">Cancel</button><button type="button" disabled={busy} onClick={onConfirm} className="flex-1 rounded-full bg-red-700 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Archiving..." : "Confirm archive"}</button></div></div>
  </dialog>;
}

export default function MyListings({ onCreate }: { onCreate?: () => void } = {}) {
  const refreshDate = useUtcDate();
  const tools = useQuery(api.tools.listMine, { refreshDate });
  const removeTool = useMutation(api.tools.remove);
  const [editingId, setEditingId] = useState<Id<"tools"> | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [processing, setProcessing] = useState(false);
  const busy = useRef(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  async function handleArchive(toolId: Id<"tools">) {
    if (busy.current) return;
    busy.current = true; setProcessing(true); setError(""); setSuccess("");
    try { await removeTool({ toolId }); setConfirmation(null); setEditingId(null); setSuccess("Tool archived successfully. Your loan history has been preserved."); }
    catch (err) { console.error("Tool archive failed", err); setError("Unable to archive this tool. Please try again."); }
    finally { busy.current = false; setProcessing(false); }
  }

  const statistics = [
    { label: "Active listings", value: tools?.length, color: "text-[#171717]" },
    { label: "Available today", value: tools?.filter(t => t.isAvailable).length, color: "text-green-700" },
    { label: "On loan", value: tools?.filter(t => t.availabilityStatus === "on_loan").length, color: "text-amber-700" },
    { label: "Overdue", value: tools?.filter(t => t.availabilityStatus === "overdue").length, color: "text-red-700" },
  ];
  const term = search.trim().toLowerCase();
  const visible = tools?.filter(t => (filter === "all" || t.availabilityStatus === filter) && `${t.name} ${t.category} ${t.description}`.toLowerCase().includes(term));
  const editing = tools?.find(t => t._id === editingId);
  return <section className="space-y-7">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Your workspace / My listings</p><h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">Your toolbox.</h1><p className="mt-3 text-sm leading-6 text-neutral-600">Manage your equipment, monitor availability and keep your community sharing.</p></div>{onCreate && <button type="button" onClick={onCreate} className="rounded-full bg-[#FFC400] px-6 py-3 text-sm font-semibold">+ List a tool</button>}</header>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{statistics.map(stat => <div key={stat.label} className="rounded-2xl border border-[#E8E5DC] bg-white p-4 sm:p-5"><p className="text-xs font-medium text-neutral-600">{stat.label}</p><p className={`mt-2 text-3xl font-semibold ${stat.color}`}>{stat.value ?? "—"}</p></div>)}</div>
    {success && <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{success}</p>}
    <div className="flex flex-wrap items-center gap-3"><input type="search" aria-label="Search your listings" placeholder="Search your tools..." value={search} onChange={e => setSearch(e.target.value)} className="min-w-0 flex-1 rounded-full border border-[#E8E5DC] bg-white px-5 py-3 text-sm outline-none focus:border-[#D6A300]"/><select aria-label="Filter by availability" value={filter} onChange={e => setFilter(e.target.value)} className="rounded-full border border-[#E8E5DC] bg-white px-4 py-3 text-sm"><option value="all">All listings</option>{Object.entries(STATUS).filter(([key]) => key !== "archived").map(([key, status]) => <option key={key} value={key}>{status.label}</option>)}</select></div>
    {tools === undefined ? <div role="status" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0,1,2].map(i => <div key={i} className="h-72 animate-pulse rounded-[24px] bg-[#F0EEE7]"/>)}<span className="sr-only">Loading your listings</span></div> : !visible?.length ? <div className="rounded-[24px] border border-dashed border-[#D8D3C5] bg-white p-10 text-center"><CategoryArt category="Other" className="mx-auto mb-4 h-24 w-24"/><h2 className="text-xl font-semibold">{tools.length ? "No matching tools" : "Your toolbox is empty"}</h2><p className="mt-2 text-sm text-neutral-600">{tools.length ? "Try a different search or filter." : "Use List a tool to share your first piece of equipment."}</p>{tools.length > 0 ? <button type="button" onClick={() => {setSearch(""); setFilter("all");}} className="mt-5 rounded-full bg-[#FFC400] px-5 py-3 text-sm font-semibold">Clear filters</button> : onCreate && <button type="button" onClick={onCreate} className="mt-5 rounded-full bg-[#FFC400] px-5 py-3 text-sm font-semibold">List a tool</button>}</div> : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{visible.map(tool => {
      const status = STATUS[tool.availabilityStatus];
      return <article key={tool._id} className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white shadow-sm"><div className="relative m-3 aspect-[16/10] overflow-hidden rounded-[18px] bg-[#F3F1EB]"><ToolPicture key={tool.imageUrl ?? "fallback"} imageUrl={tool.imageUrl} name={tool.name} category={tool.category}/><span className={`absolute left-3 top-3 rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}>{status.label}</span></div><div className="flex flex-1 flex-col p-5 pt-2"><p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{tool.category}</p><h2 className="mt-2 break-words text-xl font-semibold tracking-tight">{tool.name}</h2><p className="mt-2 text-xs text-neutral-600">{tool.condition} condition</p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600">{tool.description}</p><div className="mt-4 space-y-2 rounded-xl bg-[#FAF9F6] p-4 text-xs leading-5 text-neutral-600">
      {tool.availabilityStatus === "available" && <p className="font-medium text-green-800">Available to borrow today.</p>}
      {tool.availabilityStatus === "on_loan" && <><p className="font-semibold text-amber-800">Currently on loan</p>{tool.expectedReturnDate && <p>Expected return: {tool.expectedReturnDate}</p>}<p>Manage this loan in Incoming Requests.</p></>}
      {tool.availabilityStatus === "overdue" && <><p className="font-semibold text-red-700">Overdue loan</p>{tool.expectedReturnDate && <p>Return was due: {tool.expectedReturnDate}</p>}<p>New requests are blocked until the tool is returned.</p></>}
      {tool.availabilityStatus === "unavailable" && <p>Currently unavailable.</p>}
      {tool.nextReservationStart && tool.nextReservationEnd && <div className="border-t border-[#E8E5DC] pt-2"><p className="font-semibold text-neutral-800">Upcoming reservation</p><p>{tool.nextReservationStart} — {tool.nextReservationEnd}</p>{tool.upcomingReservationCount > 1 && <p>{tool.upcomingReservationCount - 1} additional reservation(s)</p>}</div>}
      </div><p className="mt-4 text-xs text-neutral-500">Listed on {new Date(tool.createdAt).toISOString().slice(0,10)}</p><div className="mt-auto flex gap-2 pt-5"><button type="button" disabled={processing} onClick={() => {setSuccess(""); setError(""); setEditingId(tool._id);}} className="flex-1 rounded-full bg-[#FFC400] px-4 py-3 text-sm font-semibold hover:bg-[#EAB308] disabled:opacity-50">Edit listing</button><button type="button" disabled={processing} onClick={() => {setSuccess(""); setError(""); setConfirmation({toolId:tool._id,name:tool.name});}} className="rounded-full border border-[#E8E5DC] px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">Archive</button></div></div></article>;
    })}</div>}
    {tools && <p className="text-xs text-neutral-500">Showing {visible?.length ?? 0} of {tools.length} active listings. Availability dates use UTC.</p>}
    {editing && <EditToolForm key={editing._id} tool={editing} onClose={() => setEditingId(null)}/>}
    {confirmation && <ArchiveDialog item={confirmation} busy={processing} error={error} onClose={() => {setConfirmation(null);setError("");}} onConfirm={() => void handleArchive(confirmation.toolId)}/>}
  </section>;
}
