import { SignInButton, Show } from "@clerk/nextjs";
import { Suspense } from "react";
import PublicToolList from "./PublicToolList";
import AuthenticatedDashboard from "./AuthenticatedDashboard";
import { HeroPicture } from "./EquipmentImages";

export default function Home() {
 return <Suspense fallback={<div role="status" className="grid min-h-screen place-items-center text-neutral-600">Loading LendLoop…</div>}>
  <Show when="signed-in"><AuthenticatedDashboard /></Show>
  <Show when="signed-out">
   <div className="min-h-screen bg-[#FAF9F6] text-[#171717]">
    <header className="border-b border-[#E8E5DC] bg-white"><div className="ll-container flex min-h-[76px] items-center justify-between gap-3">
      <a href="/" className="flex items-center gap-2" aria-label="LendLoop home"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FFC400]"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></span><span className="text-2xl font-bold tracking-[-0.07em]">lendloop<span className="text-[#D6A300]">.</span></span></a>
      <nav aria-label="Public navigation" className="hidden gap-6 text-sm font-medium sm:flex"><a href="#available-tools">Explore tools</a><a href="#how-it-works">How it works</a></nav>
      <SignInButton mode="modal"><button className="shrink-0 rounded-full bg-[#171717] px-5 py-3 text-sm font-semibold text-white">Sign in</button></SignInButton>
    </div></header>
    <main className="ll-container py-6 sm:py-10">
     <section className="grid items-center gap-8 overflow-hidden rounded-[28px] border border-[#F0E5B9] bg-gradient-to-br from-[#FFF0B5] via-[#FFF7DB] to-[#FAF9F6] p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:p-14">
       <div><p className="text-xs font-semibold uppercase tracking-widest text-neutral-600">Your community toolbox</p><h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-[-0.06em] sm:text-6xl lg:text-7xl">Make more.<br/>Own less.</h1><p className="mt-5 max-w-lg text-base leading-7 text-neutral-600">Borrow the tools you need, share the equipment you own, and bring your next project to life. No purchase required.</p><div className="mt-7 flex flex-wrap gap-3"><SignInButton mode="modal"><button className="rounded-full bg-[#171717] px-6 py-4 text-sm font-semibold text-white">Join the community ↗</button></SignInButton><a href="#available-tools" className="rounded-full border border-[#D9C98D] bg-white/60 px-6 py-4 text-sm font-semibold">Explore tools</a></div></div>
       <HeroPicture />
     </section>
     <section id="available-tools" className="mt-12 scroll-mt-6 sm:mt-16"><p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Community marketplace</p><h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Find your next tool.</h2><p className="mt-2 text-sm text-neutral-600">Browse available equipment. Sign in to see full details and request borrowing dates.</p><PublicToolList /></section>
     <section id="how-it-works" className="mt-16 scroll-mt-6"><p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Simple by design</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">How it works</h2><div className="mt-6 grid gap-4 md:grid-cols-3">{[{title:"Find a tool",body:"Explore the community catalog and sign in to see equipment details."},{title:"Request your dates",body:"Choose pickup and return dates and wait for the lender to approve."},{title:"Borrow and return",body:"Arrange collection, use the tool responsibly and return it on time."}].map((item,i)=><article key={item.title} className="rounded-[24px] border border-[#E8E5DC] bg-white p-6"><span className="inline-flex rounded-xl bg-[#FFF3C4] px-3 py-2 text-sm font-bold">0{i+1}</span><h3 className="mt-4 text-lg font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-neutral-600">{item.body}</p></article>)}</div></section>
     <section className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-[24px] bg-[#FFC400] p-6 sm:p-9"><div><h2 className="text-2xl font-semibold tracking-tight">A little sharing goes a long way.</h2><p className="mt-2 text-sm">Give your unused equipment a second life.</p></div><SignInButton mode="modal"><button className="rounded-full bg-[#171717] px-6 py-3 text-sm font-semibold text-white">Get started ↗</button></SignInButton></section>
    </main>
    <footer className="mt-8 border-t border-[#E8E5DC]"><div className="ll-container flex flex-wrap items-center justify-between gap-3 py-8 text-sm text-neutral-600"><span className="font-bold text-neutral-900">lendloop.</span><span>Borrow more. Own less.</span><span>© 2026 LendLoop</span></div></footer>
   </div>
  </Show>
 </Suspense>;
}
