"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "./App";
import { t } from "@/lib/i18n";
import { Newspaper, Users, Coffee } from "lucide-react";

export function TopBar() {
  const { lang, me } = useApp();
  const router = useRouter();
  const setLang = (l: string) => {
    document.cookie = `lang=${l};path=/;max-age=31536000`;
    router.refresh();
  };
  const toggleTheme = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
  };
  return (
    <header className="sticky top-0 z-30 bg-paper border-b border-stone-200">
      <div className="mx-auto max-w-md flex items-center justify-between gap-2 px-4 h-12">
        <Link href="/" className="font-bold tracking-tight shrink-0" dir="ltr"><span className="text-accent">~/</span>nkc-meetup</Link>
        <div className="flex items-center gap-1.5 text-sm">
          <Link href="/me" className="text-stone-600 truncate max-w-24">{me ? me.name : t(lang, "profile")}</Link>
          <div className="flex border border-stone-300" dir="ltr">
            {(["en", "fr", "ar"] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} className={`px-1.5 py-0.5 ${lang === l ? "bg-ink text-paper" : "text-stone-600"}`}>{l === "ar" ? "ع" : l}</button>
            ))}
          </div>
          <button onClick={toggleTheme} aria-label="theme" className="border border-stone-300 px-1.5 py-0.5 text-stone-600">◐</button>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { lang, matchCount } = useApp();
  const p = usePathname();
  const items = [
    { href: "/", label: t(lang, "feed"), icon: Newspaper },
    { href: "/swipe", label: t(lang, "swipe"), icon: Users },
    { href: "/rooms", label: t(lang, "rooms"), icon: Coffee },
  ];
  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-md grid grid-cols-3">
        {items.map((i) => {
          const on = i.href === "/" ? p === "/" : p.startsWith(i.href);
          return (
            <Link key={i.href} href={i.href} className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${on ? "text-accent" : "text-stone-500"}`}>
              <span className="relative">
                <i.icon size={22} strokeWidth={on ? 2.2 : 1.6} />
                {i.href === "/swipe" && matchCount > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 min-w-4 h-4 px-1 rounded-full bg-accent text-paper text-[10px] leading-4 text-center" dir="ltr">{matchCount}</span>
                )}
              </span>
              {i.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
