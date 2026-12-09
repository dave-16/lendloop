"use client";
import { useState } from "react";
export const CATEGORIES = ["Power Tools", "Hand Tools", "Garden", "Kitchen", "Camping", "Cleaning", "Automotive", "Other"];
const paths: Record<string,string> = {"Power Tools":"power-tools", "Hand Tools":"hand-tools", Garden:"garden", Kitchen:"kitchen", Camping:"camping", Cleaning:"cleaning", Automotive:"automotive", Other:"other"};
export function CategoryArt({ category, className = "" }: { category: string; className?: string }) {
  let art;
  switch (category) {
    case "Power Tools":
      art = <><path d="M25 24h35l12 8v17H25z" fill="#FFC400"/><rect x="13" y="29" width="12" height="15" rx="3" fill="#454545"/><path d="M4 36h9"/><path d="M43 49l-4 25h16l7-25" fill="#FFC400"/><rect x="34" y="74" width="31" height="10" rx="3" fill="#333"/><path d="M30 31h27M58 36h7M47 54h7"/></>;
      break;
    case "Hand Tools":
      art = <g transform="rotate(32 48 48)"><rect x="42" y="30" width="13" height="53" rx="5" fill="#FFC400"/><path d="M23 15h43l12 13H23z" fill="#777"/><path d="M23 15v13M42 64h13"/></g>;
      break;
    case "Garden":
      art = <><path d="M48 17v39" strokeWidth="7"/><path d="M48 36c-22 0-28-15-26-22 15 0 26 7 26 22z" fill="#9DBB72"/><path d="M48 43c22 0 29-14 27-23-16 0-27 9-27 23z" fill="#79A85E"/><path d="M26 55h44l-6 27H32z" fill="#FFC400"/><rect x="23" y="52" width="50" height="9" rx="3" fill="#E4AC00"/></>;
      break;
    case "Kitchen":
      art = <><path d="M20 42h56v27c0 8-6 13-14 13H34c-8 0-14-5-14-13z" fill="#FFC400"/><path d="M20 48H9v12h11M76 48h11v12H76"/><path d="M15 40h66M29 38c0-12 9-16 19-16s19 4 19 16M42 22v-7h12v7"/></>;
      break;
    case "Camping":
      art = <><path d="M48 14 8 78h80z" fill="#FFC400"/><path d="m48 14 0 64M48 35 26 78h44z" fill="#FFF4CE"/><path d="M8 78h80M48 35v43"/></>;
      break;
    case "Cleaning":
      art = <><path d="M38 20h23v13H38z" fill="#333"/><path d="M32 33h35l7 12v31c0 5-4 8-9 8H34c-5 0-9-3-9-8V45z" fill="#FFC400"/><path d="M49 20V11h24v7H61M33 55h33M33 65h33"/><circle cx="36" cy="77" r="3" fill="#333"/><circle cx="63" cy="77" r="3" fill="#333"/></>;
      break;
    case "Automotive":
      art = <><path d="M17 45l9-20h44l9 20" fill="#FFF4CE"/><rect x="12" y="43" width="72" height="29" rx="9" fill="#FFC400"/><path d="M26 25h44M27 72v9M69 72v9M22 54h10M64 54h10M39 62h18" strokeWidth="5"/></>;
      break;
    default:
      art = <><rect x="13" y="34" width="70" height="45" rx="8" fill="#FFC400"/><path d="M34 34V22h28v12M13 52h70"/><rect x="41" y="46" width="14" height="13" rx="2" fill="#FFF4CE"/></>;
  }
  return <svg aria-hidden="true" viewBox="0 0 96 96" className={className} fill="none" stroke="#292524" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">{art}</svg>;
}


export function CategoryPhoto({category,className=""}:{category:string;className?:string}) {
 const [failed,setFailed]=useState(false);
 if(failed) return <CategoryArt category={category} className={className}/>;
 return <img src={`/images/categories/${paths[category] ?? "other"}.webp`} alt="" loading="lazy" onError={()=>setFailed(true)} className={`object-contain ${className}`}/>;
}
export function ToolPicture({imageUrl,category,name}:{imageUrl?:string|null;category:string;name:string}) {
 const [failed,setFailed]=useState(false);
 return imageUrl && !failed ? <img src={imageUrl} alt={name} loading="lazy" onError={()=>setFailed(true)} className="h-full w-full object-contain p-2"/> : <div className="relative h-full w-full bg-[#FFF4D4]"><CategoryPhoto key={category} category={category} className="h-full w-full"/><span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2 py-1 text-[10px] font-medium text-neutral-700">Illustrative image</span></div>;
}
export function HeroPicture(){const [failed,setFailed]=useState(false);return <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-[24px] bg-[#FFF1C4]">{failed ? <CategoryArt category="Other" className="mx-auto h-full w-2/3"/> : <img src="/images/hero/equipment.webp" alt="Illustrative arrangement of community tools" fetchPriority="high" onError={()=>setFailed(true)} className="h-full w-full object-cover"/>}</div>}
