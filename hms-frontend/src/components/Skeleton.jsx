// Skeleton loader — drop-in spinner replacement
export function Skeleton({ className = '' }) {
  return (
    <div className={`animate-pulse rounded-lg bg-white/5 ${className}`} />
  )
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-white/8 bg-[#16213e] p-6 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-3 w-1/4" />
    </div>
  )
}

export function SkeletonRow() {
  return (
    <tr>
      {[1,2,3,4,5].map(i => (
        <td key={i} className="px-5 py-4">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  )
}

export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <>
      {Array(rows).fill(0).map((_, i) => (
        <tr key={i}>
          {Array(cols).fill(0).map((__, j) => (
            <td key={j} className="px-5 py-4">
              <Skeleton className="h-4 w-full" />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
