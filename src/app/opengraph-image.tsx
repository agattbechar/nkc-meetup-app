import { ImageResponse } from "next/og";

export const alt = "nkc meetup: find your people in Nouakchott";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#FAF8F4", padding: 80, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: "#1C1B19" }}>
          nkc<span style={{ color: "#1F5D4C" }}>·</span>meetup
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 800, color: "#1C1B19", lineHeight: 1.05 }}>Find your people</div>
          <div style={{ fontSize: 84, fontWeight: 800, color: "#1F5D4C", lineHeight: 1.05 }}>in Nouakchott.</div>
          <div style={{ marginTop: 28, fontSize: 34, color: "#57534E" }}>Post what you build · Swipe to meet builders · Join an attaya circle</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 28, color: "#1F5D4C" }}>
          <div style={{ display: "flex", border: "2px solid #1F5D4C", borderRadius: 999, padding: "8px 22px" }}>Live</div>
          <div style={{ display: "flex", border: "2px solid #D6D3D1", color: "#57534E", borderRadius: 999, padding: "8px 22px" }}>No sign-up</div>
          <div style={{ display: "flex", border: "2px solid #D6D3D1", color: "#57534E", borderRadius: 999, padding: "8px 22px" }}>AR · FR</div>
        </div>
      </div>
    ),
    size
  );
}
