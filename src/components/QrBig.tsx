"use client";
import { useEffect, useState } from "react";
import { LiveTail } from "./LiveTail";

// projector slide: big QR to the app
export function QrBig() {
  const [qr, setQr] = useState("");
  useEffect(() => {
    import("qrcode").then((Q) => Q.toDataURL("https://nkc-meetup.fun", { margin: 1, width: 640, color: { dark: "#161816", light: "#FFFFFF" } }).then(setQr));
  }, []);
  return (
    <div className="fixed inset-0 z-40 bg-paper flex flex-col lg:flex-row items-center justify-center gap-10 p-6 text-center overflow-y-auto">
      <div className="flex flex-col items-center gap-6">
      <h1 className="prompt text-3xl sm:text-5xl font-bold">find your people in nouakchott<span className="cursor" /></h1>
      {qr ? <img src={qr} alt="nkc-meetup.fun" className="w-[min(70vw,60vh)] h-auto border border-stone-300" /> : <div className="w-[min(70vw,60vh)] aspect-square bg-stone-100" />}
      <div className="text-2xl sm:text-4xl font-bold text-accent" dir="ltr">nkc-meetup.fun</div>
      <div className="text-stone-500">no sign-up · بدون تسجيل · sans inscription</div>
      </div>
      <div className="hidden lg:block w-[min(40vw,560px)] text-left">
        <LiveTail rows={16} />
      </div>
    </div>
  );
}
