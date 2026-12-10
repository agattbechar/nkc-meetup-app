"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { t, TAGS, tagLabel, type Lang } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

type Ctx = {
  lang: Lang;
  me: Profile | null;
  ensureMe: () => Promise<Profile | null>;
  setMe: (p: Profile) => void;
  matchCount: number;
};
const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

let _sb: ReturnType<typeof createClient> | null = null;
export const sb = () => (_sb ??= createClient());

export function AppProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const [me, setMe] = useState<Profile | null>(null);
  const [open, setOpen] = useState(false);
  const [matchCount, setMatchCount] = useState(0);

  useEffect(() => {
    if (!me) return;
    let alive = true;
    const poll = async () => {
      const { data } = await sb().rpc("my_matches");
      if (alive && data) setMatchCount(data.length);
    };
    poll();
    const id = setInterval(poll, 20000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [me]);
  const waiter = useRef<((p: Profile | null) => void) | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await sb().auth.getSession();
      const user = data.session?.user;
      if (!user) return;
      const { data: p } = await sb().from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (p) return setMe(p);
      if (user.is_anonymous) return;
      // fresh GitHub / email account: create the profile from what the provider gave us
      const md = (user.user_metadata ?? {}) as Record<string, string>;
      const name = (md.full_name || md.name || md.user_name || user.email?.split("@")[0] || "Builder").slice(0, 40);
      const { data: created } = await sb().from("profiles").upsert({ id: user.id, name, github: md.user_name && /^[A-Za-z0-9-]{1,39}$/.test(md.user_name) ? md.user_name : null }).select().single();
      if (created) setMe(created);
    })();
  }, []);

  const ensureMe = useCallback(() => {
    if (me) return Promise.resolve(me);
    setOpen(true);
    return new Promise<Profile | null>((res) => (waiter.current = res));
  }, [me]);

  const done = (p: Profile | null) => {
    if (p) setMe(p);
    setOpen(false);
    waiter.current?.(p);
    waiter.current = null;
  };

  return (
    <AppCtx.Provider value={{ lang, me, ensureMe, setMe, matchCount }}>
      {children}
      {open && <Onboard lang={lang} onDone={done} />}
    </AppCtx.Provider>
  );
}

function Onboard({ lang, onDone }: { lang: Lang; onDone: (p: Profile | null) => void }) {
  const [name, setName] = useState("");
  const [brief, setBrief] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [wa, setWa] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [more, setMore] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setErr("");
    try {
      let { data } = await sb().auth.getSession();
      if (data.session) {
        const u = await sb().auth.getUser();
        if (u.error || !u.data.user) {
          await sb().auth.signOut({ scope: "local" });
          data = { session: null };
        }
      }
      if (!data.session) {
        const r = await sb().auth.signInAnonymously();
        if (r.error) throw r.error;
        data = { session: r.data.session! };
      }
      const id = data.session!.user.id;
      const { data: p, error } = await sb()
        .from("profiles")
        .upsert({ id, name: name.trim(), brief: brief.trim(), tags })
        .select()
        .single();
      if (error) throw error;
      const num = wa.replace(/[^0-9+]/g, "");
      if (num.length >= 6) await sb().from("contacts").upsert({ user_id: id, whatsapp: num });
      onDone(p);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={() => onDone(null)}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md sm:border sm:border-stone-300 bg-white p-5 space-y-3 max-h-[92dvh] overflow-y-auto"
      >
        <h2 className="text-xl font-bold">{t(lang, "join_title")}</h2>
        <p className="text-sm text-stone-500">{t(lang, "join_sub")}</p>
        <input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={t(lang, "name")} className="input" autoFocus />
        {more ? (
          <>
        <input maxLength={140} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder={t(lang, "brief_ph")} className="input" />
        <div>
          <div className="text-sm font-medium mb-1.5">{t(lang, "tags")}</div>
          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((tg) => (
              <button
                type="button"
                key={tagLabel(lang, tg)}
                onClick={() => setTags((x) => (x.includes(tg) ? x.filter((y) => y !== tg) : x.length < 4 ? [...x, tg] : x))}
                className={`chip ${tags.includes(tg) ? "chip-on" : ""}`}
              >
                {tagLabel(lang, tg)}
              </button>
            ))}
          </div>
        </div>
        <input inputMode="tel" dir="ltr" value={wa} onChange={(e) => setWa(e.target.value)} placeholder={t(lang, "whatsapp")} className="input" />
          </>
        ) : (
          <button type="button" onClick={() => setMore(true)} className="text-sm text-accent font-semibold">+ {t(lang, "add_more")}</button>
        )}
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2">
          <button disabled={busy} className="btn flex-1">{busy ? "…" : t(lang, "go")}</button>
          <button type="button" onClick={() => onDone(null)} className="btn-ghost">{t(lang, "cancel")}</button>
        </div>
        <a href="/me" className="block text-center text-sm text-stone-500 underline underline-offset-4">{t(lang, "have_account")}</a>
      </form>
    </div>
  );
}
