import { createClient } from "@/lib/supabase/server";
import { Swipe } from "@/components/Swipe";
import type { Profile } from "@/lib/types";

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id,name,brief,tags,emoji,created_at,avatar_url").order("created_at", { ascending: true }).limit(200);
  return <Swipe initial={(data ?? []) as Profile[]} />;
}
