/** Shown at once while a page that is not cached yet renders on the server. */
export function PageSkeleton() {
  return (
    <div className="container page-skeleton" aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Loading page</span>
      <div className="page-skeleton__head">
        <span className="skeleton skeleton--line" style={{ width: '22%' }} />
        <span className="skeleton skeleton--title" style={{ width: '70%' }} />
        <span className="skeleton skeleton--title" style={{ width: '48%' }} />
        <span className="skeleton skeleton--line" style={{ width: '58%' }} />
      </div>
      <div className="page-skeleton__grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="page-skeleton__card">
            <span className="skeleton skeleton--media" />
            <span className="skeleton skeleton--line" style={{ width: '40%' }} />
            <span className="skeleton skeleton--line" style={{ width: '92%' }} />
            <span className="skeleton skeleton--line" style={{ width: '75%' }} />
          </div>
        ))}
      </div>
    </div>
  )
}
