"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pt-16 text-center space-y-4">
      <p className="text-lg font-semibold">حدث خطأ · Une erreur est survenue</p>
      <button onClick={reset} className="btn">↻</button>
    </div>
  );
}
