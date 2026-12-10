# nkc meetup · اعثر على ناسك في نواكشوط

**Find your people in Nouakchott.** A live social app for the city's builders and thinkers, built in 90 minutes at **Supabase Builder Day, Nouakchott (10 Dec 2026)**.

🔗 **https://nkc-meetup.fun**

## What it does
- **Feed / الحائط**: post what you're building or looking for ("looking for a designer for my Hassaniya voice app"). New posts stream in live. No sign-up wall: guests post in one tap.
- **Meet / تعارف**: swipe through builder cards. A mutual like is a match, and only then is the person's WhatsApp revealed.
- **Attaya circles / حلقات أتاي**: host a small circle (3–8 people) with a topic, a spot in Nouakchott and a time like "after Maghrib". Each circle gets a QR code and a short link (`/r/CODE`). People nearby scan it and join instantly, and the member list updates live. Women-only option.
- **Circle chat**: live chat inside each circle, readable only by its members (RLS).
- **Follows**: public profiles, follower counts, mutual badges, and "N people you follow are here" on circles.
- **Builder directory**: browse everyone, filter by interest.
- **Profiles**: guests can upgrade to a full account with GitHub or email without losing their profile.
- English, French and Arabic (RTL). Terminal look with light and dark themes. Mobile-first, light on weak 4G.

## Supabase features used
| Feature | How |
|---|---|
| **Auth** | Anonymous sign-in for instant guests, GitHub OAuth + email link, `linkIdentity` / `updateUser` to upgrade guests |
| **Postgres + RLS** | RLS on every table. Public reads, writes only as yourself |
| **Private data by design** | WhatsApp numbers live in a separate `contacts` table that only the owner can read. A `security definer` function `my_matches()` reveals them only on a mutual like |
| **Realtime** | Live feed, "N builders here" counter, circle members, circle chat, circle list |
| **Storage** | Profile photos in a public `avatars` bucket, uploads limited to your own folder by RLS, resized to 256px webp on the phone |
| **Realtime Presence** | Live "N online" next to the builder count |
| **Triggers** | Circle capacity enforced in Postgres, not just the UI |

## Stack
Next.js (App Router) · TypeScript · Tailwind · `@supabase/ssr` · Vercel

## Run locally
```bash
cp .env.example .env.local   # Supabase URL + publishable/anon key
npm install
npm run dev
```
Schema: `supabase/migrations/`.

## Run locally

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Apply `supabase/migrations/0001…0005` to your Supabase project, and enable Anonymous + GitHub sign-in.
