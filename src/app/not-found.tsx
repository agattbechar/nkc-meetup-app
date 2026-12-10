import Link from "next/link";
export default function NotFound() {
  return (
    <div className="pt-16 text-center space-y-4">
      <p className="text-lg font-semibold">غير موجود · Introuvable</p>
      <Link href="/" className="btn">nkc·meetup</Link>
    </div>
  );
}
