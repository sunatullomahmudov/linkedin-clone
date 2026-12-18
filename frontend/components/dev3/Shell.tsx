"use client";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { usePathname,useRouter } from "next/navigation";
import { useState,useEffect,useSyncExternalStore,type ReactNode,type FormEvent } from "react";
import { request,type Conversation } from "@/lib/dev3-api";
import { ApiError,apiUrl,tokenKey,type User } from "@/lib/api";
import { connectSocket,disconnectSocket,socket } from "@/lib/socket";
import "./stitch.css";
import QueryProvider from "./QueryProvider";
import type { NotificationList } from "../feed/NotificationsPage";

export const button="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50";
export const secondary="inline-flex items-center justify-center gap-2 rounded-full border border-[#0A66C2] bg-white px-5 py-2 text-sm font-semibold text-[#0A66C2] hover:bg-[#EBF3FC] disabled:opacity-50";
export const input="w-full rounded-[8px] border border-[#E2E6EC] bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#0A66C2] focus:bg-white focus:ring-2 focus:ring-[#0A66C2]/20";
export const panel="rounded-[16px] border border-[#E2E6EC] bg-white p-5 shadow-sm";
const iconPaths:Record<string,string> = {
  home:"M3 10 12 3l9 7v10h-6v-6H9v6H3z",
  group:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  work:"M3 7h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM8 7V4h8v3M2 12h20M10 12v2h4v-2",
  work_outline:"M3 7h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM8 7V4h8v3M2 12h20M10 12v2h4v-2",
  chat_bubble:"M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5zM9 10h6M9 14h4",
  notifications:"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  search:"M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zm5.5-2 5 5",
  expand_more:"m6 9 6 6 6-6",
  bookmark:"M6 3h12v18l-6-4-6 4z",
  dashboard:"M3 3h8v8H3zM13 3h8v5h-8zM3 13h8v8H3zM13 10h8v11h-8z",
  domain:"M4 21V3h12v18M16 9h4v12M2 21h20M8 7h4M8 11h4M8 15h4",
  assignment:"M8 4H5v17h14V4h-3M8 2h8v5H8zM8 12h8M8 16h8",
  add:"M12 5v14M5 12h14",
  check:"m4 12 5 5 11-11",
  check_circle:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM7 12l3 3 7-7",
  close:"m5 5 14 14M19 5 5 19",
  description:"M6 2h8l5 5v15H6zM14 2v6h5M9 12h7M9 16h7",
  arrow_back:"m12 5-7 7 7 7M5 12h15",
  share:"M12 15V3m-5 5 5-5 5 5M4 12v8h16v-8",
  bolt:"m13 2-9 12h7l-1 8 10-13h-8z",
  open_in_new:"M13 3h8v8M21 3l-11 11M10 3H3v18h18v-7",
  mood:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM8 10h.01M16 10h.01M8 15q4 4 8 0",
  dark_mode:"M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10z",
  light_mode:"M12 2v2M12 20v2M2 12h2M20 12h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z",
};
export function Icon({name,size=20,filled=false}:{name:string;size?:number;filled?:boolean}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled&&name==="bookmark"?"currentColor":"none"} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="inline-block shrink-0 align-middle"><path d={iconPaths[name]??"M12 3v18M3 12h18"}/></svg>;
}
export function Avatar({person,size=48}:{person:{firstName:string;lastName:string;avatarUrl?:string};size?:number}) {
  return person.avatarUrl?<Image src={person.avatarUrl.startsWith("/")?apiUrl.replace(/\/api\/?$/,"")+person.avatarUrl:person.avatarUrl} width={size} height={size} unoptimized alt={person.firstName+" "+person.lastName} className="shrink-0 rounded-full border border-[#E2E6EC] object-cover" style={{width:size,height:size}}/>:<span style={{width:size,height:size}} className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#E2E6EC] bg-[#E8EEF7] font-semibold text-[#24344D]">{(person.firstName[0]??"")+(person.lastName[0]??"")}</span>;
}
const themeEvent="dev3-theme-change";
function subscribeTheme(listener:()=>void){window.addEventListener(themeEvent,listener);window.addEventListener("storage",listener);return()=>{window.removeEventListener(themeEvent,listener);window.removeEventListener("storage",listener);};}
function currentTheme(){return localStorage.getItem("linkedin-theme")==="dark";}
function toggleTheme(){localStorage.setItem("linkedin-theme",currentTheme()?"light":"dark");window.dispatchEvent(new Event(themeEvent));}
export default function Shell({children}:{children:(user:User)=>ReactNode}) {
  return <QueryProvider><ShellContent>{children}</ShellContent></QueryProvider>;
}
function ShellContent({children}:{children:(user:User)=>ReactNode}) {
  const dark=useSyncExternalStore(subscribeTheme,currentTheme,()=>false);
  const router=useRouter(),path=usePathname(),[user,setUser]=useState<User|null>(null),[error,setError]=useState(""),[menu,setMenu]=useState(false);
  const client=useQueryClient();
  const {data:conversations=[]}=useQuery({queryKey:["conversations",user?.id],queryFn:()=>request<Conversation[]>("/conversations"),enabled:Boolean(user)});
  const {data:notifications}=useQuery({queryKey:["notifications",user?.id],queryFn:()=>request<NotificationList>("/notifications"),enabled:Boolean(user)});
  const notificationCount=notifications?.unread??0;
  const unread=conversations.reduce((n,c)=>n+c.unread,0);
  useEffect(()=>{
    let active=true;
    const token=localStorage.getItem(tokenKey);
    if(!token){router.replace("/login");return;}
    const refresh=()=>{if(active)void client.invalidateQueries({queryKey:["conversations"]});};
    request<User>("/auth/me").then(u=>{if(active){setUser(u);connectSocket(token);void refresh();}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){localStorage.removeItem(tokenKey);client.clear();router.replace("/login");}else setError(e.message);});
    const refreshNotices=()=>{if(active)void client.invalidateQueries({queryKey:["notifications"]});};
    socket.on("notification:new",refreshNotices);socket.on("connect",refreshNotices);
    socket.on("message:new",refresh);socket.on("message:read",refresh);socket.on("connect",refresh);
    return()=>{active=false;socket.off("notification:new",refreshNotices);socket.off("connect",refreshNotices);socket.off("message:new",refresh);socket.off("message:read",refresh);socket.off("connect",refresh);disconnectSocket();};
  },[router,client]);
  function search(e:FormEvent<HTMLFormElement>){e.preventDefault();const q=String(new FormData(e.currentTarget).get("q")??"").trim();router.push("/search"+(q?"?q="+encodeURIComponent(q):""));}
  const nav=[{label:"Home",icon:"home",href:"/feed"},{label:"My Network",icon:"group",href:"/network"},{label:"Jobs",icon:"work",href:"/jobs"},{label:"Messaging",icon:"chat_bubble",href:"/messages"},{label:"Notifications",icon:"notifications",href:"/notifications"}];
  return <div className="dev3 min-h-screen antialiased" data-theme={dark?"dark":"light"}>
    <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white"><div className="mx-auto flex min-h-16 max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:h-16 lg:flex-nowrap lg:gap-5 lg:py-0">
      <div className="flex min-w-0 flex-1 items-center gap-4 lg:max-w-md"><Link href="/" aria-label="LinkedIn Home" className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-[#0A66C2] text-xl font-bold text-white">in</Link>
      <form onSubmit={search} className="relative w-full"><span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#525866]"><Icon name="search" size={18}/></span><input name="q" type="search" aria-label="Search LinkedIn" placeholder="Search people, jobs, posts..." className="w-full rounded-full border border-transparent bg-[#EFF2F6] py-2 pr-4 pl-10 text-sm outline-none focus:border-[#0A66C2] focus:bg-white"/></form></div>
      <nav aria-label="Primary navigation" className="order-3 flex w-full min-w-0 items-center justify-between gap-0 sm:gap-1 lg:order-none lg:w-auto">
      {nav.map(n=>{const active=n.href!==""&&(n.href==="/"?path==="/":path.startsWith(n.href)||(n.href==="/jobs"&&path.startsWith("/companies")));const style="relative flex flex-col items-center justify-center rounded-[8px] px-1 py-1.5 text-[11px] leading-4 font-medium sm:px-3.5 sm:text-[12px] "+(active?"text-[#0A66C2]":"text-[#525866] hover:bg-[#F8FAFC] hover:text-[#191C21]");const content=<><Icon name={n.icon} size={22} filled={active}/><span className="whitespace-nowrap sm:hidden">{n.label==="My Network"?"Network":n.label==="Messaging"?"Chat":n.label==="Notifications"?"Alerts":n.label}</span><span className="hidden whitespace-nowrap sm:inline">{n.label}</span>{n.href==="/messages"&&unread>0&&<span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0A66C2] px-1 text-[12px] text-white">{unread}</span>}{n.href==="/notifications"&&notificationCount>0&&<span aria-label={notificationCount+" unread notifications"} className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0A66C2] px-1 text-[12px] text-white">{notificationCount}</span>}{active&&<span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#0A66C2]"/>}</>;return n.href?<Link href={n.href} key={n.label} aria-label={n.label} aria-current={active?"page":undefined} className={style}>{content}</Link>:<span key={n.label} title="Available after team integration" aria-disabled="true" className={style}>{content}</span>;})}
      <div className="mx-1 hidden h-7 w-px bg-[#E2E6EC] lg:block"/>
      {user&&<div className="relative"><button onClick={()=>setMenu(!menu)} type="button" aria-label="Me" aria-expanded={menu} className="flex items-center gap-2 rounded-full px-1.5 py-1 hover:bg-[#F8FAFC]"><Avatar person={user} size={32}/><span className="hidden text-[13px] font-medium sm:inline">Me</span><span className="hidden sm:inline-flex"><Icon name="expand_more" size={18}/></span></button>{menu&&<div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-[#E2E6EC] bg-white p-2 shadow-lg"><Link className="block rounded-lg p-2 hover:bg-[#F8FAFC]" href={"/profile/"+user.id}>View profile</Link><button type="button" className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-[#F8FAFC]" onClick={toggleTheme}><Icon name={dark?"light_mode":"dark_mode"} size={18}/>{dark?"Light mode":"Dark mode"}</button><button className="w-full rounded-lg p-2 text-left hover:bg-[#F8FAFC]" onClick={()=>{disconnectSocket();localStorage.removeItem(tokenKey);client.clear();router.replace("/login");}}>Sign out</button></div>}</div>}
      </nav>
    </div></header>
    <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6">{error?<p role="alert" className="text-red-700">{error}</p>:user?children(user):<p role="status">Loading account…</p>}</main>
  </div>;
}
