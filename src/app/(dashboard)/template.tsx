/** Remounts on navigation so each page eases in on phones and iPads (see glass.css). */
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return <div className="app-page">{children}</div>
}
