"use client";
import { useEffect, useState } from "react";
import { sb, useApp } from "./App";
import { t, TAGS, tagLabel } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import type { User } from "@supabase/supabase-js";
import { AccountBox } from "./Account";

export function MePage() {
  const { lang, me, ensureMe, setMe } = useApp();
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [brief, setBrief] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [gh, setGh] = useState("");
  const [bad, alertBad] = useState("");
  const [pubWa, setPubWa] = useState(false);
  const [pemail, setPemail] = useState("");
  const [wa, setWa] = useState("");
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    if (!me) return;
    setUploading(true);
    try {
      // shrink to a 256px square webp so it loads fast on 4G
      const img = await createImageBitmap(file);
      const side = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      c.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/webp", 0.82));
      const path = `${me.id}/${Date.now()}.webp`;
      const { error } = await sb().storage.from("avatars").upload(path, blob, { contentType: "image/webp", upsert: true });
      if (error) throw error;
      const url = sb().storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const { data } = await sb().from("profiles").update({ avatar_url: url }).eq("id", me.id).select().single();
      if (data) setMe(data);
    } catch (e) {
      console.error(e);
    }
    setUploading(false);
  }

  useEffect(() => {
    sb().auth.getUser().then(({ data }) => setUser(data.user));
  }, [me]);

  useEffect(() => {
    if (!me) return;
    setName(me.name);
    setBrief(me.brief);
    setTags(me.tags);
    setGh(me.github ?? "");
    setPubWa(!!me.public_whatsapp);
    setPemail(me.public_email ?? "");
    sb().from("contacts").select("whatsapp").eq("user_id", me.id).maybeSingle().then(({ data }) => setWa(data?.whatsapp ?? ""));
  }, [me]);

  if (!me)
    return (
      <div className="pt-8 space-y-6">
        <div className="card p-4 space-y-3">
          <div className="font-semibold">{t(lang, "signin_title")}</div>
          <AccountBox mode="signin" />
        </div>
        <div className="text-center space-y-2">
          <p className="text-stone-600 text-sm">{t(lang, "join_sub")}</p>
          <button onClick={() => ensureMe()} className="btn-ghost border border-stone-300 bg-white">{t(lang, "as_guest")}</button>
        </div>
      </div>
    );

  async function save(e: React.FormEvent) {
    alertBad("");
    e.preventDefault();
    const num = wa.replace(/[^0-9+]/g, "");
    const { data, error } = await sb().from("profiles").update({ public_whatsapp: pubWa && num.length >= 6 ? num : null, name: name.trim(), brief: brief.trim(), tags, github: gh.trim().replace(/^@|^https?:\/\/github\.com\//, "").replace(/\/$/, "") || null, public_email: pemail.trim() || null }).eq("id", me!.id).select().single();
    if (num.length >= 6) await sb().from("contacts").upsert({ user_id: me!.id, whatsapp: num });
    else await sb().from("contacts").delete().eq("user_id", me!.id);
    if (error) return alertBad(error.message.includes("check") ? "GitHub / email?" : error.message);
    if (data) setMe(data);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <div className="pt-6 space-y-5">
      <div className="flex items-center gap-4">
        <label className="relative cursor-pointer">
          <Avatar id={me.id} name={me.name} size={64} url={me.avatar_url} github={me.github} />
          <span className="absolute -bottom-1 -end-1 bg-ink text-paper text-[10px] px-1">{uploading ? "…" : "📷"}</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        <div>
          <h1 className="text-2xl font-bold">{me.name}</h1>
          <a href={`/u/${me.id}`} className="text-sm text-accent font-semibold">{t(lang, "view_profile")}</a>
          <div className="text-sm text-stone-500">{user?.is_anonymous ? t(lang, "guest") : user?.email ?? t(lang, "member")}</div>
        </div>
      </div>

      {user?.is_anonymous && (
        <div className="card p-4 space-y-2">
          <div className="font-semibold">{t(lang, "keep_title")}</div>
          <p className="text-sm text-stone-600">{t(lang, "keep_sub")}</p>
          <AccountBox mode="upgrade" />
        </div>
      )}

      <form onSubmit={save} className="card p-4 space-y-3">
        <label className="block text-sm text-stone-600">{t(lang, "name")}
          <input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className="input mt-1" />
        </label>
        <label className="block text-sm text-stone-600">{t(lang, "brief")}
          <textarea maxLength={140} rows={2} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder={t(lang, "brief_ph")} className="input mt-1 resize-none" />
        </label>
        <div>
          <div className="text-sm text-stone-600 mb-1.5">{t(lang, "tags")}</div>
          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((tg) => (
              <button type="button" key={tg} onClick={() => setTags((x) => (x.includes(tg) ? x.filter((y) => y !== tg) : x.length < 4 ? [...x, tg] : x))} className={`chip ${tags.includes(tg) ? "chip-on" : ""}`}>{tagLabel(lang, tg)}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm text-stone-600">GitHub
            <input dir="ltr" value={gh} onChange={(e) => setGh(e.target.value)} placeholder="username" className="input mt-1" />
          </label>
          <label className="block text-sm text-stone-600">{t(lang, "public_email")}
            <input type="email" dir="ltr" value={pemail} onChange={(e) => setPemail(e.target.value)} placeholder="you@…" className="input mt-1" />
          </label>
        </div>
        <label className="block text-sm text-stone-600">{t(lang, "whatsapp")}
          <input inputMode="tel" dir="ltr" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="+222 …" className="input mt-1" />
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-600">
          <input type="checkbox" checked={pubWa} onChange={(e) => setPubWa(e.target.checked)} className="h-4 w-4 accent-[#1F5D4C]" />
          {t(lang, "wa_public")}
        </label>
        {bad && <p className="text-sm text-[#B4442F]">{bad}</p>}
        <button className="btn w-full">{saved ? "✓" : t(lang, "save")}</button>
      </form>
      {!user?.is_anonymous && (
        <button onClick={async () => { await sb().auth.signOut(); location.href = "/"; }} className="btn-ghost w-full text-stone-500">{t(lang, "signout")}</button>
      )}
    </div>
  );
}
