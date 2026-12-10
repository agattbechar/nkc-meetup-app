"use client";
import { useEffect, useState } from "react";
import { sb, useApp } from "./App";
import { t } from "@/lib/i18n";

export function LiveCount({ initial }: { initial: number }) {
  const { lang } = useApp();
  const [n, setN] = useState(initial);
  const [pulse, setPulse] = useState(false);
  const [online, setOnline] = useState(0);
  useEffect(() => {
    // Realtime Presence: everyone with the app open right now
    const key = Math.random().toString(36).slice(2);
    const ch = sb().channel("online", { config: { presence: { key } } });
    ch.on("presence", { event: "sync" }, () => setOnline(Object.keys(ch.presenceState()).length)).subscribe((st) => {
      if (st === "SUBSCRIBED") ch.track({ at: Date.now() });
    });
    return () => {
      sb().removeChannel(ch);
    };
  }, []);
  useEffect(() => {
    const ch = sb()
      .channel("count")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "profiles" }, () => {
        setN((x) => x + 1);
        setPulse(true);
        setTimeout(() => setPulse(false), 1200);
      })
      .subscribe();
    return () => {
      sb().removeChannel(ch);
    };
  }, []);
  const share = `https://wa.me/?text=${encodeURIComponent(t(lang, "invite_msg") + " https://nkc-meetup.fun")}`;
  return (
    <div className="flex items-center gap-2 flex-wrap">
    <div className={`inline-flex items-center gap-2 border border-accent bg-accent-soft text-accent px-3 py-1 text-sm font-semibold transition ${pulse ? "scale-110" : ""}`}>
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
      </span>
      <span dir="ltr">{n}</span> {t(lang, n === 1 ? "here_one" : "here")}{online > 0 && <span className="font-normal text-stone-500"> · <span dir="ltr">{online}</span> {t(lang, "online")}</span>}
    </div>
    <a href={share} target="_blank" rel="noopener" className="border border-stone-300 bg-white px-3 py-1 text-sm font-semibold text-stone-700">{t(lang, "invite")}</a>
    </div>
  );
}
