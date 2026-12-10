"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sb, useApp } from "./App";
import { t } from "@/lib/i18n";

export function FollowButton({ id }: { id: string }) {
  const { lang, me, ensureMe } = useApp();
  const router = useRouter();
  const [on, setOn] = useState<boolean | null>(null);
  const [mutual, setMutual] = useState(false);

  useEffect(() => {
    if (!me) return setOn(false);
    sb()
      .from("follows")
      .select("follower_id,followee_id")
      .or(`and(follower_id.eq.${me.id},followee_id.eq.${id}),and(follower_id.eq.${id},followee_id.eq.${me.id})`)
      .then(({ data }) => {
        setOn(!!data?.some((r) => r.follower_id === me.id));
        setMutual(!!data?.some((r) => r.follower_id === id));
      });
  }, [me, id]);

  if (me?.id === id) return null;

  async function toggle() {
    const u = await ensureMe();
    if (!u || u.id === id) return;
    if (on) await sb().from("follows").delete().eq("follower_id", u.id).eq("followee_id", id);
    else await sb().from("follows").insert({ follower_id: u.id, followee_id: id });
    setOn(!on);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      <button onClick={toggle} disabled={on === null} className={on ? "btn-ghost border border-stone-300 bg-white" : "btn"}>
        {on ? t(lang, "unfollow") : t(lang, "follow")}
      </button>
      {mutual && <span className="text-sm text-accent font-semibold">{on ? t(lang, "mutual") : t(lang, "follows_you")}</span>}
    </div>
  );
}
