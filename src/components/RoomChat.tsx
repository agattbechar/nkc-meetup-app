"use client";
import { useEffect, useRef, useState } from "react";
import { sb, useApp } from "./App";
import { t } from "@/lib/i18n";

type Msg = { id: number; author_id: string; body: string; created_at: string; profiles?: { name: string } | null };

// visible only to circle members (enforced by RLS)
export function RoomChat({ roomId }: { roomId: number }) {
  const { lang, me } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [body, setBody] = useState("");
  const names = useRef(new Map<string, string>());
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await sb()
        .from("room_messages")
        .select("id,author_id,body,created_at,profiles(name)")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true })
        .limit(100);
      (data as unknown as Msg[] | null)?.forEach((m) => m.profiles && names.current.set(m.author_id, m.profiles.name));
      setMsgs((data as unknown as Msg[]) ?? []);
    })();
    const ch = sb()
      .channel(`chat-${roomId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_messages", filter: `room_id=eq.${roomId}` }, async ({ new: m }) => {
        const msg = m as Msg;
        if (!names.current.has(msg.author_id)) {
          const { data } = await sb().from("profiles").select("name").eq("id", msg.author_id).single();
          if (data) names.current.set(msg.author_id, data.name);
        }
        setMsgs((xs) => (xs.some((x) => x.id === msg.id) ? xs : [...xs, msg]));
      })
      .subscribe();
    return () => {
      sb().removeChannel(ch);
    };
  }, [roomId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [msgs.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || !me) return;
    setBody("");
    names.current.set(me.id, me.name);
    const { data } = await sb().from("room_messages").insert({ room_id: roomId, author_id: me.id, body: text }).select("id,author_id,body,created_at").single();
    if (data) setMsgs((xs) => (xs.some((x) => x.id === data.id) ? xs : [...xs, data]));
  }

  return (
    <div className="card">
      <div className="px-3 py-2 border-b border-stone-200 text-sm font-bold prompt">{t(lang, "chat")}</div>
      <div className="max-h-64 overflow-y-auto p-3 space-y-1.5 text-sm">
        {msgs.length === 0 && <p className="text-stone-400">{t(lang, "chat_empty")}</p>}
        {msgs.map((m) => (
          <p key={m.id} className="break-words" dir="auto">
            <span className={m.author_id === me?.id ? "text-accent font-bold" : "font-bold"}>{names.current.get(m.author_id) ?? "…"}:</span> {m.body}
          </p>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex border-t border-stone-200">
        <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={300} placeholder={t(lang, "chat_ph")} className="input border-0" />
        <button className="btn-ghost text-accent font-bold" disabled={!body.trim()}>↵</button>
      </form>
    </div>
  );
}
