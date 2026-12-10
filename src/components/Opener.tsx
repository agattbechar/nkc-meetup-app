"use client";
import { useState } from "react";
import { useApp } from "./App";
import { t } from "@/lib/i18n";

// [ suggest an opener ] → AI (or canned) first message, editable, then sent via WhatsApp link by the caller.
export function Opener({ targetId, onText }: { targetId: string; onText: (s: string) => void }) {
  const { lang } = useApp();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const r = await fetch("/api/opener", { method: "POST", body: JSON.stringify({ targetId, lang }) }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    if (r?.text) {
      setText(r.text);
      onText(r.text);
    }
  }
  return (
    <div className="w-full max-w-sm space-y-2">
      {text && (
        <textarea value={text} onChange={(e) => { setText(e.target.value); onText(e.target.value); }} rows={3} dir="auto" className="input resize-none text-sm" />
      )}
      <button type="button" onClick={go} disabled={busy} className="btn-ghost text-sm text-accent">
        {busy ? "…" : `[ ${t(lang, "opener")} ]`}
      </button>
    </div>
  );
}

// On a public profile: opener + direct WhatsApp with it prefilled (only if they opted in to a public number).
export function ProfileOpener({ targetId, wa }: { targetId: string; wa?: string | null }) {
  const { me } = useApp();
  const [text, setText] = useState("");
  if (me?.id === targetId) return null;
  const num = wa?.replace(/[^0-9]/g, "").replace(/^(\d{8})$/, "222$1");
  return (
    <div className="space-y-2">
      <Opener targetId={targetId} onText={setText} />
      {num && text && (
        <a href={`https://wa.me/${num}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener" className="inline-block bg-[#25D366] text-[#fff] font-bold px-3 py-1.5 text-sm">WhatsApp →</a>
      )}
    </div>
  );
}
