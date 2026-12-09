"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, CartesianGrid, XAxis, YAxis,
} from "recharts";
import AdminUsers from "./AdminUsers";
import AdminTools from "./AdminTools";
import AdminLoans from "./AdminLoans";

type AdminTab = "overview" | "users" | "tools" | "loans";
type IconName = AdminTab | "shield" | "clock" | "arrow";
const paths: Record<IconName, ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  users: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1"/></>,
  tools: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>,
  loans: <><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></>,
  shield: <><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z"/><path d="m8 12 3 3 5-6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
};
function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{paths[name]}</svg>;
}
const TABS: { id: AdminTab; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "users", label: "Members" },
  { id: "tools", label: "Equipment" }, { id: "loans", label: "Loans" },
];
const panel = "min-w-0 rounded-[22px] border border-[#E8E5DC] bg-white p-5 sm:p-6 shadow-sm";
const colors = { available: "#15803D", pending: "#EAB308", overdue: "#DC2626", unavailable: "#A8A29E", archived: "#D6D3D1", returned: "#292524" };
const tooltipStyle = { borderRadius: 12, border: "1px solid #E8E5DC", boxShadow: "0 8px 24px #00000012", fontSize: 12, color: "#171717" };
function Kpi({ label, value, detail, icon, tone }: { label: string; value: number; detail: string; icon: IconName; tone: string }) {
  return <div className={panel}>
    <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium text-neutral-600">{label}</p><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon name={icon}/></span></div>
    <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{value.toLocaleString("en-US")}</p>
    <p className="mt-2 text-xs leading-5 text-neutral-500">{detail}</p>
  </div>;
}
function AdminOverview({ onReview }: { onReview: () => void }) {
  const stats = useQuery(api.admin.getStats);
  if (stats === undefined) return <div role="status" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="h-36 animate-pulse rounded-2xl bg-[#EDEBE5]"/>)}<span className="sr-only">Loading platform statistics</span></div>;
  const equipment = [
    { name: "Available", value: stats.availableTools, color: colors.available },
    { name: "On loan", value: stats.onLoanTools, color: colors.pending },
    { name: "Overdue", value: stats.overdueTools, color: colors.overdue },
    { name: "Unavailable", value: stats.unavailableTools, color: colors.unavailable },
    { name: "Archived", value: stats.archivedTools, color: colors.archived },
  ];
  const activity = [
    { name: "Pending", value: stats.pendingLoans, color: colors.pending },
    { name: "Approved", value: Math.max(0, stats.approvedLoans-stats.overdueLoans), color: colors.available },
    { name: "Overdue", value: stats.overdueLoans, color: colors.overdue },
    { name: "Declined", value: stats.declinedLoans, color: colors.unavailable },
    { name: "Returned", value: stats.returnedLoans, color: colors.returned },
  ];
  const pieData = equipment.filter(item => item.value > 0);
  const trustedPercent = stats.totalUsers ? Math.round(stats.trustedLenders/stats.totalUsers*100) : 0;
  return <div className="mt-6 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-xl font-semibold tracking-tight">Platform overview</h3><p className="mt-1 text-sm text-neutral-500">Your community at a glance.</p></div><span className="flex items-center gap-2 text-xs text-neutral-600"><span className="h-2 w-2 rounded-full bg-green-600"/>Convex live data</span></div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Community members" value={stats.totalUsers} detail="Registered accounts" icon="users" tone="bg-[#FFF3C4] text-[#171717]"/>
      <Kpi label="Trusted lenders" value={stats.trustedLenders} detail={`${trustedPercent}% of community members`} icon="shield" tone="bg-[#E9F7EF] text-green-700"/>
      <Kpi label="Active equipment" value={stats.activeTools} detail={`${stats.availableTools} available today`} icon="tools" tone="bg-[#F3F1EB] text-neutral-800"/>
      <Kpi label="Overdue loans" value={stats.overdueLoans} detail={stats.overdueLoans ? "Requires lender attention" : "No overdue loans"} icon="clock" tone={stats.overdueLoans ? "bg-red-50 text-red-700" : "bg-[#E9F7EF] text-green-700"}/>
    </div>
    {stats.overdueLoans > 0 && <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#F0DFAB] bg-[#FFF8E5] p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE8A0] text-amber-900"><Icon name="clock"/></span><div className="min-w-0 flex-1"><h4 className="text-sm font-semibold">{stats.overdueLoans} overdue {stats.overdueLoans === 1 ? "loan" : "loans"} require attention</h4><p className="mt-1 text-xs text-neutral-600">Approved loans past their scheduled return date.</p></div><button type="button" onClick={onReview} className="inline-flex items-center gap-2 rounded-full bg-[#FFC400] px-4 py-2.5 text-sm font-semibold hover:bg-[#EAB308]">Review loans <Icon name="arrow" className="h-4 w-4"/></button></div>}
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <section className={panel}>
        <h3 className="text-lg font-semibold tracking-tight">Equipment availability</h3><p className="mt-1 text-xs text-neutral-500">Current status of all equipment records</p>
        <div className="mt-5 grid min-w-0 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative h-[230px] min-w-0" aria-label="Equipment availability donut chart">
            {pieData.length ? <ResponsiveContainer width="100%" height="100%" minWidth={0}><PieChart><Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="62%" outerRadius="90%" paddingAngle={pieData.length>1?3:0} stroke="none" isAnimationActive={false}>{pieData.map(item=><Cell key={item.name} fill={item.color}/>)}</Pie><Tooltip contentStyle={tooltipStyle}/></PieChart></ResponsiveContainer> : <div className="absolute inset-5 rounded-full border-[24px] border-[#F3F1EB]"/>}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold tabular-nums">{stats.totalTools}</span><span className="text-[10px] text-neutral-500">Total records</span></div>
          </div>
          <ul className="space-y-3">{equipment.map(item=><li key={item.name} className="flex items-center gap-2 text-xs"><span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{backgroundColor:item.color}}/><span className="flex-1 text-neutral-600">{item.name}</span><strong className="tabular-nums">{item.value}</strong><span className="w-9 text-right tabular-nums text-neutral-500">{stats.totalTools?Math.round(item.value/stats.totalTools*100):0}%</span></li>)}</ul>
        </div>
      </section>
      <section className={panel}>
        <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-semibold tracking-tight">Loan activity</h3><p className="mt-1 text-xs text-neutral-500">Distribution by current loan status</p></div><div className="text-right"><strong className="text-3xl tracking-tight tabular-nums">{stats.totalLoans}</strong><p className="text-[11px] text-neutral-500">Total loans</p></div></div>
        <div className="mt-5 h-[245px] min-w-0" aria-label="Loan status bar chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={activity} margin={{top:12,right:4,bottom:8,left:0}}><CartesianGrid vertical={false} stroke="#E8E5DC" strokeDasharray="4 4"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:10,fill:"#737373"}} interval={0}/><YAxis allowDecimals={false} domain={[0,"auto"]} width={30} axisLine={false} tickLine={false} tick={{fontSize:11,fill:"#737373"}}/><Tooltip cursor={{fill:"#FAF9F6"}} contentStyle={tooltipStyle}/><Bar dataKey="value" name="Loans" radius={[6,6,0,0]} maxBarSize={48} isAnimationActive={false}>{activity.map(item=><Cell key={item.name} fill={item.color}/>)}</Bar></BarChart></ResponsiveContainer></div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral-600">{activity.map(item=><span key={item.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{backgroundColor:item.color}}/>{item.name}: <strong>{item.value}</strong></span>)}</div>
        <p className="mt-3 text-[11px] leading-5 text-neutral-500">Approved excludes overdue loans to avoid counting the same loan twice.</p>
      </section>
    </div>
    <p className="text-xs text-neutral-500">Availability and loan dates use UTC. Counts reflect current records, not historical trends.</p>
  </div>;
}
export default function AdminDashboard() {
  const user = useQuery(api.users.current);
  const [activeTab,setActiveTab] = useState<AdminTab>("overview");
  if (user === undefined) return <p role="status" className="py-8 text-sm text-neutral-500">Verifying administrator permissions...</p>;
  if (!user || user.role !== "admin") return <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">Administrator permissions are required.</div>;
  return <section className="mx-auto min-w-0 max-w-[1440px]">
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFC400]"><Icon name="shield" className="h-7 w-7"/></span><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Management console</p><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Administration</h2></div></div><span className="rounded-full border border-[#E8E5DC] bg-white px-3 py-1.5 text-xs font-medium text-neutral-600">Administrator</span></header>
    <nav aria-label="Administrator navigation" className="flex flex-wrap gap-2 border-b border-[#E8E5DC] pb-4">{TABS.map(tab=><button key={tab.id} type="button" aria-pressed={activeTab===tab.id} onClick={()=>setActiveTab(tab.id)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${activeTab===tab.id?"bg-[#171717] text-white":"text-neutral-600 hover:bg-[#F3F1EB]"}`}><Icon name={tab.id} className="h-4 w-4"/>{tab.label}</button>)}</nav>
    {activeTab==="overview" && <AdminOverview onReview={()=>setActiveTab("loans")}/>}
    {activeTab==="users" && <AdminUsers/>}
    {activeTab==="tools" && <AdminTools/>}
    {activeTab==="loans" && <AdminLoans/>}
  </section>;
}
