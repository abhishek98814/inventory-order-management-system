export default function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="h-36 animate-pulse bg-slate-100 sm:h-40" />

      <div className="p-3">
        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
        <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="mt-2 h-8 animate-pulse rounded bg-slate-100" />

        <div className="mt-3 flex items-center justify-between">
          <div className="h-5 w-16 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-16 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}