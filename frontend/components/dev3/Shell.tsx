"use client";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";
import Link from "next/link";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { usePathname,useRouter } from "next/navigation";
import { useState,useEffect,useSyncExternalStore,type ReactNode } from "react";
import { request,type Conversation } from "@/lib/dev3-api";
import { ApiError,apiUrl,tokenKey,type User } from "@/lib/api";
import { connectSocket,disconnectSocket,socket } from "@/lib/socket";
import "./stitch.css";
import QueryProvider from "./QueryProvider";
import SearchBox from "../search/SearchBox";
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
  image:"M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01",
  poll:"M4 4h16v16H4zM8 16v-4m4 4V8m4 8v-6",
  event:"M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-12 6 2 2 4-4",
  more_horiz:"M5 12h.01M12 12h.01M19 12h.01",
  thumb_up:"M7 21H4V10h3m0 11V10l5-7 1 1v5h6a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7z",
  repeat:"M17 2l4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3",
  send:"M22 2 9.5 14.5M22 2 14 22l-4.5-7.5L2 10z",
  edit_square:"M12 4H4v16h16v-8M10 14l3-.5 8-8-2.5-2.5-8 8z",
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
export default function Shell({children,viewport=false}:{children:(user:User)=>ReactNode;viewport?:boolean}) {
  return <QueryProvider><ShellContent viewport={viewport}>{children}</ShellContent></QueryProvider>;
}
function ShellContent({children,viewport}:{children:(user:User)=>ReactNode;viewport:boolean}) {
  const { t } = useI18n();

  const router = useRouter();
  const [session, setSession] = useState<{ user: User; token: string } | null>(null);
  const [error, setError] = useState("");
  const user = session?.user;
  const client=useQueryClient();
  const {data:conversations=[]}=useQuery({queryKey:["conversations",user?.id],queryFn:()=>request<Conversation[]>("/conversations"),enabled:Boolean(user)});
  const {data:notifications}=useQuery({queryKey:["notifications",user?.id],queryFn:()=>request<NotificationList>("/notifications"),enabled:Boolean(user)});
  const { data: profile } = useQuery({
    queryKey: ["member-profile", user?.id],
    queryFn: user ? () => request<Pick<User, "avatarUrl" | "coverUrl" | "headline">>(`/users/${encodeURIComponent(user.id)}`) : skipToken,
  });
  const member = session && { ...session.user, avatarUrl: profile?.avatarUrl, coverUrl: profile?.coverUrl, headline: profile?.headline };
  const notificationCount=notifications?.unread??0;
  const unread=conversations.reduce((n,c)=>n+c.unread,0);
  useEffect(()=>{
    let active=true;
    const token=localStorage.getItem(tokenKey);
    if(!token){router.replace("/login");return;}
    const refresh=()=>{if(active)void client.invalidateQueries({queryKey:["conversations"]});};
    request<User>("/auth/me").then(u=>{if(active){setSession({ user: u, token });connectSocket(token);void refresh();}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){localStorage.removeItem(tokenKey);client.clear();router.replace("/login");}else setError(e.message);});
    const refreshNotices=()=>{if(active)void client.invalidateQueries({queryKey:["notifications"]});};
    socket.on("notification:new",refreshNotices);socket.on("connect",refreshNotices);
    socket.on("message:new",refresh);socket.on("message:deleted",refresh);socket.on("message:edited",refresh);socket.on("message:read",refresh);socket.on("connect",refresh);
    return()=>{active=false;socket.off("notification:new",refreshNotices);socket.off("connect",refreshNotices);socket.off("message:new",refresh);socket.off("message:deleted",refresh);socket.off("message:edited",refresh);socket.off("message:read",refresh);socket.off("connect",refresh);disconnectSocket();};
  },[router,client]);
  function signOut() {
    disconnectSocket();
    localStorage.removeItem(tokenKey);
    client.clear();
    router.replace("/login");
  }

  return (
    <MemberSurface viewport={viewport}>
      {session && member && <SharedMemberHeader user={member} token={session.token} unread={unread} notificationCount={notificationCount} onSignOut={signOut} />}
      <main className={"mx-auto w-full max-w-[1200px] px-4 sm:px-6 " + (viewport ? "flex min-h-0 flex-1 flex-col py-3 sm:py-4" : "py-6")}>
        {error ? <p role="alert" className="text-red-700">{t(error)}</p> : member ? children(member) : <p role="status">{t("Loading account…")}</p>}
      </main>
    </MemberSurface>
  );
}

export function MemberSurface({ children, viewport=false }: { children: ReactNode; viewport?:boolean }) {
  const dark = useSyncExternalStore(subscribeTheme, currentTheme, () => false);
  return <div className={"dev3 antialiased " + (viewport ? "flex h-dvh min-h-0 flex-col overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0 [&>header]:shrink-0" : "min-h-screen pb-16 sm:pb-0")} data-theme={dark ? "dark" : "light"}>{children}</div>;
}

type HeaderProps = {
  user: User;
  token: string;
  query?: string;
  unread?: number;
  notificationCount?: number;
  onSignOut: () => void;
};

export function SharedMemberHeader({ user, token, query, unread = 0, notificationCount = 0, onSignOut }: HeaderProps) {
  const { t } = useI18n();
  const path = usePathname();
  const dark = useSyncExternalStore(subscribeTheme, currentTheme, () => false);
  const [menu, setMenu] = useState(false);
  const navigation = [
    { label: "Home", mobile: "Home", icon: "home", href: "/feed" },
    { label: "My Network", mobile: "Network", icon: "group", href: "/network" },
    { label: "Jobs", mobile: "Jobs", icon: "work", href: "/jobs" },
    { label: "Messaging", mobile: "Chat", icon: "chat_bubble", href: "/messages" },
    { label: "Notifications", mobile: "Alerts", icon: "notifications", href: "/notifications" },
  ];
  const accountMenu = (
    <div className="relative">
      <button type="button" aria-label={t("Me")} aria-expanded={menu} onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full p-1 hover:bg-[#F8FAFC]">
        <Avatar person={user} size={32} />
        <span className="hidden text-[13px] font-medium sm:inline">{t("Me")}</span>
        <span className="hidden sm:inline-flex"><Icon name="expand_more" size={18} /></span>
      </button>
      {menu && <div className="absolute left-0 top-full mt-2 w-52 rounded-xl border border-[#E2E6EC] bg-white p-2 shadow-lg sm:right-0 sm:left-auto">
        <Link className="block rounded-lg p-2 hover:bg-[#F8FAFC]" href={"/profile/" + user.id} onClick={() => setMenu(false)}>{t("View profile")}</Link>
        <Link className="block rounded-lg p-2 hover:bg-[#F8FAFC]" href="/settings" onClick={() => setMenu(false)}>{t("Settings")}</Link>
        <Link className="block rounded-lg p-2 hover:bg-[#F8FAFC]" href="/groups" onClick={() => setMenu(false)}>{t("Groups")}</Link>
        <Link className="block rounded-lg p-2 hover:bg-[#F8FAFC]" href="/events" onClick={() => setMenu(false)}>{t("Events")}</Link>
        <button type="button" className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-[#F8FAFC]" onClick={toggleTheme}>
          <Icon name={dark ? "light_mode" : "dark_mode"} size={18} />{dark ? t("Light mode") : t("Dark mode")}
        </button>
        <div className="p-2"><LanguageSwitcher /></div>
        <button type="button" className="w-full rounded-lg p-2 text-left hover:bg-[#F8FAFC]" onClick={onSignOut}>{t("Sign out")}</button>
      </div>}
    </div>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white">
      <div className="mx-auto flex min-h-16 max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:flex-nowrap lg:gap-3 lg:py-0">
        <div className="flex min-w-0 flex-1 items-center gap-4 lg:max-w-md">
          <div className="sm:hidden">{accountMenu}</div>
          <Link href="/feed" aria-label={t("LinkedIn Home")} className="hidden size-9 shrink-0 place-items-center rounded-lg bg-[#0A66C2] text-white sm:grid">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.69 1.39-1.69a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 1 0 0-3.36 1.68 1.68 0 0 0 0 3.36m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
          </Link>
          <SearchBox key={query} token={token} initialQuery={query} />
          <Link href="/messages" aria-label={t("Messaging")} className="relative p-2 text-[#525866] sm:hidden">
            <Icon name="chat_bubble" size={21} />
            {unread > 0 && <span className="absolute top-0 right-0 rounded-full bg-[#0A66C2] px-1 text-[10px] text-white">{unread}</span>}
          </Link>
        </div>
        <nav aria-label={t("Primary navigation")} className="hidden w-full items-center justify-between gap-1 sm:flex lg:w-auto">
          {navigation.map(({ label, mobile, icon, href }) => {
            const active = path.startsWith(href) || (href === "/jobs" && path.startsWith("/companies"));
            const count = href === "/messages" ? unread : href === "/notifications" ? notificationCount : 0;
            return (
              <Link
                key={href}
                href={href}
                aria-label={count ? t(label) + ", " + count + t(" " + "unread") : t(label)}
                aria-current={active ? "page" : undefined}
                className={"relative flex flex-col items-center rounded-lg px-1 py-1.5 text-[11px] leading-4 font-medium sm:px-2 sm:text-xs " +
                  (active ? "text-[#0A66C2]" : "text-[#525866] hover:bg-[#F8FAFC] hover:text-[#191C21]")}
              >
                <Icon name={icon} size={22} />
                <span className="whitespace-nowrap sm:hidden">{t(mobile)}</span>
                <span className="hidden text-center leading-tight sm:inline">{t(label)}</span>
                {count > 0 && <span className={`absolute top-1 right-3.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-xs text-white tabular-nums ${href === "/notifications" ? "bg-[#BA1A1A]" : "bg-[#0A66C2]"}`}>{count}</span>}
                {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#0A66C2]" />}
              </Link>
            );
          })}
          <span aria-hidden="true" className="mx-1 h-7 w-px bg-[#E2E6EC]" />
          {accountMenu}
        </nav>
      </div>
      <nav aria-label={t("Mobile navigation")} className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-[#E2E6EC] bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {[navigation[0], navigation[1], { mobile: "Post", icon: "add", href: "/feed?compose=1" }, navigation[4], navigation[2]].map(({ mobile, icon, href }) => {
          const active = path === href || (href === "/jobs" && path.startsWith("/jobs/"));
          return <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={"relative flex min-w-0 flex-1 flex-col items-center px-0.5 py-2 text-center text-[10px] leading-tight font-medium " + (active ? "text-[#0A66C2]" : "text-[#525866]")}>
            <Icon name={icon} size={20} />{t(mobile)}
            {href === "/notifications" && notificationCount > 0 && <span className="absolute top-1 left-1/2 rounded-full bg-[#0A66C2] px-1 text-[10px] text-white">{notificationCount}</span>}
          </Link>;
        })}
      </nav>
    </header>
  );
}
