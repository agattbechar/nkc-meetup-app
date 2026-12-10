import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { t, spotLabel } from "@/lib/i18n";
import Link from "next/link";
import { LiveCount } from "@/components/LiveCount";
import { Feed } from "@/components/Feed";
import type { Post } from "@/lib/types";


export default async function Home() {
  const lang = await getLang();
  const supabase = await createClient();
  const [{ count }, { data: posts }, { data: rooms }, { data: ev }] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("posts").select("id,author_id,body,kind,created_at,profiles(name,emoji,avatar_url,github)").order("created_at", { ascending: false }).limit(40),
    supabase
      .from("rooms")
      .select("code,topic,spot,time_label,max_size,room_members(count)")
      .eq("kind", "circle")
      .gte("created_at", new Date(Date.now() - 864e5).toISOString())
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("rooms")
      .select("code,topic,spot,time_label,room_members(count)")
      .eq("kind", "event")
      .gte("created_at", new Date(Date.now() - 864e5).toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  return (
    <>
      <section className="pt-5 pb-4 space-y-2.5">
        <h1 className="prompt text-[1.75rem] leading-tight font-bold">{t(lang, "title")}<span className="cursor" /></h1>
        <p className="text-stone-500">{t(lang, "sub")}</p>
        <ol className="text-sm border border-stone-300 divide-y divide-stone-300">
          {([["01", "how_post", "#feed"], ["02", "how_swipe", "/swipe"], ["03", "how_meet", "/rooms"]] as const).map(([n, k, href]) => (
            <li key={n}>
              <Link href={href} className="flex items-center gap-3 px-3 py-1.5 hover:bg-stone-100">
                <span className="text-accent font-bold" dir="ltr">{n}</span>
                <span className="grow">{t(lang, k)}</span>
                <span className="text-stone-400" aria-hidden>{lang === "ar" ? "←" : "→"}</span>
              </Link>
            </li>
          ))}
        </ol>
        <LiveCount initial={count ?? 0} />
        {ev && (
          <Link href={`/r/${ev.code}`} className="card border-accent p-3 flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-accent animate-pulse shrink-0" />
            <div className="grow min-w-0">
              <div className="text-xs text-accent font-semibold">{t(lang, "event")}</div>
              <div className="font-bold truncate" dir="auto">{ev.topic}</div>
              <div className="text-xs text-stone-500">{ev.spot} · {ev.time_label} · <span dir="ltr">{(ev.room_members as unknown as { count: number }[])[0]?.count ?? 0}</span> {t(lang, "here")}</div>
            </div>
            <span className="btn shrink-0">{t(lang, "join")}</span>
          </Link>
        )}
      </section>
      {(rooms ?? []).length > 0 && (
        <section className="pb-4">
          <h2 className="text-sm font-bold prompt mb-2">{t(lang, "live_circles")}</h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(rooms ?? []).map((r) => (
              <Link key={r.code} href={`/r/${r.code}`} className="card shrink-0 w-52 p-3">
                <div className="font-semibold truncate" dir="auto">{r.topic}</div>
                <div className="text-xs text-stone-500 truncate">{spotLabel(lang, r.spot)} · {r.time_label}</div>
                <div className="mt-1 text-sm text-accent font-bold" dir="ltr">{(r.room_members as unknown as { count: number }[])[0]?.count ?? 0}/{r.max_size}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div id="feed" />
      <Feed initial={(posts ?? []) as unknown as Post[]} />
    </>
  );
}
