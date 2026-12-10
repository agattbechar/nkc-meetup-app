"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { sb } from "./App";

// refresh the server-rendered circle list when circles or members change
export function RoomsLive() {
  const router = useRouter();
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const bump = () => {
      clearTimeout(t);
      t = setTimeout(() => router.refresh(), 400);
    };
    const ch = sb()
      .channel("rooms-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "room_members" }, bump)
      .subscribe();
    return () => {
      clearTimeout(t);
      sb().removeChannel(ch);
    };
  }, [router]);
  return null;
}
