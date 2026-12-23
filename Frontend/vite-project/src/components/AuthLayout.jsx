import { GraduationCap } from "lucide-react";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-[#f6f7fb] px-4 py-8 sm:px-6">
      {/* Ambient purple glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-purple-400/15 blur-3xl"
      />

      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-700 to-indigo-600 text-white shadow-md shadow-purple-700/20">
          <GraduationCap size={26} />
        </div>
        <span className="text-2xl font-extrabold tracking-tight text-slate-900">
          Cognify
        </span>
      </div>

      {/* Auth Card */}
      <div className="relative z-10 my-6 w-full max-w-md rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-xl shadow-slate-900/5 backdrop-blur sm:p-8">
        <div className="mb-6 text-center">
          {title && (
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          )}
        </div>

        {children}
      </div>

      {/* Footer */}
      <p className="relative z-10 text-center text-xs text-slate-400">
        © 2026 Cognify. Learn. Practice. Grow.
      </p>
    </div>
  );
}