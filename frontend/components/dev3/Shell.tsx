"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname,useRouter } from "next/navigation";
import { useState,useEffect,type ReactNode,type FormEvent } from "react";
import { request,type Conversation } from "@/lib/dev3-api";
import { ApiError,tokenKey,type User } from "@/lib/api";
import { connectSocket,disconnectSocket,socket } from "@/lib/socket";
import "./stitch.css";

export const button="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50";
export const secondary="inline-flex items-center justify-center gap-2 rounded-full border border-[#0A66C2] bg-white px-5 py-2 text-sm font-semibold text-[#0A66C2] hover:bg-[#EBF3FC] disabled:opacity-50";
export const input="w-full rounded-[8px] border border-[#E2E6EC] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#0A66C2] focus:bg-white focus:ring-2 focus:ring-[#0A66C2]/20";
export const panel="rounded-[16px] border border-[#E2E6EC] bg-white p-5 shadow-sm";
export function Icon({name,size=20,filled=false}:{name:string;size?:number;filled?:boolean}) {
  return <span className="material-symbols-outlined" style={{fontSize:size,fontVariationSettings:filled?"'FILL' 1":"'FILL' 0"}} aria-hidden="true">{name}</span>;
}
export function Avatar({person,size=48}:{person:{firstName:string;lastName:string;avatarUrl?:string};size?:number}) {
  return person.avatarUrl?<Image src={person.avatarUrl} width={size} height={size} unoptimized alt={person.firstName+" "+person.lastName} className="shrink-0 rounded-full border border-[#E2E6EC] object-cover" style={{width:size,height:size}}/>:<span style={{width:size,height:size}} className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#E2E6EC] bg-[#E8EEF7] font-semibold text-[#24344D]">{(person.firstName[0]??"")+(person.lastName[0]??"")}</span>;
}
export default function Shell({children}:{children:(user:User)=>ReactNode}) {
  const router=useRouter(),path=usePathname(),[user,setUser]=useState<User|null>(null),[error,setError]=useState(""),[unread,setUnread]=useState(0),[menu,setMenu]=useState(false);
  useEffect(()=>{
    let active=true;
    const token=localStorage.getItem(tokenKey);
    if(!token){router.replace("/login");return;}
    const refresh=()=>request<Conversation[]>("/conversations").then(rows=>{if(active)setUnread(rows.reduce((n,c)=>n+c.unread,0));}).catch(()=>{});
    request<User>("/auth/me").then(u=>{if(active){setUser(u);connectSocket(token);void refresh();}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){localStorage.removeItem(tokenKey);router.replace("/login");}else setError(e.message);});
    socket.on("message:new",refresh);socket.on("message:read",refresh);socket.on("connect",refresh);
    return()=>{active=false;socket.off("message:new",refresh);socket.off("message:read",refresh);socket.off("connect",refresh);disconnectSocket();};
  },[router]);
  function search(e:FormEvent<HTMLFormElement>){e.preventDefault();const q=String(new FormData(e.currentTarget).get("q")??"").trim();router.push("/search"+(q?"?q="+encodeURIComponent(q):""));}
  const nav=[{label:"Home",icon:"home",href:"/"},{label:"My Network",icon:"group",href:"/network"},{label:"Jobs",icon:"work",href:"/jobs"},{label:"Messaging",icon:"chat_bubble",href:"/messages"},{label:"Notifications",icon:"notifications",href:""}];
  return <div className="dev3 min-h-screen antialiased">
    <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white"><div className="mx-auto flex min-h-16 max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:h-16 lg:flex-nowrap lg:gap-5 lg:py-0">
      <div className="flex flex-1 items-center gap-4 lg:max-w-md"><Link href="/" aria-label="LinkedIn Home" className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-[#0A66C2] text-xl font-bold text-white">in</Link>
      <form onSubmit={search} className="relative w-full"><span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#525866]"><Icon name="search" size={18}/></span><input name="q" type="search" aria-label="Search LinkedIn" placeholder="Search people, jobs, posts..." className="w-full rounded-full border border-transparent bg-[#EFF2F6] py-2 pr-4 pl-10 text-sm outline-none focus:border-[#0A66C2] focus:bg-white"/></form></div>
      <nav aria-label="Primary navigation" className="order-3 flex w-full items-center justify-around gap-1 lg:order-none lg:w-auto">
      {nav.map(n=>{const active=n.href!==""&&(n.href==="/"?path==="/":path.startsWith(n.href)||(n.href==="/jobs"&&path.startsWith("/companies")));const style="relative flex flex-col items-center justify-center rounded-[8px] px-2 py-1.5 text-[12px] leading-4 font-medium sm:px-3.5 "+(active?"text-[#0A66C2]":"text-[#525866] hover:bg-[#F8FAFC] hover:text-[#191C21]");const content=<><Icon name={n.icon} size={22} filled={active}/><span className="whitespace-nowrap">{n.label}</span>{n.href==="/messages"&&unread>0&&<span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0A66C2] px-1 text-[12px] text-white">{unread}</span>}{active&&<span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#0A66C2]"/>}</>;return n.href?<Link href={n.href} key={n.label} aria-current={active?"page":undefined} className={style}>{content}</Link>:<span key={n.label} title="Available after team integration" aria-disabled="true" className={style}>{content}</span>;})}
      <div className="mx-1 hidden h-7 w-px bg-[#E2E6EC] lg:block"/>
      {user&&<div className="relative"><button onClick={()=>setMenu(!menu)} type="button" aria-expanded={menu} className="flex items-center gap-2 rounded-full px-1.5 py-1 hover:bg-[#F8FAFC]"><Avatar person={user} size={32}/><span className="hidden text-[13px] font-medium sm:inline">Me</span><Icon name="expand_more" size={18}/></button>{menu&&<div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-[#E2E6EC] bg-white p-2 shadow-lg"><Link className="block rounded-lg p-2 hover:bg-[#F8FAFC]" href={"/profile/"+user.id}>View profile</Link><button className="w-full rounded-lg p-2 text-left hover:bg-[#F8FAFC]" onClick={()=>{disconnectSocket();localStorage.removeItem(tokenKey);router.replace("/login");}}>Sign out</button></div>}</div>}
      </nav>
    </div></header>
    <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6">{error?<p role="alert" className="text-red-700">{error}</p>:user?children(user):<p role="status">Loading account…</p>}</main>
  </div>;
}
