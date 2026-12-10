"use client";
import { useState } from "react";
import { useQuery } from "convex/react";
import { SignInButton } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import useUtcDate from "./hooks/useUtcDate";
import { CATEGORIES, CategoryPhoto, ToolPicture } from "./EquipmentImages";
export default function PublicToolList() {
 const refreshDate=useUtcDate();
 const tools=useQuery(api.tools.listPublic,{refreshDate});
 const [category,setCategory]=useState("");
 const [search,setSearch]=useState("");
 const filtered=tools?.filter(t=>(!category||t.category===category)&&`${t.name} ${t.category}`.toLowerCase().includes(search.trim().toLowerCase()))??[];
 return <div className="mt-6 space-y-6">
  <label className="flex items-center gap-3 rounded-full border border-[#E8E5DC] bg-white px-5 py-3.5"><svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" aria-label="Search available tools" placeholder="What are you looking for?" value={search} onChange={e=>setSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none"/></label>
  <div>
    <h3 className="mb-2 text-lg font-semibold tracking-tight">Explore categories</h3>
    <div role="group" aria-label="Filter by category" className="grid w-full min-w-0 grid-flow-col auto-cols-[104px] gap-3 overflow-x-auto px-1 pb-4 pt-2 sm:auto-cols-[120px] xl:grid-flow-row xl:grid-cols-9 xl:gap-3">
          {["", ...CATEGORIES].map((item) => (
            <button
              key={item || "all"}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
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
  {tools===undefined?<div role="status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2].map(i=><div key={i} className="h-64 animate-pulse rounded-2xl bg-[#F3F1EB]"/>)}<span className="sr-only">Loading available tools</span></div>:filtered.length===0?<div className="rounded-[24px] border border-dashed border-[#D8D3C5] bg-white p-8 text-center"><h3 className="font-semibold">{tools.length?"No matching tools":"No available tools yet"}</h3><p className="mt-2 text-sm text-neutral-600">{tools.length?"Try a different search or category.":"Check back as community members share equipment."}</p>{tools.length>0&&<button type="button" onClick={()=>{setSearch("");setCategory("");}} className="mt-4 rounded-full bg-[#FFC400] px-5 py-2 text-sm font-semibold">Clear filters</button>}</div>:<><p className="text-sm text-neutral-600">{filtered.length} available {filtered.length===1?"tool":"tools"}</p><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filtered.map(tool=><article key={tool._id} className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-[#E8E5DC] bg-white p-3 shadow-sm"><div className="aspect-[4/3] overflow-hidden rounded-[18px]"><ToolPicture category={tool.category} name={tool.name}/></div><div className="flex flex-1 flex-col p-3"><p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{tool.category}</p><h3 className="mt-2 break-words text-lg font-semibold">{tool.name}</h3><div className="mt-auto pt-5"><SignInButton mode="modal"><button className="w-full rounded-full bg-[#FFC400] px-4 py-3 text-sm font-semibold">Sign in to borrow ↗</button></SignInButton></div></div></article>)}</div></>}
  <p className="text-xs text-neutral-500">Category images are illustrative. Actual equipment details are available after signing in.</p>
 </div>;
}
