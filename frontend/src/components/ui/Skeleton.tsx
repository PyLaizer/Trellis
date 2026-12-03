interface SkeletonLineProps {
  className?: string;
}

export function SkeletonLine({ className = "h-3.5 w-full" }: SkeletonLineProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-elevated ${className}`}
    />
  );
}

interface SkeletonCardProps {
  className?: string;
  lines?: number;
}

export function SkeletonCard({
  className = "",
  lines = 3,
}: SkeletonCardProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl border border-hairline bg-surface p-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-xl border border-hairline bg-elevated" />
          <div className="space-y-2">
            <SkeletonLine className="h-4 w-44" />
            <SkeletonLine className="h-3 w-28" />
          </div>
        </div>
        <SkeletonLine className="h-6 w-20 rounded-full" />
      </div>

      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }, (_, idx) => (
          <SkeletonLine
            key={idx}
            className={
              idx === lines - 1 ? "h-3 w-2/3" : "h-3 w-full"
            }
          />
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-hairline/70 pt-3.5">
        <SkeletonLine className="h-3.5 w-28" />
        <SkeletonLine className="h-7 w-24 rounded-lg" />
      </div>
    </div>
  );
}

interface SkeletonTableRowsProps {
  rows?: number;
  className?: string;
}

export function SkeletonTableRows({
  rows = 4,
  className = "",
}: SkeletonTableRowsProps) {
  return (
    <div
      aria-hidden="true"
      className={`divide-y divide-hairline/60 ${className}`}
    >
      {Array.from({ length: rows }, (_, idx) => (
        <div
          key={idx}
          className="grid grid-cols-1 items-center gap-3 px-5 py-4 sm:grid-cols-12 sm:gap-4 sm:px-6"
        >
          <div className="flex items-center gap-3 sm:col-span-5">
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg border border-hairline bg-elevated" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonLine className="h-3.5 w-44 max-w-full" />
              <SkeletonLine className="h-3 w-28" />
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-3">
            <SkeletonLine className="h-3 w-24" />
            <SkeletonLine className="h-1.5 w-32 rounded-full" />
          </div>

          <div className="flex justify-end sm:col-span-2">
            <SkeletonLine className="h-4 w-20" />
          </div>

          <div className="flex justify-end sm:col-span-2">
            <SkeletonLine className="h-5 w-16 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface SkeletonPassportCardProps {
  className?: string;
}

export function SkeletonPassportCard({
  className = "",
}: SkeletonPassportCardProps) {
  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-2xl border border-hairline bg-surface ${className}`}
    >
      <div className="h-1 w-full animate-pulse bg-elevated" />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl border border-hairline bg-elevated" />
            <div className="space-y-2">
              <SkeletonLine className="h-4 w-40" />
              <SkeletonLine className="h-3 w-28" />
            </div>
          </div>
          <SkeletonLine className="h-5 w-24 rounded-full" />
        </div>

        <div className="mt-4 space-y-2">
          <SkeletonLine className="h-3 w-full" />
          <SkeletonLine className="h-3 w-4/5" />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-hairline/70 pt-3.5">
          <div className="flex items-center gap-2">
            <SkeletonLine className="h-2 w-20 rounded-full" />
            <SkeletonLine className="h-3.5 w-12" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonLine className="h-7 w-20 rounded-lg" />
            <SkeletonLine className="h-7 w-20 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
