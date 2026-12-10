import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { t, type Lang } from "@/lib/i18n";

// Slim pinned bar for the biggest live event (rooms.kind = 'event').
export async function EventBar({ lang }: { lang: Lang }) {
  const supabase = await createClient();
  const { data: e } = await supabase
    .from("rooms")
    .select("code,topic,spot,room_members(count)")
    .eq("kind", "event")
    .gte("created_at", new Date(Date.now() - 864e5).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!e) return null;
  const n = (e.room_members as unknown as { count: number }[])[0]?.count ?? 0;
  return (
    <Link href={`/r/${e.code}`} className="block bg-accent text-paper text-[13px]">
      <div className="mx-auto max-w-md px-4 py-1.5 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-paper animate-pulse shrink-0" />
        <span className="font-bold truncate" dir="auto">{e.topic}</span>
        <span className="opacity-80 truncate hidden min-[380px]:inline">· {e.spot} · <span dir="ltr">{n}</span> {t(lang, "here")}</span>
        <span className="ms-auto font-bold shrink-0">[ {t(lang, "join")} ]</span>
      </div>
    </Link>
  );
}
