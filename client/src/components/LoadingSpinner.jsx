import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

export function PageSpinner() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-indigo-600" role="status" aria-label="Loading">
      <LoadingSpinner className="h-8 w-8" />
    </div>
  );
}

// Grey placeholder rows shown while a list loads
export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-3 p-4" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  );
}
