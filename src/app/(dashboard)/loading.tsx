export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      <div className="h-8 w-72 max-w-full animate-pulse rounded-md bg-brand-100/70 dark:bg-gray-800" />
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-10 w-56 animate-pulse rounded border border-brand-100 bg-brand-50/60 dark:border-gray-800 dark:bg-gray-900" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-32 animate-pulse rounded-lg border border-brand-100 bg-white dark:border-gray-800 dark:bg-gray-900" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-lg border border-brand-100 bg-white dark:border-gray-800 dark:bg-gray-900" />
    </div>
  );
}
