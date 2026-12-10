import { createClient } from "@/lib/supabase/server";

// AI icebreaker: one short opener for two builders. Any OpenAI-compatible endpoint (e.g. Qwen),
// server-only env: LLM_BASE_URL (…/v1), LLM_API_KEY, LLM_MODEL.
// Always answers: canned fallback on missing key, timeout (3s), rate limit or any error.

const FALLBACK: Record<string, string[]> = {
  en: ["Salam! What are you building right now?", "Salam! Attaya after Maghrib to swap ideas?", "Salam! Saw your brief, what's the hardest part so far?"],
  fr: ["Salam ! Tu construis quoi en ce moment ?", "Salam ! Un attaya après Maghrib pour échanger ?", "Salam ! J'ai vu ton profil, c'est quoi le plus dur pour l'instant ?"],
  ar: ["السلام عليكم! على ماذا تعمل حاليًا؟", "السلام عليكم! أتاي بعد المغرب نتبادل الأفكار؟", "السلام عليكم! قرأت وصفك، ما أصعب جزء حتى الآن؟"],
};
const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const { targetId, lang: l } = (await req.json().catch(() => ({}))) as { targetId?: string; lang?: string };
  const lang = l === "fr" || l === "ar" ? l : "en";
  const canned = () => Response.json({ text: FALLBACK[lang][Math.floor(Math.random() * 3)], ai: false });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !targetId) return canned();

  // in-memory limiter: 5 per minute per user
  const now = Date.now();
  const h = (hits.get(user.id) ?? []).filter((t) => now - t < 60_000);
  if (h.length >= 5) return canned();
  hits.set(user.id, [...h, now]);

  const key = process.env.LLM_API_KEY;
  const base = process.env.LLM_BASE_URL?.replace(/\/+$/, "");
  const model = process.env.LLM_MODEL;
  if (!key || !base || !model) return canned();

  const { data: ps } = await supabase.from("profiles").select("id,name,brief,tags").in("id", [user.id, targetId]);
  const me = ps?.find((p) => p.id === user.id);
  const them = ps?.find((p) => p.id === targetId);
  if (!me || !them) return canned();

  const language = lang === "ar" ? "Arabic" : lang === "fr" ? "French" : "English";
  const prompt = `Two builders in Nouakchott, Mauritania just matched on a meetup app.
Me: ${me.name}. Brief: ${me.brief || "-"}. Interests: ${(me.tags ?? []).join(", ") || "-"}.
Them: ${them.name}. Brief: ${them.brief || "-"}. Interests: ${(them.tags ?? []).join(", ") || "-"}.
Write ONE warm, specific WhatsApp opener from me to them, in ${language}, under 25 words, starting with "Salam". Reference something we share or something in their brief. Suggest meeting over attaya only if natural. Output only the message.`;

  try {
    const r = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 120, temperature: 0.8, messages: [{ role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return canned();
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const text = j.choices?.[0]?.message?.content?.replace(/<think>[\s\S]*?<\/think>/g, "").trim().replace(/^"|"$/g, "");
    if (!text) return canned();
    return Response.json({ text: text.slice(0, 300), ai: true });
  } catch {
    return canned();
  }
}
