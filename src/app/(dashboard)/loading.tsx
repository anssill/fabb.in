export default function DashboardLoading() {
  return <div role="status" aria-label="Loading" className="mx-auto max-w-[1440px] animate-pulse space-y-4">
    <div className="h-40 rounded-[1.65rem] bg-white/60 dark:bg-white/10" />
    {[0, 1, 2, 3].map(row => <div key={row} className="h-24 rounded-[1.65rem] bg-white/60 dark:bg-white/10" />)}
  </div>
}
