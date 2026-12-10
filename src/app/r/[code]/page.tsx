import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { t, spotLabel } from "@/lib/i18n";
import { RoomLive } from "@/components/Rooms";
import { MapPin, Clock } from "lucide-react";

type P = { params: Promise<{ code: string }> };

async function load(code: string) {
  const supabase = await createClient();
  return supabase
    .from("rooms")
    .select("id,code,kind,host_id,topic,spot,time_label,max_size,women_only,room_members(user_id,profiles(name,brief,avatar_url))")
    .eq("code", code.toUpperCase())
    .maybeSingle();
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { code } = await params;
  const { data } = await load(code);
  return { title: data ? `${data.topic} · ${data.spot} · nkc meetup` : "nkc meetup" };
}

export default async function Page({ params }: P) {
  const { code } = await params;
  const lang = await getLang();
  const { data: r } = await load(code);
  if (!r) notFound();
  return (
    <div className="pt-6 space-y-5">
      <div>
        <div className="text-sm font-semibold text-accent">{t(lang, r.kind === "event" ? "event" : "rooms")}</div>
        <h1 className="text-3xl font-bold mt-1" dir="auto">{r.topic}</h1>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-stone-600">
          <span className="inline-flex items-center gap-1"><MapPin size={16} />{spotLabel(lang, r.spot)}</span>
          <span className="inline-flex items-center gap-1"><Clock size={16} />{r.time_label}</span>
          {r.women_only && <span className="text-[#7A3E5C] font-semibold">{t(lang, "women_only")}</span>}
        </div>
      </div>
      <RoomLive roomId={r.id} code={r.code} max={r.max_size} initial={r.room_members as never} hostId={r.host_id} />
    </div>
  );
}
