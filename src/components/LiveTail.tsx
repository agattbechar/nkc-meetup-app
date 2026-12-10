"use client";
import { useEffect, useRef, useState } from "react";
import { sb } from "./App";

type Line = { at: number; sym: string; text: string; cls: string };

const hhmm = (ms: number) => new Date(ms).toISOString().slice(11, 19);

// Live log of real Supabase Realtime events (postgres_changes + presence + broadcast).
export function LiveTail({ rows = 10, seed = [] as Line[] }: { rows?: number; seed?: Line[] }) {
  const [lines, setLines] = useState<Line[]>(seed);
  const names = useRef(new Map<string, string>());
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const push = (sym: string, text: string, cls = "") =>
      setLines((l) => [...l, { at: Date.now(), sym, text, cls }].slice(-60));
    const name = async (id: string) => {
      if (names.current.has(id)) return names.current.get(id)!;
      const { data } = await sb().from("profiles").select("name").eq("id", id).maybeSingle();
      const n = data?.name ?? "someone";
      names.current.set(id, n);
      return n;
    };
    // backfill: last events from the tables, oldest first
    (async () => {
      const since = new Date(Date.now() - 864e5).toISOString();
      const [{ data: ps }, { data: us }, { data: rs }] = await Promise.all([
        sb().from("posts").select("kind,body,created_at,profiles(name)").gte("created_at", since).order("created_at", { ascending: false }).limit(8),
        sb().from("profiles").select("name,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(6),
        sb().from("rooms").select("topic,code,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(4),
      ]);
      const hist: Line[] = [
        ...(ps ?? []).map((r) => ({ at: Date.parse(r.created_at), sym: ">", text: `[${r.kind}] ${(r.profiles as unknown as { name: string } | null)?.name ?? "someone"}: ${r.body.slice(0, 60)}`, cls: "opacity-60" })),
        ...(us ?? []).map((r) => ({ at: Date.parse(r.created_at!), sym: "+", text: `${r.name} joined`, cls: "opacity-60" })),
        ...(rs ?? []).map((r) => ({ at: Date.parse(r.created_at), sym: "◎", text: `opened: ${r.topic} /r/${r.code}`, cls: "opacity-60" })),
      ].sort((a, b) => a.at - b.at);
      setLines((l) => [...hist, ...l]);
    })();
    let online = -1;
    const key = Math.random().toString(36).slice(2);
    const ch = sb()
      .channel("tail", { config: { presence: { key }, broadcast: { self: true } } })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "profiles" }, (p) => {
        const r = p.new as { id: string; name: string };
        names.current.set(r.id, r.name);
        push("+", `${r.name} joined`, "text-accent");
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, async (p) => {
        const r = p.new as { author_id: string; kind: string; body: string };
        const n = await name(r.author_id);
        push(">", `[${r.kind}] ${n}: ${r.body.slice(0, 60)}${r.body.length > 60 ? "…" : ""}`);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rooms" }, (p) => {
        const r = p.new as { topic: string; code: string };
        push("◎", `circle opened: ${r.topic} /r/${r.code}`, "text-accent");
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_members" }, async (p) => {
        const r = p.new as { user_id: string };
        push("→", `${await name(r.user_id)} joined a circle`);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "follows" }, () => push("♢", "new follow"))
      .on("broadcast", { event: "match" }, () => push("↔", "it's a match", "text-accent font-bold"))
      .on("presence", { event: "sync" }, () => {
        const n = Object.keys(ch.presenceState()).length;
        if (n > 0 && n !== online) {
          online = n;
          push("○", `${n} watching the log`, "text-stone-500");
        }
      })
      .subscribe((st) => {
        if (st === "SUBSCRIBED") {
          push("$", "subscribed: realtime postgres_changes + presence", "text-stone-500");
          ch.track({ at: Date.now() });
        }
      });
    return () => {
      sb().removeChannel(ch);
    };
  }, []);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines]);

  return (
    <div className="border border-stone-300 bg-white font-mono text-[13px]" dir="ltr">
      <div className="flex items-center justify-between border-b border-stone-300 px-3 py-1.5 text-stone-500">
        <span>
          <span className="text-accent">$</span> tail -f realtime.log
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent animate-pulse" /> live
        </span>
      </div>
      <div ref={box} className="overflow-y-auto px-3 py-2 space-y-0.5" style={{ height: `${rows * 1.5}rem` }}>
        {lines.map((l, i) => (
          <div key={i} className={`flex gap-2 ${l.cls}`} style={{ animation: i === lines.length - 1 ? "pop .3s" : undefined }}>
            <span className="text-stone-400 shrink-0">{hhmm(l.at)}</span>
            <span className="shrink-0 w-3 text-center">{l.sym}</span>
            <span className="min-w-0 break-words" dir="auto">{l.text}</span>
          </div>
        ))}
        <span className="cursor" />
      </div>
    </div>
  );
}

// Broadcast a match to the live log (no user data, just the event).
export function announceMatch() {
  const ch = sb().channel("tail");
  ch.subscribe((st) => {
    if (st === "SUBSCRIBED") ch.send({ type: "broadcast", event: "match", payload: {} }).finally(() => sb().removeChannel(ch));
  });
}
