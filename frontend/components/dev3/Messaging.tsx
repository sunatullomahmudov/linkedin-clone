"use client";
import Image from "next/image";
import { useI18n } from "@/lib/i18n";
import { useEffect,useRef,useState,type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { request,type Conversation,type Message } from "@/lib/dev3-api";
import { socket } from "@/lib/socket";
import { apiUrl, tokenKey, type User } from "@/lib/api";
import Shell,{button,input,Avatar,Icon} from "./Shell";
function ChatImage({id}:{id:string}) {
  const {t}=useI18n();
  const [src,setSrc]=useState(""),[error,setError]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    let url="";
    fetch(apiUrl+"/conversations/images/"+encodeURIComponent(id),{headers:{Authorization:"Bearer "+(localStorage.getItem(tokenKey)??"")},signal:controller.signal,cache:"no-store"})
      .then(response=>{if(!response.ok)throw Error();return response.blob();})
      .then(blob=>{if(!controller.signal.aborted){url=URL.createObjectURL(blob);setSrc(url);}})
      .catch(()=>{if(!controller.signal.aborted)setError(true);});
    return()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
  },[id]);
  return src?<Image src={src} alt={t("Chat photo")} width={360} height={240} unoptimized className="max-h-64 w-auto max-w-full rounded-lg object-contain"/>:<p role="status" className="text-sm">{t(error?"Could not load photo.":"Loading photo…")}</p>;
}
function Chat({user}:{user:User}) {
  const { t, locale } = useI18n();
  const query=useSearchParams(),client=useQueryClient(),[selected,setSelected]=useState(query.get("userId")??""),[text,setText]=useState(""),[typing,setTyping]=useState(false),[actionError,setError]=useState(""),[connected,setConnected]=useState(socket.connected);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null),remoteTimer=useRef<ReturnType<typeof setTimeout>|null>(null),end=useRef<HTMLDivElement>(null);
  const [photo,setPhoto]=useState<File|null>(null);
  const [editing,setEditing]=useState<{id:string;text:string}|null>(null);
  const deleteDialog=useRef<HTMLDialogElement>(null);
  const cancelDeleteButton=useRef<HTMLButtonElement>(null);
  const [deleteTarget,setDeleteTarget]=useState<string|null>(null);
  const [deleteError,setDeleteError]=useState("");
  const fileInput=useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const list=useQuery({queryKey:["conversations",user.id],queryFn:()=>request<Conversation[]>("/conversations")});
  const history=useQuery({queryKey:["messages",user.id,selected],queryFn:()=>request<Message[]>("/conversations/"+selected+"/messages"),enabled:Boolean(selected)});
  const conversations=list.data??[],messages=history.data;
  const loading=list.isLoading;
  const error=actionError||list.error?.message||history.error?.message||"";
  useEffect(()=>{
    function refresh(){void client.invalidateQueries({queryKey:["conversations",user.id]});}
    function online(){setConnected(true);refresh();if(selected)void client.invalidateQueries({queryKey:["messages",user.id,selected]});}
    function offline(){setConnected(false);}
    function onMessage(m:Message){
      refresh();
      const peer=m.senderId===user.id?m.receiverId:m.senderId;
      void client.invalidateQueries({queryKey:["messages",user.id,peer]});
    }
    function onRead({readerId,conversationWith}:{readerId:string;conversationWith:string}){
      refresh();
      const peer=readerId===user.id?conversationWith:readerId;
      void client.invalidateQueries({queryKey:["messages",user.id,peer]});
    }
    function onTyping({from}:{from:string}){if(from===selected){setTyping(true);if(remoteTimer.current)clearTimeout(remoteTimer.current);remoteTimer.current=setTimeout(()=>setTyping(false),1800);}}
    function onStop({from}:{from:string}){if(from===selected)setTyping(false);}
    socket.on("connect",online);socket.on("disconnect",offline);socket.on("user:online",refresh);socket.on("user:offline",refresh);
    socket.on("message:new",onMessage);socket.on("message:deleted",onMessage);socket.on("message:edited",onMessage);socket.on("message:read",onRead);socket.on("typing:start",onTyping);socket.on("typing:stop",onStop);
    return()=>{socket.off("connect",online);socket.off("disconnect",offline);socket.off("user:online",refresh);socket.off("user:offline",refresh);socket.off("message:new",onMessage);socket.off("message:deleted",onMessage);socket.off("message:edited",onMessage);socket.off("message:read",onRead);socket.off("typing:start",onTyping);socket.off("typing:stop",onStop);if(timer.current)clearTimeout(timer.current);if(remoteTimer.current)clearTimeout(remoteTimer.current);if(selected&&socket.connected)socket.emit("typing:stop",{to:selected});};
  },[client,selected,user.id]);
  useEffect(()=>{if(connected&&selected&&messages?.some(m=>m.receiverId===user.id&&!m.read))socket.emit("message:read",{conversationWith:selected});},[connected,messages,selected,user.id]);
  useEffect(()=>{const area=end.current?.parentElement;if(area)area.scrollTo({top:area.scrollHeight,behavior:"auto"});},[messages]);
  function select(id:string){setSelected(id);setTyping(false);setText("");setPhoto(null);setEditing(null);setError("");}
  function changeText(value:string){setText(value);if(!selected||!socket.connected)return;socket.emit(value?"typing:start":"typing:stop",{to:selected});if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>socket.emit("typing:stop",{to:selected}),1000);}
  const sendMutation=useMutation({
    mutationFn:async({to,value,file}:{to:string;value:string;file:File|null})=>{
      const image=file?await file.arrayBuffer():undefined;
      const result=await socket.timeout(15000).emitWithAck("message:send",{to,text:value,image});
      if(!result?.ok)throw Error(result?.message??"Message could not be sent.");
      return result.data as Message;
    },
    onSuccess:async(_, {to})=>{
      socket.emit("typing:stop",{to});
      await Promise.all([
        client.invalidateQueries({queryKey:["conversations",user.id]}),
        client.invalidateQueries({queryKey:["messages",user.id,to]}),
      ]);
    },
  });
  const editMutation=useMutation({
    mutationFn:async({id,text}:{id:string;text:string})=>{
      const result=await socket.timeout(5000).emitWithAck("message:edit",{id,text});
      if(!result?.ok)throw Error(result?.message??"Message could not be edited.");
      return result.data as Message;
    },
    onSuccess:async(message)=>{
      await Promise.all([
        client.invalidateQueries({queryKey:["conversations",user.id]}),
        client.invalidateQueries({queryKey:["messages",user.id,message.receiverId]}),
      ]);
    },
  });
  async function saveEdit(e:FormEvent){
    e.preventDefault();
    if(!editing||!connected||editMutation.isPending)return;
    setError("");
    try{
      const draft=editing;
      await editMutation.mutateAsync(draft);
      setEditing(current=>current?.id===draft.id?null:current);
    }catch(error){setError(error instanceof Error?error.message:"Message could not be edited.");}
  }
  const deleteMutation=useMutation({
    mutationFn:async(id:string)=>{
      const result=await socket.timeout(5000).emitWithAck("message:delete",{id});
      if(!result?.ok)throw Error(result?.message??"Message could not be deleted.");
    },
    onSuccess:async()=>{await Promise.all([
      client.invalidateQueries({queryKey:["conversations",user.id]}),
      client.invalidateQueries({queryKey:["messages",user.id]}),
    ]);},
  });
  function requestDelete(id:string){
    if(!connected||deleteMutation.isPending)return;
    setDeleteTarget(id);
    setDeleteError("");
    deleteDialog.current?.showModal();
    cancelDeleteButton.current?.focus();
  }
  async function remove(e:FormEvent){
    e.preventDefault();
    if(!deleteTarget||!connected||deleteMutation.isPending)return;
    setDeleteError("");
    try{
      await deleteMutation.mutateAsync(deleteTarget);
      deleteDialog.current?.close();
    }catch(error){setDeleteError(error instanceof Error?error.message:"Message could not be deleted.");}
  }
  const sending=useRef(false);
  async function send(e:FormEvent){
    e.preventDefault();
    if((!text.trim()&&!photo)||!selected||!connected||sending.current)return;
    sending.current=true;
    const draft=text,attachment=photo;
    setError("");
    try {
      await sendMutation.mutateAsync({to:selected,value:draft.trim(),file:attachment});
      setPhoto(null);
      setText(current=>current===draft?"":current);
    } catch(error) {
      setError(error instanceof Error?error.message:"Message could not be sent.");
    } finally {
      sending.current=false;
    }
  }
  const [search,setSearch]=useState(""),[unreadOnly,setUnreadOnly]=useState(false),[mobileThread,setMobileThread]=useState(Boolean(selected));
  const active=conversations.find(c=>c.user.id===selected);
  const visible=conversations.filter(c=>(!unreadOnly||c.unread>0)&&[c.user.firstName,c.user.lastName,c.user.headline,c.lastMessage?.text].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase()));
  const time=(value:string)=>new Date(value).toLocaleTimeString(locale, {hour:"2-digit",minute:"2-digit"});
  return <div className="flex min-h-0 flex-1 flex-col">
    {error&&<p role="alert" className="mb-2 max-h-24 shrink-0 overflow-y-auto rounded-lg bg-red-50 p-2 text-red-700">{t(error)}</p>}
    <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-[16px] border border-[#E2E6EC] bg-white shadow-sm md:grid-cols-12">
      <aside className={(mobileThread?"hidden md:flex":"flex")+" min-h-0 min-w-0 flex-col border-[#E2E6EC] md:col-span-4 md:border-r"}>
        <div className="flex shrink-0 items-center justify-between border-b border-[#E2E6EC] px-4 py-2.5">
          <h1 className="text-[17px] leading-6 font-semibold">{t("Messaging")}</h1>
          <div className="flex items-center gap-2">
            {!connected && <span role="status" className="text-xs text-[#525866]">{t("Reconnecting…")}</span>}
            <button type="button" aria-label={t("New message")} onClick={() => { setUnreadOnly(false); setSearch(""); searchInput.current?.focus(); }}
              className="grid size-9 place-items-center rounded-full text-[#0A66C2] hover:bg-[#EBF3FC]">
              <Icon name="edit_square" size={20} />
            </button>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 border-b border-[#E2E6EC] p-3">
          <label className="relative flex items-center"><span className="pointer-events-none absolute left-3 text-[#525866]"><Icon name="search" size={18}/></span><input ref={searchInput} type="search" aria-label={t("Search messages")} placeholder={t("Search messages")} value={search} onChange={e=>setSearch(e.target.value)} className="w-full rounded-full border border-transparent bg-[#EFF2F6] py-2 pr-4 pl-9 text-sm outline-none focus:border-[#0A66C2] focus:bg-white"/></label>
          <div className="flex items-center gap-1">{[false,true].map(flag=><button type="button" key={String(flag)} aria-pressed={unreadOnly===flag} onClick={()=>setUnreadOnly(flag)} className={"rounded-full border px-3 py-1 text-[12px] leading-4 font-medium "+(unreadOnly===flag?"border-[#0A66C2] bg-[#0A66C2] text-white":"border-[#E2E6EC] bg-white")}>{flag?t("Unread")+" ("+conversations.filter(c=>c.unread>0).length+")":t("Focused")}</button>)}</div>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-[#E2E6EC] overflow-y-auto overscroll-contain">
          {loading?<li className="p-4">{t("Loading…")}</li>:visible.length?visible.map(c=><li key={c.user.id} className={selected===c.user.id?"bg-[#EBF3FC]":"hover:bg-[#F8FAFC]"}><button disabled={sendMutation.isPending} onClick={()=>{select(c.user.id);setMobileThread(true);}} className="flex w-full items-start gap-2 px-5 py-3.5 text-left"><span className="relative"><Avatar person={c.user}/>{c.online&&<span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-[#057642]"/>}</span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className={"truncate text-[15px] leading-[22px] font-semibold "+(selected===c.user.id?"text-[#004182]":"")}>{c.user.firstName} {c.user.lastName}</span>{c.lastMessage&&<span className="shrink-0 text-[12px] text-[#525866]">{time(c.lastMessage.createdAt)}</span>}</span><span className="mt-0.5 flex items-center justify-between gap-2"><span className="truncate text-[13px] leading-[18px]">{(c.lastMessage?.text||(c.lastMessage?.imageFile?t("Photo"):c.user.headline??t("Start a conversation")))}</span>{c.unread>0&&<span className="min-w-5 rounded-full bg-[#0A66C2] px-1 text-center text-xs font-semibold text-white">{c.unread}</span>}</span></span></button></li>):<li className="p-5 text-[13px] text-[#525866]">{search||unreadOnly?t("No matching conversations."):t("Accept a connection to start messaging.")}</li>}
        </ul>
      </aside>
      <section className={(mobileThread?"flex":"hidden md:flex")+" min-h-0 min-w-0 flex-col md:col-span-8"}>
      {active?<><header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E6EC] px-4 py-2.5"><div className="flex items-center gap-3"><button type="button" className="text-[#525866] md:hidden" disabled={sendMutation.isPending} onClick={()=>{setMobileThread(false);select("");}} aria-label={t("Back to conversations")}><Icon name="arrow_back"/></button><Avatar person={active.user} size={40}/><div><h2 className="text-[15px] font-semibold leading-[22px]">{active.user.firstName} {active.user.lastName}</h2><p className="text-[13px] leading-[18px] text-[#525866]">{active.online?t("Online"):t("Offline")}{active.user.headline?" · "+active.user.headline:""}</p></div></div></header>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-[#F8FAFC] p-3 sm:p-4 [&>*]:shrink-0">
          {history.isLoading&&<div role="status" aria-label={t("Loading messages")} className="animate-pulse space-y-4"><div className="h-12 w-3/5 rounded-2xl bg-[#E6E9F0]"/><div className="ml-auto h-12 w-2/5 rounded-2xl bg-[#E8EEF7]"/></div>}
          {!history.isLoading&&!history.isError&&!messages?.length&&<p className="m-auto text-center text-[#525866]">{t("Start a conversation with") + " "}{active.user.firstName}.</p>}
          {(messages??[]).filter(m=>m.senderId===selected||m.receiverId===selected).map((m,i,rows)=>{const own=m.senderId===user.id;const day=new Date(m.createdAt).toLocaleDateString(locale);return <div key={m.id} className="contents">{(i===0||new Date(rows[i-1].createdAt).toLocaleDateString(locale)!==day)&&<div className="flex justify-center"><span className="rounded-full bg-[#EFF2F6] px-3 py-1 text-[12px] font-medium text-[#525866]">{day===new Date().toLocaleDateString(locale)?t("Today"):day}</span></div>}<div className={"flex min-w-0 max-w-full items-start gap-2 md:max-w-xl "+(own?"self-end flex-row-reverse":"self-start")}><Avatar person={own?user:active.user} size={36}/><div className={"flex min-w-0 flex-col gap-1 "+(own?"items-end":"items-start")}><div className="flex items-baseline gap-2 text-[13px]"><span className="font-medium">{own?t("You"):active.user.firstName+" "+active.user.lastName}</span><span className="text-[#525866]">{time(m.createdAt)}{own&&m.read?t(" " + "· Read"):""}</span></div><div className={"rounded-[16px] px-4 py-3 shadow-sm "+(own?"bg-[#0A66C2] text-white":"border border-[#E2E6EC] bg-white")}>{m.imageFile&&<ChatImage key={m.id} id={m.id}/>} {own&&editing?.id===m.id?<form onSubmit={saveEdit} className="mt-1 flex w-full min-w-0 flex-col gap-2"><textarea rows={3} maxLength={4000} aria-label={t("Edit message")} className={input+" min-w-0 text-[#191C21]"} value={editing.text} disabled={editMutation.isPending} onChange={e=>setEditing({id:m.id,text:e.target.value})}/><div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={editMutation.isPending} className="rounded-full border border-white px-3 py-1 text-xs font-semibold" onClick={()=>setEditing(null)}>{t("Cancel")}</button><button type="submit" disabled={!connected||editMutation.isPending||(!editing.text.trim()&&!m.imageFile)} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0A66C2] disabled:opacity-50">{t("Save changes")}</button></div></form>:m.text&&<p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-[14px] leading-[21px]">{m.text}</p>}</div>{m.editedAt&&<span className="text-xs text-[#525866]">{t("Edited")}</span>}{own&&editing?.id!==m.id&&<div className="flex gap-3"><button type="button" disabled={!connected||editMutation.isPending||deleteMutation.isPending} onClick={()=>{setError("");setEditing({id:m.id,text:m.text});}} className="text-xs text-[#525866] underline disabled:opacity-50">{t("Edit message")}</button><button type="button" disabled={!connected||editMutation.isPending||deleteMutation.isPending} onClick={()=>requestDelete(m.id)} className="text-xs text-[#525866] underline disabled:opacity-50">{t("Delete message")}</button></div>}</div></div></div>})}
          {typing&&<p className="text-[13px] text-[#525866]">{active.user.firstName}{" " + t("is typing…")}</p>}<div ref={end}/>
        </div>
        <form onSubmit={send} className="flex shrink-0 flex-col gap-1.5 border-t border-[#E2E6EC] bg-white p-3">{photo&&<div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E6EC] p-2 text-sm"><span className="truncate">{photo.name}</span><button type="button" disabled={sendMutation.isPending} className="text-[#0A66C2]" onClick={()=>setPhoto(null)}>{t("Remove image")}</button></div>}<textarea rows={2} className={input+" resize-none py-2"} aria-label={t("Write a message")} placeholder={t("Write a message...")} value={text} disabled={sendMutation.isPending} onChange={e=>changeText(e.target.value)} maxLength={4000}/><div className="flex items-center justify-between"><div className="flex items-center gap-2"><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={t("Add photo")} disabled={sendMutation.isPending} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;if(file.size>2*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type)){setError("Choose a JPG, PNG or WebP image up to 2 MB.");return;}setError("");setPhoto(file);}}/><button type="button" aria-label={t("Add photo")} title={t("Add photo")} disabled={sendMutation.isPending} onClick={()=>fileInput.current?.click()} className="grid size-9 place-items-center rounded-full text-[#0A66C2] hover:bg-[#EFF2F6]"><Icon name="image"/></button><button type="button" aria-label={t("Insert emoji")} disabled={sendMutation.isPending} onClick={()=>changeText(text+" 🙂")} className="grid h-9 w-9 place-items-center rounded-full text-[#525866] hover:bg-[#EFF2F6]"><Icon name="mood"/></button></div><button className={button} disabled={(!text.trim()&&!photo)||!connected||sendMutation.isPending}>{sendMutation.isPending?t("Sending…"):t("Send")}</button></div></form>
      </>:<div className="grid flex-1 place-items-center bg-[#F8FAFC] p-6 text-center text-[#525866]"><div><Icon name="chat_bubble" size={38}/><h2 className="mt-3 text-[17px] font-semibold text-[#191C21]">{t("Select a conversation")}</h2><p>{t("Reach out to a connection to start a conversation.")}</p></div></div>}
      </section>
    </div>
    <dialog ref={deleteDialog} aria-labelledby="delete-message-title" aria-describedby="delete-message-description"
      onClose={()=>{setDeleteTarget(null);setDeleteError("");}}
      onCancel={e=>{if(deleteMutation.isPending)e.preventDefault();}}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[420px] overflow-auto rounded-2xl border border-[#E2E6EC] bg-white text-[#191C21] shadow-xl backdrop:bg-slate-900/50">
      <form onSubmit={remove} aria-busy={deleteMutation.isPending}>
        <header className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-3">
          <h2 id="delete-message-title" className="text-lg font-semibold">{t("Delete message")}</h2>
          <button type="button" aria-label={t("Close")} disabled={deleteMutation.isPending} onClick={()=>deleteDialog.current?.close()} className="grid size-9 place-items-center rounded-full text-[#525866] hover:bg-[#EFF2F6] disabled:opacity-50"><Icon name="close" size={20}/></button>
        </header>
        <div className="space-y-3 px-5 py-5">
          <p id="delete-message-description" className="text-sm leading-6 text-[#525866]">{t("Delete this message for everyone?")}</p>
          {deleteError&&<p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{t(deleteError)}</p>}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t border-[#E2E6EC] px-5 py-3">
          <button type="button" ref={cancelDeleteButton} disabled={deleteMutation.isPending} onClick={()=>deleteDialog.current?.close()} className="rounded-full border border-[#525866] px-4 py-2 text-sm font-semibold text-[#525866] hover:bg-[#EFF2F6] disabled:opacity-50">{t("Cancel")}</button>
          <button type="submit" disabled={!deleteTarget||!connected||deleteMutation.isPending} className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50">{deleteMutation.isPending?t("Loading:"):t("Delete")}</button>
        </footer>
      </form>
    </dialog>
    </div>;
}
export default function Messaging(){return <Shell viewport>{user=><Chat user={user}/>}</Shell>}
