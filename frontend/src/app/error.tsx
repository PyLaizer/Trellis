"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import { parseWeb3Error } from "@/lib/errorParser";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorBoundaryProps) {
  const friendlyMessage = parseWeb3Error(error);

  return (
    <div className="lattice-bg flex min-h-[calc(100vh-68px)] w-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-hairline bg-surface p-7 text-center shadow-2xl sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-copper/35 bg-copper/10 text-copper-400">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-400">
          Runtime Boundary Intercepted
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-50">
          Something Went Wrong
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {friendlyMessage}
        </p>

        {error.digest && (
          <p className="mt-3 font-mono text-[11px] text-slate-500">
            Digest: <span className="text-slate-400">{error.digest}</span>
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-copper px-5 py-2.5 text-sm font-semibold text-canvas shadow-[0_0_24px_rgba(234,122,61,0.28)] transition-colors hover:bg-copper-600"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-elevated px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-ice/45 hover:text-ice-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
