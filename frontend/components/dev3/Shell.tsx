"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState,useEffect,type ReactNode } from "react";
import { request,type Conversation } from "@/lib/dev3-api";
import { ApiError,tokenKey,type User } from "@/lib/api";
import { connectSocket,disconnectSocket,socket } from "@/lib/socket";
export const button="inline-flex items-center justify-center rounded-lg bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50";
export const secondary="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50";
export const input="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm outline-none focus:border-[#0a66c2]";
export const panel="rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
export default function Shell({children}:{children:(user:User)=>ReactNode}) {
  const router=useRouter(),[user,setUser]=useState<User|null>(null),[error,setError]=useState(""),[unread,setUnread]=useState(0);
  useEffect(()=>{
    let active=true;
    const token=localStorage.getItem(tokenKey);
    if(!token){router.replace("/login");return;}
    const refresh=()=>request<Conversation[]>("/conversations").then(rows=>{if(active)setUnread(rows.reduce((n,c)=>n+c.unread,0));}).catch(()=>{});
    request<User>("/auth/me").then(u=>{if(active){setUser(u);connectSocket(token);void refresh();}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){localStorage.removeItem(tokenKey);router.replace("/login");}else setError(e.message);});
    socket.on("message:new",refresh);socket.on("message:read",refresh);socket.on("connect",refresh);
    return()=>{active=false;socket.off("message:new",refresh);socket.off("message:read",refresh);socket.off("connect",refresh);disconnectSocket();};
  },[router]);
  return <div className="min-h-screen bg-[#f4f6f8] text-slate-900">
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white"><nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
      <Link href="/" className="text-xl font-bold text-[#0a66c2]">LinkedIn Clone</Link>
      <div className="ml-auto flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-600">
        <Link href="/jobs">Jobs</Link><Link href="/messages">Messaging {unread>0&&<span className="rounded-full bg-blue-600 px-2 text-white">{unread}</span>}</Link>
        {user&&<Link href={"/profile/"+user.id}>Me</Link>}
        <button onClick={()=>{disconnectSocket();localStorage.removeItem(tokenKey);router.replace("/login");}}>Sign out</button>
      </div>
    </nav></header>
    <main className="mx-auto max-w-6xl px-4 py-6">{error?<p role="alert" className="text-red-700">{error}</p>:user?children(user):<p role="status">Loading account…</p>}</main>
  </div>;
}
