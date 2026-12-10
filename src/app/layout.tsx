import { EventBar } from "@/components/EventBar";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getLang } from "@/lib/lang";
import { AppProvider } from "@/components/App";
import { TopBar, BottomNav } from "@/components/Nav";

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono", display: "swap" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "600", "700"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://nkc-meetup.fun"),
  title: "nkc meetup · Find your people in Nouakchott · اعثر على ناسك في نواكشوط",
  description:
    "Nouakchott's builders & thinkers: post what you're building, swipe to connect, meet over attaya. Live, no sign-up. · المبدعون والمفكرون في نواكشوط: انشر، تعارف، واجتمع على أتاي.",
  openGraph: {
    title: "nkc meetup · Find your people in Nouakchott",
    description: "Post what you're building, swipe to meet builders, join an attaya circle. اعثر على ناسك في نواكشوط.",
    url: "https://nkc-meetup.fun",
    siteName: "nkc meetup",
    locale: "en_US",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F7F6F2" }, { media: "(prefers-color-scheme: dark)", color: "#0E1110" }], width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${mono.variable} ${plex.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body className="min-h-dvh bg-paper text-ink">
        <AppProvider lang={lang}>
          <EventBar lang={lang} />
          <TopBar />
          <main className="mx-auto max-w-md px-4 pb-24">{children}</main>
          <BottomNav />
        </AppProvider>
      </body>
    </html>
  );
}
