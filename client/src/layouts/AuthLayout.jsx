import { CheckCircle2 } from 'lucide-react';

// Shared look for the login and registration pages
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-navy-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-xl font-bold">
          <span className="rounded-lg bg-indigo-600 p-1.5"><CheckCircle2 className="h-5 w-5" /></span>
          ResolveIt
        </div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Report. Track. Resolve.</h2>
          <p className="mt-4 max-w-md text-slate-400">
            One place to report problems, follow their progress and see how fast they get fixed.
          </p>
        </div>
        <p className="text-sm text-slate-500">Smart Issue Tracking & Resolution Platform</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
      </div>
    </div>
  );
}
