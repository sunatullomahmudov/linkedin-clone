"use client";
import { useEffect,useRef,useState,type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { request,type Conversation,type Message } from "@/lib/dev3-api";
import { socket } from "@/lib/socket";
import { type User } from "@/lib/api";
import Shell,{button,input,Avatar,Icon} from "./Shell";
function Chat({user}:{user:User}) {
  const query=useSearchParams(),[conversations,setConversations]=useState<Conversation[]>([]),[selected,setSelected]=useState(query.get("userId")??""),[messages,setMessages]=useState<Message[]>([]),[text,setText]=useState(""),[typing,setTyping]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(true),[connected,setConnected]=useState(socket.connected);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null),remoteTimer=useRef<ReturnType<typeof setTimeout>|null>(null),end=useRef<HTMLDivElement>(null);
  const refresh=()=>request<Conversation[]>("/conversations").then(setConversations).catch(e=>setError(e.message));
  useEffect(()=>{
    let active=true;
    request<Conversation[]>("/conversations").then(rows=>{if(active){setConversations(rows);setLoading(false);}}).catch(e=>{if(active){setError(e.message);setLoading(false);}});
    const online=()=>{setConnected(true);void request<Conversation[]>("/conversations").then(setConversations).catch(()=>{});};
    const offline=()=>setConnected(false);
    const onPresence=()=>void request<Conversation[]>("/conversations").then(setConversations).catch(()=>{});
    socket.on("connect",online);socket.on("disconnect",offline);socket.on("user:online",onPresence);socket.on("user:offline",onPresence);
    return()=>{active=false;socket.off("connect",online);socket.off("disconnect",offline);socket.off("user:online",onPresence);socket.off("user:offline",onPresence);};
  },[]);
  useEffect(()=>{
    let active=true;
    const load=()=>{if(selected)void request<Message[]>("/conversations/"+selected+"/messages").then(rows=>{if(active){setMessages(previous=>{const merged=new Map(rows.map(m=>[m.id,m]));for(const m of previous)if((m.senderId===selected||m.receiverId===selected)&&!merged.has(m.id))merged.set(m.id,m);return [...merged.values()].sort((a,b)=>a.createdAt.localeCompare(b.createdAt));});if(socket.connected)socket.emit("message:read",{conversationWith:selected});}}).catch(e=>{if(active)setError(e.message);});};
    const refreshList=()=>void request<Conversation[]>("/conversations").then(setConversations).catch(()=>{});
    const onMessage=(m:Message)=>{refreshList();if(m.senderId===selected||m.receiverId===selected){setMessages(rows=>rows.some(x=>x.id===m.id)?rows:[...rows,m]);if(m.receiverId===user.id)socket.emit("message:read",{conversationWith:selected});}};
    const onRead=({readerId,conversationWith}:{readerId:string;conversationWith:string})=>{refreshList();if(readerId===selected&&conversationWith===user.id)setMessages(rows=>rows.map(m=>m.senderId===user.id?{...m,read:true}:m));};
    const onTyping=({from}:{from:string})=>{if(from===selected){setTyping(true);if(remoteTimer.current)clearTimeout(remoteTimer.current);remoteTimer.current=setTimeout(()=>setTyping(false),1800);}};
    const onStop=({from}:{from:string})=>{if(from===selected)setTyping(false);};
    socket.on("message:new",onMessage);socket.on("message:read",onRead);socket.on("typing:start",onTyping);socket.on("typing:stop",onStop);socket.on("connect",load);load();
    return()=>{active=false;socket.off("message:new",onMessage);socket.off("message:read",onRead);socket.off("typing:start",onTyping);socket.off("typing:stop",onStop);socket.off("connect",load);if(timer.current)clearTimeout(timer.current);if(remoteTimer.current)clearTimeout(remoteTimer.current);if(selected&&socket.connected)socket.emit("typing:stop",{to:selected});};
  },[selected,user.id]);
  useEffect(()=>{end.current?.scrollIntoView({behavior:"smooth",block:"nearest"});},[messages]);
  function select(id:string){setSelected(id);setMessages([]);setTyping(false);setText("");setError("");}
  function changeText(value:string){setText(value);if(!selected||!socket.connected)return;socket.emit(value?"typing:start":"typing:stop",{to:selected});if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>socket.emit("typing:stop",{to:selected}),1000);}
  function send(e:FormEvent){e.preventDefault();if(!text.trim()||!selected||!connected)return;const value=text.trim();setError("");socket.timeout(5000).emit("message:send",{to:selected,text:value},(err:Error|null,result:{ok:boolean;message?:string})=>{if(err||!result?.ok)setError(result?.message??"Message could not be sent.");else{setText("");socket.emit("typing:stop",{to:selected});void refresh();}});}
  const [search,setSearch]=useState(""),[unreadOnly,setUnreadOnly]=useState(false),[mobileThread,setMobileThread]=useState(Boolean(selected));
  const active=conversations.find(c=>c.user.id===selected);
  const visible=conversations.filter(c=>(!unreadOnly||c.unread>0)&&[c.user.firstName,c.user.lastName,c.user.headline,c.lastMessage?.text].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase()));
  const time=(value:string)=>new Date(value).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  return <div>
    {error&&<p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    <div className="grid min-h-[760px] overflow-hidden rounded-[16px] border border-[#E2E6EC] bg-white shadow-sm md:grid-cols-12">
      <aside className={(mobileThread?"hidden md:flex":"flex")+" flex-col border-[#E2E6EC] md:col-span-4 md:border-r"}>
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-4"><h1 className="text-[17px] leading-6 font-semibold">Messaging</h1><span title={connected?"Connected":"Reconnecting"} className="flex items-center gap-1.5 text-[12px] text-[#525866]"><span className={"h-2 w-2 rounded-full "+(connected?"bg-[#057642]":"bg-[#9A5B13]")}/>{connected?"Connected":"Reconnecting"}</span></div>
        <div className="flex flex-col gap-2 border-b border-[#E2E6EC] p-4">
          <label className="relative flex items-center"><span className="absolute left-3 text-[#525866]"><Icon name="search" size={18}/></span><input type="search" aria-label="Search messages" placeholder="Search messages" value={search} onChange={e=>setSearch(e.target.value)} className={input+" py-1.5 pl-9"}/></label>
          <div className="flex items-center gap-1">{[false,true].map(flag=><button type="button" key={String(flag)} aria-pressed={unreadOnly===flag} onClick={()=>setUnreadOnly(flag)} className={"rounded-full border px-3 py-1 text-[12px] leading-4 font-medium "+(unreadOnly===flag?"border-[#0A66C2] bg-[#0A66C2] text-white":"border-[#E2E6EC] bg-white")}>{flag?"Unread ("+conversations.filter(c=>c.unread>0).length+")":"Focused"}</button>)}</div>
        </div>
        <ul className="flex-1 divide-y divide-[#E2E6EC]">
          {loading?<li className="p-4">Loading…</li>:visible.length?visible.map(c=><li key={c.user.id} className={selected===c.user.id?"bg-[#EBF3FC]":"hover:bg-[#F8FAFC]"}><button onClick={()=>{select(c.user.id);setMobileThread(true);}} className="flex w-full items-start gap-2 px-5 py-3.5 text-left"><span className="relative"><Avatar person={c.user}/>{c.online&&<span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-[#057642]"/>}</span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className={"truncate text-[15px] leading-[22px] font-semibold "+(selected===c.user.id?"text-[#004182]":"")}>{c.user.firstName} {c.user.lastName}</span>{c.lastMessage&&<span className="shrink-0 text-[12px] text-[#525866]">{time(c.lastMessage.createdAt)}</span>}</span><span className="mt-0.5 flex items-center justify-between gap-2"><span className="truncate text-[13px] leading-[18px]">{c.lastMessage?.text??c.user.headline??"Start a conversation"}</span>{c.unread>0&&<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0A66C2]"/>}</span></span></button></li>):<li className="p-5 text-[13px] text-[#525866]">{search||unreadOnly?"No matching conversations.":"Accept a connection to start messaging."}</li>}
        </ul>
      </aside>
      <section className={(mobileThread?"flex":"hidden md:flex")+" min-w-0 flex-col md:col-span-8"}>
      {active?<><header className="flex items-center justify-between gap-2 border-b border-[#E2E6EC] px-5 py-4"><div className="flex items-center gap-3"><button type="button" className="text-[#525866] md:hidden" onClick={()=>setMobileThread(false)} aria-label="Back to conversations"><Icon name="arrow_back"/></button><Avatar person={active.user} size={40}/><div><h2 className="text-[15px] font-semibold leading-[22px]">{active.user.firstName} {active.user.lastName}</h2><p className="text-[13px] leading-[18px] text-[#525866]">{active.online?"Online":"Offline"}{active.user.headline?" · "+active.user.headline:""}</p></div></div></header>
        <div className="flex max-h-[540px] min-h-[540px] flex-1 flex-col gap-4 overflow-y-auto bg-[#F8FAFC] p-5">
          {messages.filter(m=>m.senderId===selected||m.receiverId===selected).map((m,i,rows)=>{const own=m.senderId===user.id;const day=new Date(m.createdAt).toLocaleDateString();return <div key={m.id} className="contents">{(i===0||new Date(rows[i-1].createdAt).toLocaleDateString()!==day)&&<div className="flex justify-center"><span className="rounded-full bg-[#EFF2F6] px-3 py-1 text-[12px] font-medium text-[#525866]">{day===new Date().toLocaleDateString()?"Today":day}</span></div>}<div className={"flex max-w-xl items-start gap-2 "+(own?"self-end flex-row-reverse":"self-start")}><Avatar person={own?user:active.user} size={36}/><div className={"flex min-w-0 flex-col gap-1 "+(own?"items-end":"items-start")}><div className="flex items-baseline gap-2 text-[13px]"><span className="font-medium">{own?"You":active.user.firstName+" "+active.user.lastName}</span><span className="text-[#525866]">{time(m.createdAt)}{own&&m.read?" · Read":""}</span></div><div className={"rounded-[16px] px-4 py-3 shadow-sm "+(own?"bg-[#0A66C2] text-white":"border border-[#E2E6EC] bg-white")}><p className="whitespace-pre-wrap break-words text-[14px] leading-[21px]">{m.text}</p></div></div></div></div>})}
          {typing&&<p className="text-[13px] text-[#525866]">{active.user.firstName} is typing…</p>}<div ref={end}/>
        </div>
        <form onSubmit={send} className="flex flex-col gap-2 border-t border-[#E2E6EC] bg-white p-4"><textarea rows={2} className={input+" resize-none"} aria-label="Write a message" placeholder="Write a message..." value={text} onChange={e=>changeText(e.target.value)} maxLength={4000}/><div className="flex items-center justify-between"><button type="button" aria-label="Insert emoji" onClick={()=>changeText(text+" 🙂")} className="grid h-9 w-9 place-items-center rounded-full text-[#525866] hover:bg-[#EFF2F6]"><Icon name="mood"/></button><button className={button} disabled={!text.trim()||!connected}>Send</button></div></form>
      </>:<div className="grid flex-1 place-items-center bg-[#F8FAFC] p-6 text-center text-[#525866]"><div><Icon name="chat_bubble" size={38}/><h2 className="mt-3 text-[17px] font-semibold text-[#191C21]">Select a conversation</h2><p>Reach out to a connection to start a conversation.</p></div></div>}
      </section>
    </div></div>;
}
export default function Messaging(){return <Shell>{user=><Chat user={user}/>}</Shell>}