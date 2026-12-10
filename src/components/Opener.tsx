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
