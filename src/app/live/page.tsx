import { LiveTail } from "@/components/LiveTail";
export const metadata = { title: "nkc meetup · live log" };
export default function Page() {
  return (
    <div className="pt-6 space-y-3">
      <h1 className="prompt text-2xl font-bold">realtime.log</h1>
      <p className="text-sm text-stone-500">Every line is a real Supabase Realtime event: Postgres changes, Presence and Broadcast. Open the app on your phone and watch it here.</p>
      <LiveTail rows={18} />
    </div>
  );
}
