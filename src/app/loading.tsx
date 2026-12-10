export default function Loading() {
  return (
    <div className="pt-6 space-y-3 animate-pulse">
      <div className="h-8 w-3/4 rounded bg-stone-200" />
      <div className="h-4 w-1/2 rounded bg-stone-200" />
      <div className="h-24 bg-white border border-stone-200" />
      <div className="h-20 bg-white border border-stone-200" />
      <div className="h-20 bg-white border border-stone-200" />
    </div>
  );
}
