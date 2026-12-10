"use client";
import { announceMatch } from "./LiveTail";
import { Opener } from "./Opener";
import { useEffect, useMemo, useRef, useState } from "react";
import { sb, useApp } from "./App";
import { t, tagLabel, TAGS, type Lang } from "@/lib/i18n";
import type { Profile } from "@/lib/types";
import { Avatar } from "./Avatar";
import { X, Check } from "lucide-react";

type Match = Profile & { whatsapp: string | null };

export function Swipe({ initial }: { initial: Profile[] }) {
  const { lang, me, ensureMe } = useApp();
  const [all, setAll] = useState(initial);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [matches, setMatches] = useState<Match[]>([]);
  const [popup, setPopup] = useState<Match | null>(null);
  const [openerText, setOpenerText] = useState("");
  const [dx, setDx] = useState(0);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    sb().auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null));
  }, []);
  const start = useRef<number | null>(null);

  useEffect(() => {
    const ch = sb()
      .channel("swipe-profiles")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "profiles" }, ({ new: p }) =>
        setAll((xs) => (xs.some((x) => x.id === (p as Profile).id) ? xs : [...xs, p as Profile]))
      )
      .subscribe();
    return () => {
      sb().removeChannel(ch);
    };
  }, []);

  useEffect(() => {
    if (!me) return;
    (async () => {
      const [{ data: sw }, { data: m }] = await Promise.all([
        sb().from("swipes").select("target_id").eq("swiper_id", me.id),
        sb().rpc("my_matches"),
      ]);
      setSeen(new Set((sw ?? []).map((s) => s.target_id)));
      setMatches((m ?? []) as Match[]);
    })();
  }, [me]);

  const deck = useMemo(() => all.filter((p) => p.id !== me?.id && p.id !== uid && !seen.has(p.id)), [all, me, uid, seen]);
  const top = deck[0];

  async function decide(liked: boolean) {
    if (!top) return;
    const u = await ensureMe();
    if (!u) return;
    const target = top;
    setSeen((s) => new Set(s).add(target.id));
    setDx(0);
    if (target.id === u.id) return;
    await sb().from("swipes").upsert({ swiper_id: u.id, target_id: target.id, liked });
    if (liked) {
      const { data } = await sb().rpc("my_matches");
      const ms = (data ?? []) as Match[];
      setMatches(ms);
      const hit = ms.find((m) => m.id === target.id);
      if (hit) {
        setOpenerText("");
        setPopup(hit);
        announceMatch();
      }
      else {
        setSentTo(target.name);
        setTimeout(() => setSentTo(null), 3500);
      }
    }
  }

  const onDown = (e: React.PointerEvent) => {
    start.current = e.clientX;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (start.current !== null) setDx(e.clientX - start.current);
  };
  const onUp = () => {
    const d = dx;
    start.current = null;
    // in RTL, "right" still means like visually toward the like button side
    if (Math.abs(d) > 90) decide(lang === "ar" ? d < 0 : d > 0);
    else setDx(0);
  };

  return (
    <div className="pt-5 space-y-5">
      <div className={`relative select-none ${top ? "h-[420px]" : ""}`}>
        {deck.slice(0, 3).reverse().map((p, i, arr) => {
          const isTop = i === arr.length - 1;
          return (
            <div
              key={p.id}
              onPointerDown={isTop ? onDown : undefined}
              onPointerMove={isTop ? onMove : undefined}
              onPointerUp={isTop ? onUp : undefined}
              onPointerCancel={isTop ? onUp : undefined}
              style={
                isTop
                  ? { transform: `translateX(${dx}px) rotate(${dx / 18}deg)`, transition: start.current === null ? "transform .25s" : "none" }
                  : { transform: `scale(${0.95 - (arr.length - 1 - i) * 0.03}) translateY(${(arr.length - 1 - i) * 14}px)` }
              }
              className="absolute inset-0 card p-6 flex flex-col touch-none cursor-grab"
            >
              <Avatar id={p.id} name={p.name} size={96} url={p.avatar_url} github={p.github} />
              <h2 className="mt-5 text-3xl font-bold">{p.name}</h2>
              {isTop && <a href={`/u/${p.id}`} onPointerDown={(e) => e.stopPropagation()} className="text-sm text-accent font-semibold">{t(lang, "view_profile")}</a>}
              {p.brief ? <p className="mt-3 text-lg text-stone-700 grow" dir="auto">{p.brief}</p> : <p className="mt-3 text-sm text-stone-500 grow">{t(lang, "no_brief")}</p>}
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((tg) => (
                  <span key={tg} className="chip">{tagLabel(lang, tg)}</span>
                ))}
              </div>
              {isTop && Math.abs(dx) > 30 && (
                <div className={`absolute top-6 end-6 -rotate-6 border-2 px-3 py-1 text-xl font-bold bg-white ${(lang === "ar" ? dx < 0 : dx > 0) ? "border-accent text-accent" : "border-stone-400 text-stone-500"}`}>
                  {(lang === "ar" ? dx < 0 : dx > 0) ? t(lang, "like") : t(lang, "pass")}
                </div>
              )}
            </div>
          );
        })}
        {!top && (
          <div className="card p-6 text-center space-y-3">
            <p className="text-stone-500">{t(lang, "no_more")}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(t(lang, "invite_msg") + " https://nkc-meetup.fun")}`} target="_blank" rel="noopener" className="btn">{t(lang, "invite")}</a>
          </div>
        )}
      </div>

      {sentTo && <p className="text-center text-sm text-stone-600"><b className="text-ink">{sentTo}</b> · {t(lang, "no_match_yet")}</p>}
      {top && (
        <div className="flex justify-center gap-6">
          <button onClick={() => decide(false)} className="h-14 w-24 bg-white border border-stone-300 text-stone-600" aria-label={t(lang, "pass")}><X className="mx-auto" /></button>
          <button onClick={() => decide(true)} className="h-14 w-24 bg-accent text-paper" aria-label={t(lang, "like")}><Check className="mx-auto" /></button>
        </div>
      )}

      {matches.length > 0 && (
        <section>
          <h3 className="font-bold mb-2">{t(lang, "matches")}</h3>
          <ul className="space-y-2">
            {matches.map((m) => (
              <li key={m.id} className="card p-3 flex items-center gap-3">
                <Avatar id={m.id} name={m.name} size={40} url={m.avatar_url} />
                <div className="grow min-w-0">
                  <div className="font-semibold">{m.name}</div>
                  <div className="text-sm text-stone-500 truncate" dir="auto">{m.brief}</div>
                </div>
                <Wa lang={lang} m={m} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h3 className="font-bold prompt">{t(lang, "everyone")} <span className="text-stone-400 font-normal" dir="ltr">({all.length})</span></h3>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={() => setTag(null)} className={`chip shrink-0 ${tag === null ? "chip-on" : ""}`}>*</button>
          {TAGS.filter((tg) => all.some((p) => p.tags.includes(tg))).map((tg) => (
            <button key={tg} onClick={() => setTag(tg === tag ? null : tg)} className={`chip shrink-0 ${tag === tg ? "chip-on" : ""}`}>{tagLabel(lang, tg)}</button>
          ))}
        </div>
        <ul className="space-y-2">
          {all.filter((p) => !tag || p.tags.includes(tag)).map((p) => (
            <li key={p.id}>
              <a href={`/u/${p.id}`} className="card p-3 flex items-center gap-3">
                <Avatar id={p.id} name={p.name} size={36} url={p.avatar_url} github={p.github} />
                <div className="min-w-0">
                  <div className="font-semibold">{p.name}</div>
                  {p.brief && <div className="text-sm text-stone-500 truncate" dir="auto">{p.brief}</div>}
                </div>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {popup && (
        <div className="fixed inset-0 z-50 bg-paper text-ink flex flex-col items-center justify-center p-8 text-center" onClick={() => setPopup(null)}>
          <Avatar id={popup.id} name={popup.name} size={88} url={popup.avatar_url} />
          <div className="mt-5 text-4xl font-bold text-accent">{t(lang, "match")}</div>
          <div className="mt-2 text-xl">{popup.name}</div>
          <div className="mt-6 flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <Opener targetId={popup.id} onText={setOpenerText} />
            <Wa lang={lang} m={popup} big text={openerText} />
          </div>
        </div>
      )}
    </div>
  );
}

function Wa({ lang, m, big, text }: { lang: Lang; m: Match; big?: boolean; text?: string }) {
  if (!m.whatsapp) return <span className="text-xs opacity-70">{t(lang, "no_wa")}</span>;
  let num = m.whatsapp.replace(/[^0-9]/g, "");
  if (num.length === 8) num = "222" + num; // Mauritanian local number
  const msg = encodeURIComponent(text || (lang === "ar" ? "السلام عليكم! تطابقنا على nkc-meetup.fun" : lang === "fr" ? "Salam ! On a matché sur nkc-meetup.fun" : "Salam! We matched on nkc-meetup.fun"));
  return (
    <a href={`https://wa.me/${num}?text=${msg}`} target="_blank" rel="noopener" className={`bg-[#25D366] text-[#fff] font-bold ${big ? "px-6 py-3 text-lg" : "px-3 py-1.5 text-sm"}`}>
      {t(lang, "chat_wa")}
    </a>
  );
}
