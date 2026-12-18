"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText, useSession } from "@/lib/session";
import MemberHeader from "@/components/MemberHeader";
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

export default function NetworkPage() {
  const { session, error: sessionError } = useSession();
  const [network, setNetwork] = useState<Network | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#191c21]">
      {session && <MemberHeader token={session.token} userId={session.user.id} />}
      <main className="mx-auto grid max-w-[1200px] gap-5 px-4 py-6 md:grid-cols-[260px_1fr]">
        <aside className="self-start rounded-2xl border border-slate-200 bg-white p-4">
          <h1 className="font-semibold">Manage my network</h1>
          {network && <nav aria-label="Network sections" className="mt-3 flex flex-wrap gap-3 text-sm text-[#525866] md:flex-col">
            <a href="#connections">Connections ({network.connections.length})</a>
            <a href="#invitations">Invitations ({network.incoming.length})</a>
            <a href="#sent">Sent ({network.sent.length})</a>
          </nav>}
        </aside>
        <div className="min-w-0 space-y-4">
          {(sessionError || error) && <p role="alert" className="text-red-700">{sessionError || error}</p>}
          {!network && !sessionError && !error && <p role="status">Loading network…</p>}
          {network && <>
            <section id="invitations" className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-semibold">Invitations ({network.incoming.length})</h2>
              {!network.incoming.length && <p className="mt-3 text-sm text-[#525866]">No pending invitations.</p>}
              <ul className="divide-y divide-slate-100">
                {network.incoming.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Person person={item.person} />
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => void changeConnection(`${item.id}/decline`, "PUT")} className="px-3 text-sm font-medium">Ignore</button>
                    <button disabled={busy} onClick={() => void changeConnection(`${item.id}/accept`, "PUT")} className={buttonClass}>Accept</button>
                  </div>
                </li>)}
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-semibold">People you may know</h2>
              {!network.suggestions.length && <p className="mt-3 text-sm text-[#525866]">No suggestions right now.</p>}
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {network.suggestions.map((person) => <li key={person.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3">
                  <Person person={person} />
                  <p className="mt-auto text-sm text-[#525866]">{person.mutualCount} mutual {person.mutualCount === 1 ? "connection" : "connections"}</p>
                  <button disabled={busy} onClick={() => void changeConnection(person.id, "POST")} className={buttonClass}>Connect</button>
                </li>)}
              </ul>
            </section>

            <section id="sent" className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-semibold">Sent invitations ({network.sent.length})</h2>
              {!network.sent.length && <p className="mt-3 text-sm text-[#525866]">No sent invitations.</p>}
              <ul className="divide-y divide-slate-100">
                {network.sent.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Person person={item.person} />
                  <button disabled={busy} onClick={() => void changeConnection(item.id, "DELETE")} className={buttonClass}>Withdraw</button>
                </li>)}
              </ul>
            </section>

            <section id="connections" className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-semibold">Connections ({network.connections.length})</h2>
              {!network.connections.length && <p className="mt-3 text-sm text-[#525866]">No connections yet.</p>}
              <ul className="divide-y divide-slate-100">
                {network.connections.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Person person={item.person} />
                  <button disabled={busy} onClick={() => void changeConnection(item.id, "DELETE")} className={buttonClass}>Remove</button>
                </li>)}
              </ul>
            </section>
          </>}
        </div>
      </main>
    </div>
  );
}
