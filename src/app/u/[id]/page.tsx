import { ProfileOpener } from "@/components/Opener";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { ago, t, tagLabel, type Key } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/Follow";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const supabase = await createClient();
  const [{ data: p }, { data: posts }, { count: followers }, { count: following }] = await Promise.all([
    supabase.from("profiles").select("id,name,brief,tags,avatar_url,github,public_email,public_whatsapp").eq("id", id).maybeSingle(),
    supabase.from("posts").select("id,body,kind,created_at").eq("author_id", id).order("created_at", { ascending: false }).limit(20),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("followee_id", id),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", id),
  ]);
  if (!p) notFound();
  return (
    <div className="pt-6 space-y-5">
      <div className="flex items-start gap-4">
        <Avatar id={p.id} name={p.name} size={112} url={p.avatar_url} github={p.github} />
        <div className="grow min-w-0">
          <h1 className="text-2xl font-bold">{p.name}</h1>
          <div className="mt-1 flex gap-4 text-sm text-stone-600">
            <span><b className="text-ink">{followers ?? 0}</b> {t(lang, "followers")}</span>
            <span><b className="text-ink">{following ?? 0}</b> {t(lang, "following")}</span>
          </div>
        </div>
      </div>
      {p.brief && <p className="text-lg" dir="auto">{p.brief}</p>}
      <div className="flex flex-wrap gap-1.5">{p.tags.map((tg: string) => <span key={tg} className="chip">{tagLabel(lang, tg)}</span>)}</div>
      {(p.github || p.public_email || p.public_whatsapp) && (
        <div className="flex flex-wrap gap-2 text-sm" dir="ltr">
          {p.github && <a href={`https://github.com/${p.github}`} target="_blank" rel="noopener" className="chip">github.com/{p.github}</a>}
          {p.public_whatsapp && <a href={`https://wa.me/${p.public_whatsapp.replace(/[^0-9]/g, "").replace(/^(\d{8})$/, "222$1")}`} target="_blank" rel="noopener" className="chip bg-[#25D366] text-[#fff] border-[#25D366]">WhatsApp</a>}
          {p.public_email && <a href={`mailto:${p.public_email}`} className="chip">{p.public_email}</a>}
        </div>
      )}
      <FollowButton id={p.id} />
      <ProfileOpener targetId={p.id} wa={p.public_whatsapp} />
      <ul className="space-y-2.5">
        {(posts ?? []).map((x) => (
          <li key={x.id} className="card p-3.5">
            <div className="text-xs text-stone-400">{t(lang, `kind_${x.kind}` as Key)} · {ago(lang, x.created_at)}</div>
            <p className="mt-1 whitespace-pre-wrap break-words" dir="auto">{x.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
