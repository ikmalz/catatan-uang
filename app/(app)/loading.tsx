export default function AppLoading() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-52 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div className="h-10 w-28 animate-pulse rounded-xl bg-slate-200" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
          />
        ))}
      </div>

      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
    </main>
  );
}
