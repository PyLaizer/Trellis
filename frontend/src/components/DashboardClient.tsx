"use client";

import { useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Database,
  Fingerprint,
  LayoutGrid,
  Lock,
  Plus,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { Address } from "viem";
import {
  useAccount,
  useBlockNumber,
  useReadContract,
  useReadContracts,
} from "wagmi";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import {
  SkeletonCard,
  SkeletonPassportCard,
  SkeletonTableRows,
} from "@/components/ui/Skeleton";
import {
  AGENT_ROLE_LABELS,
  parseAgentCardUri,
  toAgentRoleId,
} from "@/lib/agentCard";
import { aevumTestnet } from "@/lib/chains";
import {
  DISPUTE_RESOLUTION_ABI,
  IDENTITY_REGISTRY_ABI,
  MILESTONE_ESCROW_ABI,
  PROJECT_MANAGER_ABI,
  REPUTATION_REGISTRY_ABI,
} from "@/lib/contracts/abis";
import {
  CONTRACT_ADDRESSES,
  IS_PROTOCOL_DEPLOYED,
} from "@/lib/contracts/addresses";
import {
  explorerTxUrl,
  formatTUSD8,
  shortenAddress,
  shortenHash,
} from "@/lib/format";
import {
  MOCK_ARBITRATION_FEED,
  MOCK_KPI_SNAPSHOT,
  MOCK_PASSPORTS,
  MOCK_PROJECTS,
  type ArbitrationFeedEvent,
  type DashboardPassport,
  type DashboardProject,
  type MilestoneSegmentState,
  type ProjectStatus,
} from "@/lib/mockDashboardData";
import { parseProjectBriefUri } from "@/lib/projectMetadata";

type FilterTab = "ALL" | "ACTIVE" | "DISPUTED" | "COMPLETED";

interface DashboardProjectRow extends DashboardProject {
  projectId: number;
}

interface ArbitrationFeedRow extends ArbitrationFeedEvent {
  href?: string;
}

interface RawOnChainProject {
  projectId: bigint;
  clientAgentId: bigint;
  freelancerAgentId: bigint;
  client: Address;
  status: number;
  milestoneCount: number;
  settledCount: number;
  createdAt: bigint;
  freelancer: Address;
  totalBudget: bigint;
  metadataURI: string;
}

interface RawOnChainMilestone {
  amount: bigint;
  dueDate: bigint;
  submittedAt: bigint;
  status: number;
  deliverableHash: `0x${string}`;
  descriptionURI: string;
  deliverableURI: string;
}

interface RawOnChainAgentInfo {
  role: number;
  active: boolean;
  registeredAt: bigint;
}

interface RawOnChainDispute {
  disputeId: bigint;
  projectId: bigint;
  milestoneIndex: bigint;
  openedBy: `0x${string}`;
  status: number;
  releaseVotes: number;
  refundVotes: number;
  createdAt: bigint;
  votingDeadline: bigint;
  evidenceHash: `0x${string}`;
  evidenceURI: string;
  arbiters: readonly [bigint, bigint, bigint];
  validationRequestIds: readonly [`0x${string}`, `0x${string}`, `0x${string}`];
}

const MAX_RECENT_PROJECTS = 10;
const MAX_PASSPORT_SCAN = 50;
const MAX_RECENT_DISPUTES = 3;
const PROJECT_ICONS: readonly DashboardProject["icon"][] = [
  "shield",
  "cpu",
  "layout",
  "database",
];

function parseMockProjectId(code: string): number {
  const match = code.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function formatDisputeTimestamp(unixSeconds: number): string {
  if (!unixSeconds) return "On-chain";
  const date = new Date(unixSeconds * 1000);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

const FILTER_TABS: readonly { id: FilterTab; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "DISPUTED", label: "Disputed" },
  { id: "COMPLETED", label: "Completed" },
];

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
  },
};

function ProjectIcon({ kind }: { kind: DashboardProject["icon"] }) {
  switch (kind) {
    case "shield":
      return <Shield className="h-4 w-4 text-copper-400" />;
    case "cpu":
      return <Cpu className="h-4 w-4 text-ice-400" />;
    case "layout":
      return <LayoutGrid className="h-4 w-4 text-copper-400" />;
    case "database":
      return <Database className="h-4 w-4 text-ice-400" />;
  }
}

function StatusPill({ status }: { status: ProjectStatus }) {
  const styles: Record<ProjectStatus, string> = {
    ACTIVE:
      "border-copper/30 bg-copper/15 text-copper-400",
    DISPUTED:
      "border-rose-500/30 bg-rose-500/15 text-rose-400",
    OPEN:
      "border-amber-500/30 bg-amber-500/15 text-amber-400",
    COMPLETED:
      "border-teal-500/30 bg-teal-500/15 text-teal-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function MilestoneSegmentBar({
  segments,
  completedCount,
  totalCount,
  isCompletedProject,
}: {
  segments: MilestoneSegmentState[];
  completedCount: number;
  totalCount: number;
  isCompletedProject: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-400">
        <span>
          {completedCount}/{totalCount} milestones
        </span>
      </div>
      <div className="flex h-1.5 w-32 items-center gap-1 sm:w-36">
        {segments.map((seg, idx) => {
          const barColor =
            seg === "approved"
              ? isCompletedProject
                ? "bg-teal-400"
                : "bg-copper"
              : seg === "disputed"
              ? "bg-rose-500"
              : "bg-slate-700/80";

          return (
            <div
              key={idx}
              className="h-full flex-1 overflow-hidden rounded-full bg-slate-800/90"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.07,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{ transformOrigin: "left" }}
                className={`h-full w-full rounded-full ${barColor}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DashboardClient() {
  const { address: connectedAddress, isConnected } = useAccount();
  const [activeFilter, setActiveFilter] = useState<FilterTab>("ALL");

  // Cursor-tracking radial spotlight for Hero Card
  const mouseX = useMotionValue(320);
  const mouseY = useMotionValue(120);
  const spotlightBackground = useMotionTemplate`radial-gradient(460px circle at ${mouseX}px ${mouseY}px, rgba(234, 122, 61, 0.14), rgba(56, 189, 248, 0.08) 42%, transparent 72%)`;

  function handleHeroMouseMove(event: MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  }

  /* ------------------------------------------------------------------------ */
  /* Live On-Chain Protocol Reads (enabled when IS_PROTOCOL_DEPLOYED)         */
  /* ------------------------------------------------------------------------ */

  const { data: liveBlockNumber } = useBlockNumber({
    chainId: aevumTestnet.id,
    query: { enabled: IS_PROTOCOL_DEPLOYED },
  });

  const { data: liveTotalProjects, isLoading: isLoadingTotalProjects } =
    useReadContract({
      address: CONTRACT_ADDRESSES.ProjectManager,
      abi: PROJECT_MANAGER_ABI,
      functionName: "totalProjects",
      chainId: aevumTestnet.id,
      query: { enabled: IS_PROTOCOL_DEPLOYED },
    });

  const { data: liveActiveArbiters } = useReadContract({
    address: CONTRACT_ADDRESSES.IdentityRegistry,
    abi: IDENTITY_REGISTRY_ABI,
    functionName: "getActiveArbiterCount",
    chainId: aevumTestnet.id,
    query: { enabled: IS_PROTOCOL_DEPLOYED },
  });

  const { data: liveFeeBps } = useReadContract({
    address: CONTRACT_ADDRESSES.MilestoneEscrow,
    abi: MILESTONE_ESCROW_ABI,
    functionName: "feeBps",
    chainId: aevumTestnet.id,
    query: { enabled: IS_PROTOCOL_DEPLOYED },
  });

  // Up to 10 most recent projects (descending)
  const liveProjectIds = useMemo<number[]>(() => {
    if (!IS_PROTOCOL_DEPLOYED || typeof liveTotalProjects !== "bigint") {
      return [];
    }
    const total = Number(liveTotalProjects);
    if (total <= 0) return [];
    const count = Math.min(total, MAX_RECENT_PROJECTS);
    return Array.from({ length: count }, (_, idx) => total - idx);
  }, [liveTotalProjects]);

  const projectContracts = useMemo(() => {
    if (!IS_PROTOCOL_DEPLOYED || liveProjectIds.length === 0) return [];
    return liveProjectIds.flatMap((id) => {
      const pid = BigInt(id);
      return [
        {
          address: CONTRACT_ADDRESSES.ProjectManager,
          abi: PROJECT_MANAGER_ABI,
          functionName: "getProject" as const,
          args: [pid] as const,
          chainId: aevumTestnet.id,
        },
        {
          address: CONTRACT_ADDRESSES.ProjectManager,
          abi: PROJECT_MANAGER_ABI,
          functionName: "getProjectMilestones" as const,
          args: [pid] as const,
          chainId: aevumTestnet.id,
        },
      ];
    });
  }, [liveProjectIds]);

  const { data: liveProjectResults, isLoading: isLoadingProjects } =
    useReadContracts({
      contracts: projectContracts,
      query: {
        enabled: IS_PROTOCOL_DEPLOYED && projectContracts.length > 0,
      },
    });

  const {
    liveProjects,
    liveTotalValueEscrowedUsd,
    liveActiveProjectsCount,
    liveLockedMilestonesCount,
  } = useMemo(() => {
    if (
      !IS_PROTOCOL_DEPLOYED ||
      !liveProjectResults ||
      liveProjectIds.length === 0
    ) {
      return {
        liveProjects: [] as DashboardProjectRow[],
        liveTotalValueEscrowedUsd: 0,
        liveActiveProjectsCount: 0,
        liveLockedMilestonesCount: 0,
      };
    }

    const parsed: DashboardProjectRow[] = [];
    let lockedTUSD8 = 0n;
    let activeCount = 0;
    let lockedMilestones = 0;

    for (let i = 0; i < liveProjectIds.length; i += 1) {
      const base = i * 2;
      const projItem = liveProjectResults[base];
      const msItem = liveProjectResults[base + 1];
      if (projItem?.status !== "success") continue;

      const rawProj = projItem.result as unknown as RawOnChainProject;
      const rawMilestones =
        msItem?.status === "success" && Array.isArray(msItem.result)
          ? (msItem.result as unknown as readonly RawOnChainMilestone[])
          : [];

      const rawStatus = Number(rawProj.status);
      const isCancelled = rawStatus === 3;

      if (!isCancelled) {
        if (rawStatus === 0 || rawStatus === 1) {
          activeCount += 1;
        }
        for (const ms of rawMilestones) {
          const msStatus = Number(ms.status);
          // Pending (0), Submitted (1), Disputed (3) remain locked in escrow
          if (msStatus === 0 || msStatus === 1 || msStatus === 3) {
            lockedTUSD8 += ms.amount;
            lockedMilestones += 1;
          }
        }
      }

      if (isCancelled) {
        continue;
      }

      const projectId = Number(rawProj.projectId);
      const hasDisputed = rawMilestones.some((m) => Number(m.status) === 3);
      const status: ProjectStatus =
        rawStatus === 2
          ? "COMPLETED"
          : hasDisputed
          ? "DISPUTED"
          : rawStatus === 0
          ? "OPEN"
          : "ACTIVE";

      const segments: MilestoneSegmentState[] = rawMilestones.map((m) => {
        const msStatus = Number(m.status);
        if (msStatus === 2 || msStatus === 4) return "approved";
        if (msStatus === 3 || msStatus === 5) return "disputed";
        return "locked";
      });

      const completedCount = rawMilestones.filter((m) => {
        const msStatus = Number(m.status);
        return msStatus === 2 || msStatus === 4;
      }).length;

      const decodedBrief = parseProjectBriefUri(rawProj.metadataURI);

      parsed.push({
        projectId,
        id: `#TRL-${String(projectId).padStart(3, "0")}`,
        title: decodedBrief?.title ?? `Escrow Project #TRL-${projectId}`,
        clientAddress: rawProj.client,
        budgetTUSD8: rawProj.totalBudget,
        status,
        milestones: segments,
        completedCount,
        totalCount: rawMilestones.length || Number(rawProj.milestoneCount),
        icon: PROJECT_ICONS[projectId % PROJECT_ICONS.length],
      });
    }

    return {
      liveProjects: parsed,
      liveTotalValueEscrowedUsd: Number(lockedTUSD8) / 1e6,
      liveActiveProjectsCount: activeCount,
      liveLockedMilestonesCount: lockedMilestones,
    };
  }, [liveProjectIds, liveProjectResults]);

  // Connected user's live ERC-8004 passports
  const { data: liveTotalAgentsRaw, isLoading: isLoadingTotalAgents } =
    useReadContract({
      address: CONTRACT_ADDRESSES.IdentityRegistry,
      abi: IDENTITY_REGISTRY_ABI,
      functionName: "totalAgents",
      chainId: aevumTestnet.id,
      query: { enabled: IS_PROTOCOL_DEPLOYED && isConnected },
    });

  const liveAgentIds = useMemo<number[]>(() => {
    if (
      !IS_PROTOCOL_DEPLOYED ||
      !isConnected ||
      typeof liveTotalAgentsRaw !== "bigint"
    ) {
      return [];
    }
    const count = Math.min(Number(liveTotalAgentsRaw), MAX_PASSPORT_SCAN);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [isConnected, liveTotalAgentsRaw]);

  const passportContracts = useMemo(() => {
    if (!IS_PROTOCOL_DEPLOYED || !isConnected || liveAgentIds.length === 0) {
      return [];
    }
    return liveAgentIds.flatMap((id) => {
      const tokenId = BigInt(id);
      return [
        {
          address: CONTRACT_ADDRESSES.IdentityRegistry,
          abi: IDENTITY_REGISTRY_ABI,
          functionName: "ownerOf" as const,
          args: [tokenId] as const,
          chainId: aevumTestnet.id,
        },
        {
          address: CONTRACT_ADDRESSES.IdentityRegistry,
          abi: IDENTITY_REGISTRY_ABI,
          functionName: "getAgentInfo" as const,
          args: [tokenId] as const,
          chainId: aevumTestnet.id,
        },
        {
          address: CONTRACT_ADDRESSES.IdentityRegistry,
          abi: IDENTITY_REGISTRY_ABI,
          functionName: "tokenURI" as const,
          args: [tokenId] as const,
          chainId: aevumTestnet.id,
        },
        {
          address: CONTRACT_ADDRESSES.ReputationRegistry,
          abi: REPUTATION_REGISTRY_ABI,
          functionName: "getSummary" as const,
          args: [tokenId] as const,
          chainId: aevumTestnet.id,
        },
      ];
    });
  }, [isConnected, liveAgentIds]);

  const { data: livePassportResults, isLoading: isLoadingPassports } =
    useReadContracts({
      contracts: passportContracts,
      query: {
        enabled:
          IS_PROTOCOL_DEPLOYED && isConnected && passportContracts.length > 0,
      },
    });

  const liveUserPassports = useMemo<DashboardPassport[]>(() => {
    if (
      !IS_PROTOCOL_DEPLOYED ||
      !isConnected ||
      !connectedAddress ||
      !livePassportResults ||
      liveAgentIds.length === 0
    ) {
      return [];
    }

    const lowerAddr = connectedAddress.toLowerCase();
    const owned: DashboardPassport[] = [];

    for (let i = 0; i < liveAgentIds.length; i += 1) {
      const agentId = liveAgentIds[i];
      const base = i * 4;
      const ownerItem = livePassportResults[base];
      const infoItem = livePassportResults[base + 1];
      const uriItem = livePassportResults[base + 2];
      const repItem = livePassportResults[base + 3];

      if (
        ownerItem?.status !== "success" ||
        infoItem?.status !== "success" ||
        typeof ownerItem.result !== "string"
      ) {
        continue;
      }

      if (ownerItem.result.toLowerCase() !== lowerAddr) continue;

      const info = infoItem.result as unknown as RawOnChainAgentInfo;
      const roleId = toAgentRoleId(Number(info.role));
      const roleLabel = AGENT_ROLE_LABELS[roleId];
      const uri = uriItem?.status === "success" ? String(uriItem.result) : "";
      const decoded = parseAgentCardUri(uri);

      let trustScore = 0;
      if (repItem?.status === "success" && Array.isArray(repItem.result)) {
        const [, avgRaw] = repItem.result as readonly [bigint, number];
        trustScore = Number(avgRaw);
      }

      const roleEnum: DashboardPassport["role"] =
        roleId === 2 ? "ARBITER" : roleId === 1 ? "FREELANCER" : "CLIENT";
      const isActiveArbiter = roleId === 2 && Boolean(info.active);
      const badge =
        roleId === 2
          ? info.active
            ? "ACTIVE ARBITER"
            : "PAUSED ARBITER"
          : roleId === 1
          ? "VERIFIED FREELANCER"
          : "VERIFIED CLIENT";

      owned.push({
        tokenId: agentId,
        label: decoded?.name ?? `${roleLabel} Passport #${agentId}`,
        role: roleEnum,
        badge,
        trustScore,
        isActiveArbiter,
        metadataUri: uri,
      });
    }

    return owned;
  }, [connectedAddress, isConnected, liveAgentIds, livePassportResults]);

  // Live Arbitration Feed from DisputeResolution
  const { data: liveTotalDisputes, isLoading: isLoadingTotalDisputes } =
    useReadContract({
      address: CONTRACT_ADDRESSES.DisputeResolution,
      abi: DISPUTE_RESOLUTION_ABI,
      functionName: "totalDisputes",
      chainId: aevumTestnet.id,
      query: { enabled: IS_PROTOCOL_DEPLOYED },
    });

  const liveDisputeIds = useMemo<number[]>(() => {
    if (!IS_PROTOCOL_DEPLOYED || typeof liveTotalDisputes !== "bigint") {
      return [];
    }
    const total = Number(liveTotalDisputes);
    if (total <= 0) return [];
    const count = Math.min(total, MAX_RECENT_DISPUTES);
    return Array.from({ length: count }, (_, idx) => total - idx);
  }, [liveTotalDisputes]);

  const { data: liveDisputeResults, isLoading: isLoadingDisputes } =
    useReadContracts({
      contracts: liveDisputeIds.map((id) => ({
        address: CONTRACT_ADDRESSES.DisputeResolution,
        abi: DISPUTE_RESOLUTION_ABI,
        functionName: "getDispute" as const,
        args: [BigInt(id)] as const,
        chainId: aevumTestnet.id,
      })),
      query: {
        enabled: IS_PROTOCOL_DEPLOYED && liveDisputeIds.length > 0,
      },
    });

  const isInitialProjectsLoading =
    IS_PROTOCOL_DEPLOYED &&
    (isLoadingTotalProjects || (liveProjectIds.length > 0 && isLoadingProjects));

  const isInitialPassportsLoading =
    IS_PROTOCOL_DEPLOYED &&
    isConnected &&
    (isLoadingTotalAgents || (liveAgentIds.length > 0 && isLoadingPassports));

  const isInitialDisputesLoading =
    IS_PROTOCOL_DEPLOYED &&
    (isLoadingTotalDisputes || (liveDisputeIds.length > 0 && isLoadingDisputes));

  const liveArbitrationFeed = useMemo<ArbitrationFeedRow[]>(() => {
    if (
      !IS_PROTOCOL_DEPLOYED ||
      !liveDisputeResults ||
      liveDisputeIds.length === 0
    ) {
      return [];
    }

    const items: ArbitrationFeedRow[] = [];
    for (let i = 0; i < liveDisputeIds.length; i += 1) {
      const res = liveDisputeResults[i];
      if (res?.status !== "success" || !res.result) continue;
      const d = res.result as unknown as RawOnChainDispute;
      const disputeId = Number(d.disputeId);
      const projectId = Number(d.projectId);
      const msIdx = Number(d.milestoneIndex);
      const status = Number(d.status);

      const type: ArbitrationFeedEvent["type"] =
        status === 1 ? "approved" : status === 2 ? "validated" : "disputed";

      const title =
        status === 1
          ? `Dispute #${disputeId} Resolved — Release`
          : status === 2
          ? `Dispute #${disputeId} Resolved — Refund`
          : `Dispute #${disputeId} Opened`;

      const detail =
        status === 0
          ? `3 AI Arbiters assigned for #TRL-${String(projectId).padStart(3, "0")} Milestone #${msIdx + 1} (${Number(d.releaseVotes)} release / ${Number(d.refundVotes)} refund)`
          : `2-of-3 quorum finalized for #TRL-${String(projectId).padStart(3, "0")} Milestone #${msIdx + 1}`;

      items.push({
        id: `live-dsp-${disputeId}`,
        type,
        title,
        detail,
        timestamp: formatDisputeTimestamp(Number(d.createdAt)),
        txHash: "",
        href: "/disputes",
      });
    }
    return items;
  }, [liveDisputeIds, liveDisputeResults]);

  /* ------------------------------------------------------------------------ */
  /* Unified KPI & Display Collections (Mock strictly behind !IS_DEPLOYED)    */
  /* ------------------------------------------------------------------------ */

  const totalValueEscrowedUsd = IS_PROTOCOL_DEPLOYED
    ? liveTotalValueEscrowedUsd
    : MOCK_KPI_SNAPSHOT.totalValueEscrowedUsd;

  const tvlSublabel = IS_PROTOCOL_DEPLOYED
    ? "Live QDay Aevum L2 escrow TVL"
    : MOCK_KPI_SNAPSHOT.tvlDeltaLabel;

  const activeProjectsValue = IS_PROTOCOL_DEPLOYED
    ? liveActiveProjectsCount
    : MOCK_KPI_SNAPSHOT.activeProjects;

  const lockedMilestonesCount = IS_PROTOCOL_DEPLOYED
    ? liveLockedMilestonesCount
    : MOCK_KPI_SNAPSHOT.lockedMilestonesCount;

  const activeArbitersValue = IS_PROTOCOL_DEPLOYED
    ? typeof liveActiveArbiters === "bigint"
      ? Number(liveActiveArbiters)
      : 0
    : MOCK_KPI_SNAPSHOT.activeArbiters;

  const feePercentValue = IS_PROTOCOL_DEPLOYED
    ? typeof liveFeeBps === "number" || typeof liveFeeBps === "bigint"
      ? Number(liveFeeBps) / 100
      : 0
    : MOCK_KPI_SNAPSHOT.feePercent;

  const allProjects: DashboardProjectRow[] = useMemo(() => {
    if (IS_PROTOCOL_DEPLOYED) {
      return liveProjects;
    }
    return MOCK_PROJECTS.map((project) => ({
      ...project,
      projectId: parseMockProjectId(project.id),
    }));
  }, [liveProjects]);

  const filteredProjects = useMemo(() => {
    return allProjects.filter((project) => {
      if (activeFilter === "ALL") return true;
      return project.status === activeFilter;
    });
  }, [allProjects, activeFilter]);

  const displayedPassports: DashboardPassport[] = IS_PROTOCOL_DEPLOYED
    ? liveUserPassports
    : MOCK_PASSPORTS;

  const displayedArbitrationFeed: ArbitrationFeedRow[] = IS_PROTOCOL_DEPLOYED
    ? liveArbitrationFeed
    : MOCK_ARBITRATION_FEED;

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
      {/* 1. Hero Banner Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        onMouseMove={handleHeroMouseMove}
        className="lattice-bg relative overflow-hidden rounded-2xl border border-hairline bg-surface/95 p-6 sm:p-8 lg:p-9"
      >
        {/* Interactive 60fps cursor-tracking radial spotlight */}
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBackground }}
          className="pointer-events-none absolute inset-0 opacity-90 transition-opacity duration-300"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ice/25 bg-ice/10 px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-ice-400">
                <Sparkles className="h-3 w-3" />
                ERC-8004 TRUSTLESS AGENTS • QDAY POST-QUANTUM L2
              </span>

              {!IS_PROTOCOL_DEPLOYED && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  Preview Mode — Awaiting Aevum Deploy
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
              Quantum-Safe Milestone Escrow with{" "}
              <span className="text-copper">AI Arbitration</span>
            </h1>

            <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
              Lock <span className="font-mono text-slate-200">tUSD8</span>{" "}
              milestone budgets on QDay Aevum, verify counterparties via
              soulbound ERC-8004 identity passports, and settle disputes with
              2-of-3 Dilithium-3 AI arbiter consensus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-xl bg-copper px-5 py-3 text-sm font-semibold text-canvas shadow-[0_0_24px_rgba(234,122,61,0.28)] transition-colors hover:bg-copper-600"
              >
                <Plus className="h-4 w-4" />
                Create Escrow Project
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/identity"
                className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-elevated/80 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-ice/50 hover:bg-elevated"
              >
                <Fingerprint className="h-4 w-4 text-ice-400" />
                Mint ERC-8004 Passport
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* 2. 4-Column KPI Metrics Row */}
      <motion.section
        variants={containerStagger}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* KPI 1: Total Value Escrowed */}
        <motion.div
          variants={cardItem}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-hairline bg-surface p-5 transition-shadow duration-200 hover:border-copper/35 hover:shadow-card-glow"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium tracking-wider text-slate-400">
              TOTAL VALUE ESCROWED
            </span>
            <Lock className="h-4 w-4 text-copper-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <AnimatedNumber
              value={totalValueEscrowedUsd}
              decimals={2}
              prefix="$"
              className="text-2xl font-bold text-slate-50"
            />
            <span className="font-mono text-xs text-slate-400">tUSD8</span>
          </div>
          <p className="mt-2 font-mono text-xs text-teal-400">
            {tvlSublabel}
          </p>
        </motion.div>

        {/* KPI 2: Active Projects */}
        <motion.div
          variants={cardItem}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-hairline bg-surface p-5 transition-shadow duration-200 hover:border-copper/35 hover:shadow-card-glow"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium tracking-wider text-slate-400">
              ACTIVE PROJECTS
            </span>
            <LayoutGrid className="h-4 w-4 text-copper-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <AnimatedNumber
              value={activeProjectsValue}
              decimals={0}
              className="text-2xl font-bold text-slate-50"
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            <span className="font-mono tabular-nums text-slate-300">
              {lockedMilestonesCount}
            </span>{" "}
            milestones locked in escrow
          </p>
        </motion.div>

        {/* KPI 3: Active AI Arbiters */}
        <motion.div
          variants={cardItem}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-hairline bg-surface p-5 transition-shadow duration-200 hover:border-ice/40 hover:shadow-ice-glow"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium tracking-wider text-slate-400">
              ACTIVE AI ARBITERS
            </span>
            <Scale className="h-4 w-4 text-ice-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <AnimatedNumber
              value={activeArbitersValue}
              decimals={0}
              className="text-2xl font-bold text-slate-50"
            />
            <span className="text-sm font-medium text-slate-300">
              Nodes active
            </span>
          </div>
          <div className="mt-2">
            <span className="inline-flex items-center rounded-md border border-ice/30 bg-ice/10 px-2 py-0.5 font-mono text-[11px] text-ice-400">
              2-of-3 consensus threshold
            </span>
          </div>
        </motion.div>

        {/* KPI 4: Protocol Fee */}
        <motion.div
          variants={cardItem}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-hairline bg-surface p-5 transition-shadow duration-200 hover:border-copper/35 hover:shadow-card-glow"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium tracking-wider text-slate-400">
              PROTOCOL FEE
            </span>
            <ShieldCheck className="h-4 w-4 text-copper-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <AnimatedNumber
              value={feePercentValue}
              decimals={1}
              suffix="%"
              className="text-2xl font-bold text-slate-50"
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            0% on client refunds
          </p>
        </motion.div>
      </motion.section>

      {/* 3. Two-Column Main Workspace (8 cols left / 4 cols right) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column (8 cols): Recent Escrow Projects + Dilithium-3 Status */}
        <div className="space-y-6 lg:col-span-8">
          {/* Recent Escrow Projects Card */}
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
            <div className="flex flex-col justify-between gap-4 border-b border-hairline px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-50">
                  Recent Escrow Projects
                </h2>
                <p className="text-xs text-slate-400">
                  Milestone-gated tUSD8 vaults secured on QDay Aevum
                </p>
              </div>

              {/* Filter Tabs with Framer Motion layoutId sliding pill */}
              <div
                role="tablist"
                aria-label="Filter escrow projects"
                className="inline-flex items-center gap-1 self-start rounded-xl border border-hairline bg-canvas/70 p-1 sm:self-auto"
              >
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(tab.id)}
                      className={`relative rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? "text-copper-400"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="project-filter-pill"
                          transition={{
                            type: "spring",
                            stiffness: 440,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-lg border border-copper/35 bg-copper/15"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Table Header (desktop) */}
            {filteredProjects.length > 0 && (
              <div className="hidden grid-cols-12 items-center gap-4 border-b border-hairline/70 bg-canvas/40 px-6 py-2.5 font-mono text-[10px] font-semibold tracking-wider text-slate-500 sm:grid">
                <div className="col-span-5">PROJECT / CLIENT</div>
                <div className="col-span-3">MILESTONE PROGRESS</div>
                <div className="col-span-2 text-right">ESCROW BUDGET</div>
                <div className="col-span-2 text-right">STATUS</div>
              </div>
            )}

            {/* Animated Project Rows or Empty State */}
            <div className="divide-y divide-hairline/60">
              {isInitialProjectsLoading ? (
                <SkeletonTableRows rows={4} />
              ) : (
                <AnimatePresence mode="popLayout">
                  {IS_PROTOCOL_DEPLOYED && allProjects.length === 0 ? (
                  <motion.div
                    key="empty-projects-live"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center px-6 py-14 text-center"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-copper/30 bg-copper/10">
                      <LayoutGrid className="h-5 w-5 text-copper-400" />
                    </div>
                    <h3 className="mt-3.5 font-display text-sm font-semibold text-slate-100">
                      No escrow projects on Aevum yet
                    </h3>
                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
                      Launch the first milestone-gated tUSD8 escrow vault on
                      QDay Aevum Testnet with ERC-8004 verification.
                    </p>
                    <Link
                      href="/projects"
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-copper px-4 py-2 text-xs font-semibold text-canvas shadow-[0_0_20px_rgba(234,122,61,0.25)] transition-colors hover:bg-copper-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create First Escrow Project
                    </Link>
                  </motion.div>
                ) : filteredProjects.length === 0 ? (
                  <motion.div
                    key="empty-projects-filter"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="px-6 py-10 text-center"
                  >
                    <p className="text-xs text-slate-400">
                      No escrow projects match the selected status filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveFilter("ALL")}
                      className="mt-3 rounded-lg border border-copper/35 bg-copper/10 px-3 py-1.5 font-mono text-[11px] font-medium text-copper-400 transition-colors hover:bg-copper/20"
                    >
                      Show All Projects
                    </button>
                  </motion.div>
                ) : (
                  filteredProjects.map((project) => (
                    <motion.div
                      key={project.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Link
                        href={`/projects/${project.projectId}`}
                        className="group grid grid-cols-1 items-center gap-3 px-5 py-4 transition-colors hover:bg-elevated/60 sm:grid-cols-12 sm:gap-4 sm:px-6"
                      >
                        {/* Project Icon + Title + ID + Client */}
                        <div className="flex items-start gap-3 sm:col-span-5">
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-elevated/80 transition-colors group-hover:border-copper/35">
                            <ProjectIcon kind={project.icon} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-display text-sm font-semibold text-slate-100 group-hover:text-copper-400">
                                {project.title}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 opacity-0 transition-opacity group-hover:opacity-100" />
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] tabular-nums text-slate-400">
                              <span className="text-ice-400">{project.id}</span>
                              <span className="text-slate-600">•</span>
                              <span>{shortenAddress(project.clientAddress)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Segmented Milestone Progress */}
                        <div className="sm:col-span-3">
                          <MilestoneSegmentBar
                            segments={project.milestones}
                            completedCount={project.completedCount}
                            totalCount={project.totalCount}
                            isCompletedProject={project.status === "COMPLETED"}
                          />
                        </div>

                        {/* Escrow Budget */}
                        <div className="flex items-center justify-between sm:col-span-2 sm:flex-col sm:items-end">
                          <span className="font-mono text-xs text-slate-500 sm:hidden">
                            Escrow Budget
                          </span>
                          <div className="text-right font-mono tabular-nums">
                            <div className="text-sm font-semibold text-slate-100">
                              {formatTUSD8(project.budgetTUSD8)}
                            </div>
                            <div className="text-[10px] text-slate-400">tUSD8</div>
                          </div>
                        </div>

                        {/* Status Pill */}
                        <div className="flex items-center justify-between sm:col-span-2 sm:justify-end">
                          <span className="font-mono text-xs text-slate-500 sm:hidden">
                            Status
                          </span>
                          <StatusPill status={project.status} />
                        </div>
                      </Link>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
              )}
            </div>
          </div>

          {/* Post-Quantum Dilithium-3 Consensus Status Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ice/30 bg-ice/10">
                <ShieldCheck className="h-5 w-5 text-ice-400" />
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Post-Quantum Dilithium-3 Consensus Status
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  ML-DSA-65 arbiter attestation signatures and ERC-8004
                  validation receipts anchored to QDay Aevum L2 finality.
                </p>
              </div>
            </div>

            <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-teal-500/35 bg-teal-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-teal-400 sm:self-auto">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-500" />
              </span>
              LATTICE-SYNCED
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): ERC-8004 Passports + Live Arbitration Feed */}
        <div className="space-y-6 lg:col-span-4">
          {/* Your ERC-8004 Passports Card */}
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-50">
                Your ERC-8004 Passports
              </h2>
              <Link
                href="/identity"
                className="font-mono text-xs font-medium text-copper-400 transition-colors hover:text-copper"
              >
                + Mint New Identity
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {isInitialPassportsLoading ? (
                <SkeletonPassportCard />
              ) : IS_PROTOCOL_DEPLOYED && !isConnected ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-hairline bg-canvas/50 px-4 py-8 text-center">
                  <Wallet className="h-6 w-6 text-slate-500" />
                  <p className="mt-2.5 text-xs font-medium text-slate-200">
                    Connect wallet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Connect your wallet on QDay Aevum to view your minted
                    ERC-8004 identity passports.
                  </p>
                </div>
              ) : displayedPassports.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-hairline bg-canvas/50 px-4 py-8 text-center">
                  <Fingerprint className="h-6 w-6 text-ice-400" />
                  <p className="mt-2.5 text-xs font-medium text-slate-200">
                    No ERC-8004 passports minted yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Mint a Client, Freelancer, or AI Arbiter identity NFT to
                    participate in escrow workflows.
                  </p>
                  <Link
                    href="/identity"
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg border border-ice/35 bg-ice/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-ice-400 transition-colors hover:bg-ice/20"
                  >
                    <Fingerprint className="h-3.5 w-3.5" />
                    Mint Passport
                  </Link>
                </div>
              ) : (
                displayedPassports.map((passport) => (
                  <Link
                    key={passport.tokenId}
                    href="/identity"
                    className={`group block rounded-xl border border-hairline bg-elevated/55 p-4 transition-all duration-200 hover:bg-elevated ${
                      passport.isActiveArbiter
                        ? "hover:border-ice/45 hover:shadow-ice-glow"
                        : "hover:border-copper/45 hover:shadow-card-glow"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                            passport.isActiveArbiter
                              ? "border-ice/30 bg-ice/10"
                              : "border-copper/30 bg-copper/10"
                          }`}
                        >
                          <Fingerprint
                            className={`h-4 w-4 ${
                              passport.isActiveArbiter
                                ? "text-ice-400"
                                : "text-copper-400"
                            }`}
                          />
                        </div>
                        <div>
                          <div className="font-display text-sm font-semibold text-slate-100">
                            {passport.label}
                          </div>
                          <div className="font-mono text-[11px] tabular-nums text-slate-400">
                            ERC-8004 Token #{passport.tokenId}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
                          passport.isActiveArbiter
                            ? "border-ice/35 bg-ice/10 text-ice-400"
                            : "border-copper/30 bg-copper/15 text-copper-400"
                        }`}
                      >
                        {passport.badge}
                      </span>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-hairline/70 pt-3">
                      <span className="font-mono text-[10px] tracking-wider text-slate-400">
                        TRUST SCORE
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                          <div
                            style={{ width: `${passport.trustScore}%` }}
                            className={`h-full rounded-full ${
                              passport.isActiveArbiter
                                ? "bg-ice-400"
                                : "bg-copper"
                            }`}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-slate-100">
                          {passport.trustScore}/100
                        </span>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Live Arbitration Feed Card */}
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-50">
                Live Arbitration Feed
              </h2>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ice-400">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ice-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-ice-500" />
                </span>
                Real-Time
              </div>
            </div>

            {isInitialDisputesLoading ? (
              <div className="space-y-3 p-5">
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </div>
            ) : displayedArbitrationFeed.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-9 text-center">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10">
                  <ShieldCheck className="h-4 w-4 text-teal-400" />
                </div>
                <p className="mt-3 text-xs font-medium text-slate-200">
                  No on-chain disputes yet — all milestones settled cleanly
                </p>
                <Link
                  href="/disputes"
                  className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-ice-400 transition-colors hover:text-ice"
                >
                  Open Arbitration Tribunal
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <motion.div
                variants={containerStagger}
                initial="hidden"
                animate="show"
                className="space-y-3 p-5"
              >
                {displayedArbitrationFeed.map((event) => {
                  const iconConfig =
                    event.type === "approved"
                      ? {
                          Icon: CheckCircle2,
                          color: "text-copper-400",
                          bg: "bg-copper/10 border-copper/25",
                        }
                      : event.type === "disputed"
                      ? {
                          Icon: AlertTriangle,
                          color: "text-rose-400",
                          bg: "bg-rose-500/10 border-rose-500/25",
                        }
                      : {
                          Icon: ShieldCheck,
                          color: "text-ice-400",
                          bg: "bg-ice/10 border-ice/25",
                        };

                  const EventIcon = iconConfig.Icon;

                  return (
                    <motion.div
                      key={event.id}
                      variants={cardItem}
                      className="rounded-xl border border-hairline/80 bg-elevated/45 p-3.5 transition-colors hover:border-hairline hover:bg-elevated/75"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${iconConfig.bg}`}
                        >
                          <EventIcon className={`h-3.5 w-3.5 ${iconConfig.color}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-100">
                              {event.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-slate-500">
                              {event.timestamp}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {!IS_PROTOCOL_DEPLOYED && event.type === "approved" ? (
                              <>
                                Released{" "}
                                <span className="font-mono font-medium text-copper-400">
                                  +990.00 tUSD8
                                </span>{" "}
                                for #TRL-104 DeFi Vault Audit
                              </>
                            ) : (
                              event.detail
                            )}
                          </p>
                          <div className="mt-2">
                            {event.href ? (
                              <Link
                                href={event.href}
                                className="inline-flex items-center gap-1 rounded-md border border-hairline bg-canvas/70 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition-colors hover:border-ice/40 hover:text-ice-400"
                              >
                                View in Tribunal
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </Link>
                            ) : (
                              <a
                                href={explorerTxUrl(event.txHash)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-hairline bg-canvas/70 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-300 transition-colors hover:border-ice/40 hover:text-ice-400"
                              >
                                {shortenHash(event.txHash)}
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}

            {/* Bottom L2 Block / Aevum Testnet Bar */}
            <div className="flex items-center justify-between border-t border-hairline bg-canvas/50 px-5 py-3 font-mono text-[11px] tabular-nums text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">L2 Block</span>
                <span className="text-slate-200">
                  {typeof liveBlockNumber === "bigint"
                    ? `#${liveBlockNumber.toLocaleString()}`
                    : "Syncing..."}
                </span>
              </div>
              <span className="text-ice-400">Aevum Testnet (44005)</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
