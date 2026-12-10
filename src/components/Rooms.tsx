"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sb, useApp } from "./App";
import { SPOTS, TIMES_AR, TIMES_FR, TIMES_EN, t, spotLabel } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import { Plus, Share2 } from "lucide-react";
import { RoomChat } from "./RoomChat";

export function HostRoom() {
  const { lang, ensureMe } = useApp();
  const router = useRouter();
  const times = lang === "ar" ? TIMES_AR : lang === "fr" ? TIMES_FR : TIMES_EN;
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [spot, setSpot] = useState(SPOTS[SPOTS.length - 1]);
  const [time, setTime] = useState(times[0]);
  const [size, setSize] = useState(6);
  const [women, setWomen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const isEvent = size === 500;

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="btn w-full">
        <Plus size={18} /> {t(lang, "host")}
      </button>
    );

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const me = await ensureMe();
    if (!me) return;
    setBusy(true);
    const { data, error } = await sb()
      .from("rooms")
      .insert({ topic: topic.trim(), spot, time_label: time, max_size: size, women_only: women, host_id: me.id, kind: isEvent ? "event" : "circle" })
      .select("id,code")
      .single();
    if (error || !data) {
      setErr(error?.message.includes("slow_down") ? t(lang, "slow_down") : error?.message ?? "error");
      return setBusy(false);
    }
    await sb().from("room_members").insert({ room_id: data.id, user_id: me.id });
    router.push(`/r/${data.code}`);
  }

  return (
    <form onSubmit={create} className="card p-4 space-y-3">
      <input required maxLength={80} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t(lang, "topic")} className="input" autoFocus />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm text-stone-600">
          {t(lang, "spot")}
          <select value={spot} onChange={(e) => setSpot(e.target.value)} className="input mt-1">
            {SPOTS.map((s) => <option key={s} value={s}>{spotLabel(lang, s)}</option>)}
          </select>
        </label>
        <label className="text-sm text-stone-600">
          {t(lang, "time")}
          <select value={time} onChange={(e) => setTime(e.target.value)} className="input mt-1">
            {times.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-2">
        {[3, 4, 6, 8].map((n) => (
          <button type="button" key={n} onClick={() => setSize(n)} className={`chip ${size === n ? "chip-on" : ""}`} dir="ltr">≤ {n}</button>
        ))}
        <button type="button" onClick={() => setSize(500)} className={`chip ${isEvent ? "chip-on" : ""}`}>{t(lang, "events")}</button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={women} onChange={(e) => setWomen(e.target.checked)} className="h-4 w-4 accent-[#1F5D4C]" />
        {t(lang, "women_only")}
      </label>
      {err && <p className="text-sm text-[#B4442F]">{err}</p>}
      <div className="flex gap-2">
        <button disabled={busy || !topic.trim()} className="btn flex-1">{t(lang, "create")}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">{t(lang, "cancel")}</button>
      </div>
    </form>
  );
}

export function CodeJump() {
  const { lang } = useApp();
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) router.push(`/r/${code.trim().toUpperCase()}`);
      }}
      className="flex gap-2"
    >
      <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={5} placeholder={t(lang, "open_code")} className="input uppercase tracking-widest" dir="ltr" />
      <button className="btn-ghost border border-stone-300 bg-white" disabled={!code.trim()}>{t(lang, "join")}</button>
    </form>
  );
}

type Member = { user_id: string; profiles: { name: string; brief: string; avatar_url?: string | null } | null };

export function RoomLive({ roomId, code, max, initial, hostId }: { roomId: number; code: string; max: number; initial: Member[]; hostId: string }) {
  const router = useRouter();
  const { lang, me, ensureMe } = useApp();
  const [members, setMembers] = useState(initial);
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const url = `https://nkc-meetup.fun/r/${code}`;

  useEffect(() => {
    import("qrcode").then((Q) => Q.toDataURL(url, { margin: 1, width: 320, color: { dark: "#1C1B19", light: "#FFFFFF" } }).then(setQr));
  }, [url]);

  useEffect(() => {
    const ch = sb()
      .channel(`room-${roomId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_members", filter: `room_id=eq.${roomId}` }, async ({ new: m }) => {
        const uid = (m as { user_id: string }).user_id;
        const { data } = await sb().from("profiles").select("name,brief,avatar_url").eq("id", uid).single();
        setMembers((xs) => (xs.some((x) => x.user_id === uid) ? xs : [...xs, { user_id: uid, profiles: data }]));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "room_members" }, ({ old }) => {
        const o = old as { room_id?: number; user_id?: string };
        if (o.user_id) setMembers((xs) => xs.filter((x) => x.user_id !== o.user_id || o.room_id !== roomId));
      })
      .subscribe();
    return () => {
      sb().removeChannel(ch);
    };
  }, [roomId]);

  const [followed, setFollowed] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!me) return;
    sb().from("follows").select("followee_id").eq("follower_id", me.id).then(({ data }) => setFollowed(new Set((data ?? []).map((f) => f.followee_id))));
  }, [me]);
  const known = members.filter((m) => followed.has(m.user_id)).length;
  const inRoom = !!me && members.some((m) => m.user_id === me.id);
  const full = members.length >= max;

  async function join() {
    const u = await ensureMe();
    if (!u) return;
    setBusy(true);
    const { error } = await sb().from("room_members").insert({ room_id: roomId, user_id: u.id });
    if (error && !error.message.includes("duplicate")) {
      setBusy(false);
      return;
    }
    setMembers((xs) => (xs.some((x) => x.user_id === u.id) ? xs : [...xs, { user_id: u.id, profiles: { name: u.name, brief: u.brief, avatar_url: u.avatar_url } }]));
    setBusy(false);
  }
  async function leave() {
    if (!me) return;
    await sb().from("room_members").delete().eq("room_id", roomId).eq("user_id", me.id);
    setMembers((xs) => xs.filter((x) => x.user_id !== me.id));
  }
  async function share() {
    if (navigator.share) navigator.share({ url, title: "nkc meetup" }).catch(() => {});
    else navigator.clipboard?.writeText(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-4xl font-bold text-accent" dir="ltr">{members.length}<span className="text-stone-400 text-2xl">/{max}</span></div>
          <div className="text-sm text-stone-500">{t(lang, "members")}{known > 0 && <span className="text-accent font-semibold"> · <span dir="ltr">{known}</span> {t(lang, "you_know")}</span>}</div>
        </div>
        {inRoom ? (
          <button onClick={leave} className="btn-ghost border border-stone-300 bg-white">{t(lang, "leave")}</button>
        ) : (
          <button onClick={join} disabled={busy || full} className="btn px-6">{full ? t(lang, "full") : t(lang, "join")}</button>
        )}
      </div>
      {inRoom && <p className="text-accent font-semibold">{t(lang, "joined")}</p>}
      {inRoom && (
      <div className="card p-5 flex flex-col items-center gap-3">
          <div className="text-sm font-semibold text-stone-600">{t(lang, "scan")}</div>
          {qr ? <img src={qr} alt={url} width={220} height={220} /> : <div className="h-[220px] w-[220px] bg-stone-100 rounded" />}
          <div className="text-sm text-stone-500">{t(lang, "code")}: <span className="font-mono text-2xl font-bold tracking-[.3em] text-ink" dir="ltr">{code}</span></div>
          <button onClick={share} className="btn-ghost inline-flex items-center gap-1.5 text-accent"><Share2 size={16} /> nkc-meetup.fun/r/{code}</button>
        </div>
      )}

      {inRoom && <RoomChat roomId={roomId} />}

      <ul className="space-y-2">
        {members.map((m) => (
          <li key={m.user_id} className="card p-3 flex items-center gap-3 animate-[pop_1.2s_ease-out]">
            <Avatar id={m.user_id} name={m.profiles?.name ?? ""} url={m.profiles?.avatar_url} />
            <div className="min-w-0">
              <a href={`/u/${m.user_id}`} className="font-semibold">{m.profiles?.name}</a><span>{me?.id === m.user_id && <span className="text-stone-400 font-normal"> · {t(lang, "you")}</span>}</span>{followed.has(m.user_id) && <span className="ms-2 text-xs text-accent">✓</span>}
              {m.profiles?.brief && <div className="text-sm text-stone-500 truncate" dir="auto">{m.profiles.brief}</div>}
            </div>
          </li>
        ))}
      </ul>
      {me?.id === hostId && (
        <button
          onClick={async () => {
            if (!confirmDel) return setConfirmDel(true);
            await sb().from("rooms").delete().eq("id", roomId);
            router.push("/rooms");
          }}
          className="btn-ghost w-full text-stone-500"
        >
          {confirmDel ? t(lang, "confirm_close") : t(lang, "close_circle")}
        </button>
      )}
    </div>
  );
}
