import { TrellisLogo } from "@/components/TrellisLogo";

export default function Loading() {
  return (
    <div className="lattice-bg flex min-h-[calc(100vh-68px)] w-full items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-hairline bg-surface/90 px-8 py-7 shadow-2xl backdrop-blur-md">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-copper/30 bg-elevated/80 shadow-card-glow">
          <TrellisLogo size={36} className="animate-pulse" />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ice-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ice-500" />
          </span>
          <p className="font-mono text-xs font-medium tracking-wider text-slate-300">
            Syncing QDay Aevum L2 State...
          </p>
        </div>
      </div>
    </div>
  );
}
