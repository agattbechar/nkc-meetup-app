import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { t, spotLabel } from "@/lib/i18n";
import { HostRoom, CodeJump } from "@/components/Rooms";
import { RoomsLive } from "@/components/RoomsLive";
import { MapPin, Clock } from "lucide-react";

export default async function Page() {
  const lang = await getLang();
  const supabase = await createClient();
  const { data: rooms } = await supabase
    .from("rooms")
    .select("id,code,kind,topic,spot,time_label,max_size,women_only,created_at,room_members(count)")
    .gte("created_at", new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString())
    .order("created_at", { ascending: false })
    .limit(50);
  const events = (rooms ?? []).filter((r) => r.kind === "event");
  const circles = (rooms ?? []).filter((r) => r.kind !== "event");
  return (
    <div className="pt-6 space-y-4">
      <RoomsLive />
      <div>
        <h1 className="text-2xl font-bold">{t(lang, "rooms")}</h1>
        <p className="text-sm text-stone-500 mt-1">{t(lang, "rooms_sub")}</p>
      </div>
      {events.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold prompt">{t(lang, "events")}</h2>
          {events.map((e) => (
            <Link key={e.id} href={`/r/${e.code}`} className="card p-4 flex items-center gap-3 border-accent">
              <span className="h-2.5 w-2.5 rounded-full bg-accent animate-pulse shrink-0" />
              <div className="grow min-w-0">
                <div className="font-bold text-lg truncate" dir="auto">{e.topic}</div>
                <div className="text-sm text-stone-500">{e.spot} · {e.time_label}</div>
              </div>
              <div className="text-xl font-bold text-accent" dir="ltr">{(e.room_members as unknown as { count: number }[])[0]?.count ?? 0}</div>
            </Link>
          ))}
        </section>
      )}
      <HostRoom />
      <CodeJump />
      {circles.length === 0 && <p className="text-center text-stone-500 py-6">{t(lang, "no_rooms")}</p>}
      <ul className="space-y-2.5">
        {circles.map((r) => {
          const n = (r.room_members as unknown as { count: number }[])[0]?.count ?? 0;
          return (
            <li key={r.id}>
              <Link href={`/r/${r.code}`} className="card p-4 block">
                <div className="flex items-start gap-3">
                  <div className="grow min-w-0">
                    <div className="font-semibold text-lg" dir="auto">{r.topic}</div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-stone-500">
                      <span className="inline-flex items-center gap-1"><MapPin size={14} />{spotLabel(lang, r.spot)}</span>
                      <span className="inline-flex items-center gap-1"><Clock size={14} />{r.time_label}</span>
                      {r.women_only && <span className="text-[#7A3E5C]">{t(lang, "women_only")}</span>}
                    </div>
                  </div>
                  <div className="text-center shrink-0">
                    <div className="text-xl font-bold text-accent" dir="ltr">{n}/{r.max_size}</div>
                    <div className="text-xs text-stone-500">{t(lang, "members")}</div>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
