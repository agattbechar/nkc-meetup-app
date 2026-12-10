export type Profile = { id: string; name: string; brief: string; tags: string[]; emoji: string; created_at?: string; avatar_url?: string | null; github?: string | null; public_email?: string | null; public_whatsapp?: string | null };
export type Post = { id: number; author_id: string; body: string; kind: string; created_at: string; profiles?: Pick<Profile, "name" | "emoji" | "avatar_url" | "github"> | null };
export type Room = { id: number; code: string; host_id: string; topic: string; spot: string; time_label: string; max_size: number; women_only: boolean; created_at: string };
