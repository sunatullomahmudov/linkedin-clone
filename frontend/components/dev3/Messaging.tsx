"use client";
import { useEffect,useRef,useState,type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { request,type Conversation,type Message } from "@/lib/dev3-api";
import { socket } from "@/lib/socket";
import { type User } from "@/lib/api";
import Shell,{button,input,panel} from "./Shell";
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
  const active=conversations.find(c=>c.user.id===selected);
  return <div className="space-y-3"><div className="flex justify-between"><h1 className="text-2xl font-bold">Messaging</h1><p className="text-sm text-slate-500">{connected?"Connected":"Reconnecting…"}</p></div>{error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    <div className={panel+" grid min-h-[600px] overflow-hidden p-0 md:grid-cols-[300px_1fr]"}>
      <aside className="border-b border-slate-200 md:border-r md:border-b-0"><h2 className="border-b p-4 font-semibold">Conversations</h2>{loading?<p className="p-4">Loading…</p>:conversations.length?conversations.map(c=><button key={c.user.id} onClick={()=>select(c.user.id)} className={"block w-full border-b border-slate-100 p-4 text-left hover:bg-slate-50 "+(selected===c.user.id?"bg-blue-50":"")}><div className="flex items-center gap-2"><span className={"h-2 w-2 rounded-full "+(c.online?"bg-green-500":"bg-slate-300")}/><span className="font-semibold">{c.user.firstName} {c.user.lastName}</span>{c.unread>0&&<span className="ml-auto rounded-full bg-blue-600 px-2 text-xs text-white">{c.unread}</span>}</div><p className="truncate text-sm text-slate-500">{c.lastMessage?.text??c.user.headline??"Start a conversation"}</p></button>):<p className="p-4 text-sm text-slate-500">Accept a connection to start messaging.</p>}</aside>
      <section className="flex min-h-[500px] flex-col">{active?<><div className="border-b border-slate-200 p-4"><h2 className="font-semibold">{active.user.firstName} {active.user.lastName}</h2><p className="text-sm text-slate-500">{active.online?"Online":"Offline"}</p></div><div className="flex max-h-[480px] min-h-[300px] flex-1 flex-col gap-3 overflow-y-auto p-4">{messages.filter(m=>m.senderId===selected||m.receiverId===selected).map(m=><div key={m.id} className={"max-w-[80%] rounded-xl p-3 text-sm "+(m.senderId===user.id?"self-end bg-[#0a66c2] text-white":"self-start bg-slate-100")}><p className="whitespace-pre-wrap break-words">{m.text}</p><p className="mt-1 text-right text-[11px] opacity-80">{new Date(m.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}{m.senderId===user.id&&m.read?" · Read":""}</p></div>)}{typing&&<p className="text-sm text-slate-500">Typing…</p>}<div ref={end}/></div><form onSubmit={send} className="flex gap-2 border-t p-3"><input className={input} aria-label="Write a message" placeholder="Write a message…" value={text} onChange={e=>changeText(e.target.value)} maxLength={4000}/><button className={button} disabled={!text.trim()||!connected}>Send</button></form></>:<div className="grid flex-1 place-items-center text-slate-500">Select a conversation</div>}</section>
    </div></div>;
}
export default function Messaging(){return <Shell>{user=><Chat user={user}/>}</Shell>}
