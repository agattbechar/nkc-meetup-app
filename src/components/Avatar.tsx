const COLORS = ["#E8E2D6", "#DCE5DF", "#E4DDE6", "#DDE3EA", "#EADFD6", "#E2E6D8"];

export function Avatar({ id, name, size = 36, url }: { id: string; name: string; size?: number; url?: string | null }) {
  if (url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} width={size} height={size} loading="lazy" className="shrink-0 object-cover" style={{ width: size, height: size }} />;
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center font-bold text-[#3A3834]"
      style={{ width: size, height: size, background: COLORS[h % COLORS.length], fontSize: size * 0.38 }}
    >
      {initials || "·"}
    </span>
  );
}
