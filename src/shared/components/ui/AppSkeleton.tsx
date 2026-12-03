export function AppSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] animate-pulse">
      {/* Header skeleton */}
      <div className="h-14 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-200" />
            <div className="w-24 h-4 rounded bg-slate-200" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-20 h-8 rounded-lg bg-slate-200" />
            <div className="w-20 h-8 rounded-lg bg-slate-200" />
          </div>
        </div>
      </div>

      {/* Content skeleton */}
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        {/* Title + badge */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="w-48 h-6 rounded bg-slate-200" />
            <div className="w-72 h-4 rounded bg-slate-100" />
          </div>
          <div className="w-32 h-8 rounded-full bg-slate-200" />
        </div>

        {/* Filters card skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="w-36 h-4 rounded bg-slate-200" />
            <div className="w-40 h-6 rounded-full bg-slate-100" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="w-16 h-3 rounded bg-slate-100" />
                <div className="h-11 rounded-lg bg-slate-100 border border-slate-100" />
              </div>
            ))}
          </div>
        </div>

        {/* Table skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="h-10 rounded-lg bg-slate-50 border border-slate-100" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-50" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function AuthLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-slate-200 border-t-[#1E3A5F] rounded-full animate-spin" aria-label="Cargando" />
    </div>
  )
}
