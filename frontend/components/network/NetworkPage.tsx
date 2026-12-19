"use client";
import { useI18n } from "@/lib/i18n";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText, useSession } from "@/lib/session";
import MemberHeader from "@/components/MemberHeader";
import { Avatar, Icon, MemberSurface } from "@/components/dev3/Shell";
import Person, { type PersonSummary } from "./Person";

export type Connection = { id: string; senderId: string; receiverId: string; status: "pending" | "accepted" | "declined"; person: PersonSummary };
type Suggestion = PersonSummary & { mutualCount: number };
type Network = { incoming: Connection[]; sent: Connection[]; connections: Connection[]; suggestions: Suggestion[] };
const buttonClass = "rounded-full border border-[#0a66c2] px-3 py-1.5 text-sm font-semibold text-[#0a66c2] disabled:opacity-50";

async function loadNetwork(token: string, signal?: AbortSignal): Promise<Network> {
  const options = { headers: authHeaders(token), signal };
  const [incoming, sent, connections, suggestions] = await Promise.all([
    apiRequest<Connection[]>("/connections/requests", options),
    apiRequest<Connection[]>("/connections/sent", options),
    apiRequest<Connection[]>("/connections", options),
    apiRequest<Suggestion[]>("/users/suggestions", options),
  ]);
  return { incoming, sent, connections, suggestions };
}

export default function NetworkPage({ showConnections }: { showConnections: boolean }) {
  const { t } = useI18n();
  const { session, error: sessionError } = useSession();
  const [network, setNetwork] = useState<Network | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connectionQuery, setConnectionQuery] = useState("");
  const token = session?.token;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    loadNetwork(token, controller.signal).then((data) => {
      if (!controller.signal.aborted) setNetwork(data);
    }).catch((error) => {
      if (!controller.signal.aborted) setError(errorText(error));
    });
    return () => controller.abort();
  }, [token]);

  async function changeConnection(path: string, method: string) {
    if (!token) return;
    setBusy(true);
    setError("");

    try {
      await apiRequest(`/connections/${path}`, { method, headers: authHeaders(token) });
      setNetwork(await loadNetwork(token));
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  if (showConnections) {
    const matches = network?.connections.filter(({ person }) =>
      `${person.firstName} ${person.lastName}`.toLowerCase().includes(connectionQuery.trim().toLowerCase()),
    );
    return (
      <MemberSurface>
        {session && <MemberHeader token={session.token} user={session.user} />}
        <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
          <div className="max-w-[760px] overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-sm">
            <header className="space-y-4 border-b border-[#E2E6EC] p-5 sm:p-6">
              <Link href="/network" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0A66C2] hover:underline"><Icon name="arrow_back" size={16} />{" " + t("My Network")}</Link>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">{network ? `${network.connections.length} Connections` : t("Connections")}</h1>
                <input type="search" value={connectionQuery} onChange={(event) => setConnectionQuery(event.target.value)} aria-label={t("Filter connections")} placeholder={t("Search by name...")}
                  className="rounded-full border border-[#E2E6EC] bg-[#EFF2F6] px-3.5 py-2 outline-none focus:border-[#0A66C2]" />
              </div>
            </header>
            {(sessionError || error) && <p role="alert" className="p-5 text-red-700">{t(sessionError || error)}</p>}
            {!network && !sessionError && !error && <p role="status" className="p-5">{t("Loading connections…")}</p>}
            {matches?.length === 0 && <p className="p-5 text-[#525866]">{connectionQuery ? t("No matching connections.") : t("No connections yet.")}</p>}
            <ul className="divide-y divide-[#E2E6EC]">
              {matches?.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                <Person person={item.person} />
                <div className="flex items-center gap-2">
                  <Link className={buttonClass} href={`/messages?userId=${encodeURIComponent(item.person.id)}`}>{t("Message")}</Link>
                  <button disabled={busy} onClick={() => void changeConnection(item.id, "DELETE")} className={buttonClass}>{t("Remove")}</button>
                </div>
              </li>)}
            </ul>
          </div>
        </main>
      </MemberSurface>
    );
  }

  return (
    <MemberSurface>
      {session && <MemberHeader token={session.token} user={session.user} />}
      <main className="mx-auto grid max-w-[1200px] items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <aside className="rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:col-span-3">
          <h1 className="text-[17px] font-semibold">{t("Manage my network")}</h1>
          {network && <nav aria-label={t("Network sections")} className="mt-3 flex flex-wrap gap-2 text-sm text-[#525866] lg:flex-col">
            <Link href="/network?view=connections" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F8FAFC]"><Icon name="group" size={18} />{" " + t("Connections") + " "}<span className="ml-auto tabular-nums">{network.connections.length}</span></Link>
            <a href="#invitations" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F8FAFC]"><Icon name="assignment" size={18} />{" " + t("Invitations") + " "}<span className="ml-auto tabular-nums">{network.incoming.length}</span></a>
            <a href="#sent" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F8FAFC]"><Icon name="chat_bubble" size={18} />{" " + t("Sent") + " "}<span className="ml-auto tabular-nums">{network.sent.length}</span></a>
          </nav>}
        </aside>
        <div className="min-w-0 space-y-5 lg:col-span-9">
          <nav aria-label={t("Network view")} className="hidden gap-2 rounded-2xl border border-[#E2E6EC] bg-white p-2 shadow-sm lg:flex">
            <a href="#invitations" className="rounded-full bg-[#EBF3FC] px-4 py-1.5 font-semibold text-[#004182]">{t("Grow")}</a>
            <Link href="/feed?filter=network" className="rounded-full px-4 py-1.5 font-semibold hover:bg-[#F8FAFC]">{t("Catch up")}</Link>
          </nav>
          {(sessionError || error) && <p role="alert" className="text-red-700">{t(sessionError || error)}</p>}
          {!network && !sessionError && !error && <p role="status">{t("Loading network…")}</p>}
          {network && <>
            <section id="invitations" className="scroll-mt-24 rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm">
              <h2 className="font-semibold">{t("Invitations (")}{network.incoming.length})</h2>
              {!network.incoming.length && <p className="mt-3 text-sm text-[#525866]">{t("No pending invitations.")}</p>}
              <ul className="divide-y divide-slate-100">
                {network.incoming.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Person person={item.person} />
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => void changeConnection(`${item.id}/decline`, "PUT")} className="px-3 text-sm font-medium">{t("Ignore")}</button>
                    <button disabled={busy} onClick={() => void changeConnection(`${item.id}/accept`, "PUT")} className={buttonClass}>{t("Accept")}</button>
                  </div>
                </li>)}
              </ul>
            </section>

            <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm">
              <h2 className="font-semibold">{t("People you may know")}</h2>
              {!network.suggestions.length && <p className="mt-3 text-sm text-[#525866]">{t("No suggestions right now.")}</p>}
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {network.suggestions.map((person) => <li key={person.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white">
                  <div className="relative hidden h-16 bg-[#EBF3FC] sm:block">
                    <Image src="/dev3/company-cover.png" fill alt="" sizes="280px" className="object-cover" />
                  </div>
                  <div className="relative flex flex-1 flex-wrap items-center gap-3 p-3 sm:-mt-9 sm:flex-col sm:px-4 sm:pb-4 sm:text-center">
                    <Link href={`/profile/${person.id}`} className="rounded-full border-2 border-white" aria-label={`${person.firstName} ${person.lastName}`}><Avatar person={person} size={64} /></Link>
                    <div className="min-w-0 flex-1 sm:flex-none">
                      <Link href={`/profile/${person.id}`} className="break-words font-semibold hover:underline">{person.firstName} {person.lastName}</Link>
                      <p className="break-words text-[13px] text-[#525866]">{person.headline}</p>
                    </div>
                    <p className="w-full text-[13px] text-[#525866] sm:mt-auto">{person.mutualCount}{" " + t("mutual") + " "}{person.mutualCount === 1 ? t("connection") : t("connections")}</p>
                    <button disabled={busy} onClick={() => void changeConnection(person.id, "POST")} className={buttonClass + " w-full"}>{t("Connect")}</button>
                  </div>
                </li>)}
              </ul>
            </section>

            <section id="sent" className="scroll-mt-24 rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm">
              <h2 className="font-semibold">{t("Sent invitations (")}{network.sent.length})</h2>
              {!network.sent.length && <p className="mt-3 text-sm text-[#525866]">{t("No sent invitations.")}</p>}
              <ul className="divide-y divide-slate-100">
                {network.sent.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Person person={item.person} />
                  <button disabled={busy} onClick={() => void changeConnection(item.id, "DELETE")} className={buttonClass}>{t("Withdraw")}</button>
                </li>)}
              </ul>
            </section>

            <section id="connections" className="scroll-mt-24 rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm">
              <h2 className="font-semibold">{t("Connections (")}{network.connections.length})</h2>
              {!network.connections.length && <p className="mt-3 text-sm text-[#525866]">{t("No connections yet.")}</p>}
              <ul className="divide-y divide-slate-100">
                {network.connections.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Person person={item.person} />
                  <button disabled={busy} onClick={() => void changeConnection(item.id, "DELETE")} className={buttonClass}>{t("Remove")}</button>
                </li>)}
              </ul>
            </section>
          </>}
        </div>
      </main>
    </MemberSurface>
  );
}
