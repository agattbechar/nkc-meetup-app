"use client";
import { useEffect, useState } from "react";
import { sb, useApp } from "./App";
import { ago, t, type Key } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import type { Post } from "@/lib/types";

const KINDS = ["looking", "offer", "note", "event"] as const;
const KIND_STYLE: Record<string, string> = {
  looking: "text-accent",
  offer: "text-[#B07A2A]",
  note: "text-stone-500",
  event: "text-[#4D7FB3]",
};

export function Feed({ initial }: { initial: Post[] }) {
  const { lang, me, ensureMe } = useApp();
  const [posts, setPosts] = useState(initial);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("looking");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const ch = sb()
      .channel("feed")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, async ({ new: p }) => {
        const post = p as Post;
        const { data } = await sb().from("profiles").select("name,emoji,avatar_url,github").eq("id", post.author_id).single();
        setPosts((xs) => (xs.some((x) => x.id === post.id) ? xs : [{ ...post, profiles: data }, ...xs]));
        setFresh(post.id);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "posts" }, ({ old }) => {
        setPosts((xs) => xs.filter((x) => x.id !== (old as Post).id));
      })
      .subscribe();
    return () => {
      sb().removeChannel(ch);
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    const me = await ensureMe();
    if (!me) return;
    setBusy(true);
    setErr("");
    const { data, error } = await sb().from("posts").insert({ body: text, kind, author_id: me.id }).select().single();
    setBusy(false);
    if (error) return setErr(error.message.includes("slow_down") ? t(lang, "slow_down") : error.message);
    setBody("");
    setPosts((xs) => (xs.some((x) => x.id === data.id) ? xs : [{ ...data, profiles: { name: me.name, emoji: me.emoji, avatar_url: me.avatar_url } }, ...xs]));
  }

  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="card p-3 space-y-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={280}
          rows={2}
          placeholder={t(lang, "post_ph")}
          className="w-full resize-none outline-none text-base bg-transparent"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {KINDS.map((k) => (
            <button type="button" key={k} onClick={() => setKind(k)} className={`chip ${kind === k ? "chip-on" : ""}`}>
              {t(lang, `kind_${k}` as Key)}
            </button>
          ))}
          <button disabled={busy || !body.trim()} className="btn ms-auto py-1.5">{t(lang, "post")}</button>
        </div>
        {err && <p className="text-sm text-red-700">{err}</p>}
      </form>

      {posts.length === 0 && <p className="text-center text-stone-500 py-10">{t(lang, "empty_feed")}</p>}

      <ul className="space-y-2.5">
        {posts.map((p) => (
          <li key={p.id} className={`card p-3.5 ${fresh === p.id ? "animate-[pop_1.2s_ease-out]" : ""}`}>
            <div className="flex items-center gap-2 text-sm">
              <Avatar id={p.author_id} name={p.profiles?.name ?? ""} size={30} url={p.profiles?.avatar_url} github={p.profiles?.github} />
              <a href={`/u/${p.author_id}`} className="font-semibold hover:underline">{p.profiles?.name ?? "—"}</a>
              <span className={`text-xs font-bold ${KIND_STYLE[p.kind] ?? KIND_STYLE.note}`}>[{t(lang, `kind_${p.kind}` as Key)}]</span>
              <span className="ms-auto text-xs text-stone-400">{ago(lang, p.created_at)}</span>
              {me?.id === p.author_id && (
                <button
                  onClick={async () => {
                    await sb().from("posts").delete().eq("id", p.id);
                    setPosts((xs) => xs.filter((x) => x.id !== p.id));
                  }}
                  className="text-stone-400 hover:text-red-700 px-1"
                  aria-label="delete"
                >
                  ×
                </button>
              )}
            </div>
            <p className="mt-1.5 whitespace-pre-wrap break-words" dir="auto">{p.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

