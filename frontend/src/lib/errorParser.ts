interface ErrorLike {
  name?: unknown;
  code?: unknown;
  message?: unknown;
  shortMessage?: unknown;
  details?: unknown;
  reason?: unknown;
  metaMessages?: unknown;
  cause?: unknown;
  data?: {
    errorName?: unknown;
    message?: unknown;
  };
}

const CUSTOM_ERROR_MAP: readonly {
  readonly patterns: readonly string[];
  readonly message: string;
}[] = [
  {
    patterns: ["SelfHiringNotAllowed"],
    message:
      "You cannot hire or accept your own project (same wallet or owner).",
  },
  {
    patterns: ["NotTargetFreelancer"],
    message:
      "This direct-hire project is reserved for a different Freelancer Agent ID.",
  },
  {
    patterns: ["InvalidAgentRoleOrInactive"],
    message:
      "The selected ERC-8004 passport is inactive or has the wrong role.",
  },
  {
    patterns: ["UnauthorizedAgentOperator", "UnauthorizedAgent"],
    message:
      "Your connected wallet is not authorized to operate this ERC-8004 passport.",
  },
  {
    patterns: ["UnauthorizedParticipant"],
    message:
      "Only the project's Client or Freelancer can perform this action.",
  },
  {
    patterns: ["InvalidProjectStatus", "ProjectNotActive"],
    message:
      "This project is no longer in the required status for this action.",
  },
  {
    patterns: ["InvalidMilestoneStatus", "MilestoneNotDisputable"],
    message: "This milestone is not in a valid state for this action.",
  },
  {
    patterns: ["InsufficientArbiters"],
    message:
      "At least 3 conflict-free active AI Arbiters are required to open a dispute. Use a separate wallet from the arbiter owner.",
  },
  {
    patterns: ["ReviewPeriodNotElapsed"],
    message:
      "The client review window has not elapsed yet before the freelancer can escalate.",
  },
  {
    patterns: ["VotingPeriodExpired"],
    message:
      "The voting deadline for this dispute has passed. Use Finalize Expired instead.",
  },
  {
    patterns: ["VotingPeriodNotExpired"],
    message: "The voting deadline has not passed yet.",
  },
  {
    patterns: ["ArbiterAlreadyVoted"],
    message: "This arbiter has already cast a verdict on this dispute.",
  },
  {
    patterns: ["ArbiterNotAssigned"],
    message:
      "This arbiter is not assigned to the 3-arbiter panel for this dispute.",
  },
  {
    patterns: ["SelfFeedbackNotAllowed"],
    message: "Self-feedback is blocked by ERC-8004 ReputationRegistry.",
  },
  {
    patterns: ["DuplicateFeedback"],
    message: "You have already submitted feedback for this milestone.",
  },
  {
    patterns: ["EscrowNotLocked", "AlreadyFunded"],
    message: "Milestone escrow state does not allow this operation.",
  },
  {
    patterns: ["EmptyURI", "EmptyEvidenceHash", "EmptyReasoningHash"],
    message: "A required URI or keccak256 hash cannot be empty.",
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function collectErrorStrings(error: unknown, depth = 0): string[] {
  if (depth > 5 || error == null) return [];
  if (typeof error === "string") return [error];
  if (!isRecord(error)) return [];

  const err = error as ErrorLike;
  const parts: string[] = [];

  if (typeof err.shortMessage === "string") parts.push(err.shortMessage);
  if (typeof err.reason === "string") parts.push(err.reason);
  if (typeof err.details === "string") parts.push(err.details);
  if (typeof err.message === "string") parts.push(err.message);
  if (typeof err.name === "string") parts.push(err.name);
  if (typeof err.code === "string" || typeof err.code === "number") {
    parts.push(String(err.code));
  }

  if (Array.isArray(err.metaMessages)) {
    for (const item of err.metaMessages) {
      if (typeof item === "string") parts.push(item);
    }
  }

  if (isRecord(err.data)) {
    if (typeof err.data.errorName === "string") parts.push(err.data.errorName);
    if (typeof err.data.message === "string") parts.push(err.data.message);
  }

  if (err.cause !== undefined && err.cause !== error) {
    parts.push(...collectErrorStrings(err.cause, depth + 1));
  }

  return parts;
}

function extractFirstCleanLine(text: string): string {
  const firstLine =
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? "";

  // Strip trailing viem/calldata dumps or long hex blobs
  const cleaned = firstLine
    .replace(/\s*Request Arguments:.*$/i, "")
    .replace(/\s*Contract Call:.*$/i, "")
    .replace(/\s*Raw Call Arguments:.*$/i, "")
    .replace(/\s*Version:\s*viem@.*$/i, "")
    .replace(/0x[0-9a-fA-F]{40,}/g, "[hex]")
    .trim();

  if (cleaned.length <= 140) return cleaned;
  return `${cleaned.slice(0, 137).trimEnd()}...`;
}

/**
 * Extracts a clean, human-readable message from viem / wagmi / MetaMask /
 * Solidity custom errors without ever leaking raw hex or calldata walls.
 */
export function parseWeb3Error(error: unknown): string {
  const collected = collectErrorStrings(error);
  const haystack = collected.join(" \n ");
  const lower = haystack.toLowerCase();

  // 1. Wallet rejection
  if (
    lower.includes("user rejected") ||
    lower.includes("user denied") ||
    haystack.includes("ACTION_REJECTED") ||
    (isRecord(error) && (error as ErrorLike).code === 4001)
  ) {
    return "Transaction cancelled in wallet.";
  }

  // 2. Insufficient native gas (tQDAY)
  if (
    lower.includes("insufficient funds for gas") ||
    lower.includes("insufficient funds for intrinsic")
  ) {
    return "Insufficient tQDAY balance for gas. Claim free tQDAY at faucet.qday.info/en.";
  }

  // 3. ERC-20 allowance / balance errors (tUSD8)
  if (
    haystack.includes("ERC20InsufficientAllowance") ||
    haystack.includes("ERC20InsufficientBalance") ||
    lower.includes("transfer amount exceeds balance") ||
    lower.includes("insufficient allowance")
  ) {
    return "Insufficient tUSD8 allowance or balance. Approve tUSD8 or claim test tokens from the QDay faucet.";
  }

  // 4. Trellis Solidity custom errors
  for (const entry of CUSTOM_ERROR_MAP) {
    if (entry.patterns.some((pattern) => haystack.includes(pattern))) {
      return entry.message;
    }
  }

  // 5. Graceful fallback to shortMessage or first 140 chars of message
  if (isRecord(error)) {
    const err = error as ErrorLike;
    if (typeof err.shortMessage === "string" && err.shortMessage.trim()) {
      const clean = extractFirstCleanLine(err.shortMessage);
      if (clean) return clean;
    }
    if (typeof err.message === "string" && err.message.trim()) {
      const clean = extractFirstCleanLine(err.message);
      if (clean) return clean;
    }
  }

  if (typeof error === "string" && error.trim()) {
    const clean = extractFirstCleanLine(error);
    if (clean) return clean;
  }

  return "Transaction failed on QDay Aevum Testnet. Please try again.";
}
