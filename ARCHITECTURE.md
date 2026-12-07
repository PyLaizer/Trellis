# Trellis — System Architecture & Security Design

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend & Agents (Off-Chain)"]
        UI["Next.js 15 dApp (Copper & Ice)\nwagmi v2 + viem + RainbowKit"]
        AGENT["Autonomous AI Arbiter Agent\n(scripts/ai-arbiter-agent.ts)"]
        CARDS["ERC-8004 Agent Cards\n(data:application/json;base64 / IPFS)"]
    end

    subgraph Aevum["QDay Aevum Testnet (Chain ID: 44005)"]
        subgraph ERC8004["ERC-8004 Registries"]
            IR["IdentityRegistry\n(ERC-721URIStorage + O(1) Arbiter Pool)"]
            RR["ReputationRegistry\n(0–100 Payment-Gated Feedback)"]
            VR["ValidationRegistry\n(zkML / TEE Proof Anchors)"]
        end

        subgraph Core["Escrow & Arbitration Core"]
            PM["ProjectManager\n(Lifecycle & State Machine)"]
            ME["MilestoneEscrow\n(SafeERC20 tUSD8 Vault)"]
            DR["DisputeResolution\n(3-Arbiter 2-of-3 Consensus)"]
            TUSD8["tUSD8 Stablecoin\n(ERC-20, 6 decimals)"]
        end
    end

    UI -->|"Register / Manage Passports"| IR
    UI -->|"Approve tUSD8"| TUSD8
    UI -->|"Create / Accept / Submit / Approve / Rate"| PM
    UI -->|"Open Dispute / Cast Verdict"| DR
    AGENT -->|"Poll Open Disputes & castVote()"| DR
    IR -.->|"tokenURI"| CARDS

    PM -->|"Verify Role & Ownership"| IR
    PM -->|"Lock / Release (99%/1%) / Refund (100%)"| ME
    ME <-->|"SafeERC20 Transfers"| TUSD8
    PM -->|"Bilateral Milestone Ratings"| RR

    DR -->|"Select 3 Conflict-Free Arbiters"| IR
    DR -->|"markMilestoneDisputed / resolveDisputedMilestone"| PM
    DR -->|"requestValidation / submitValidation"| VR
    DR -->|"Auto-Score Arbiters (100 / 25, try/catch)"| RR
```

---

## 2. End-to-End Milestone & Dispute Sequence

```mermaid
sequenceDiagram
    participant C as Client (ERC-8004 #1)
    participant F as Freelancer (ERC-8004 #2)
    participant PM as ProjectManager
    participant ME as MilestoneEscrow
    participant DR as DisputeResolution
    participant A as 3 AI Arbiters (ERC-8004)
    participant VR as ValidationRegistry
    participant RR as ReputationRegistry

    C->>ME: tUSD8.approve(MilestoneEscrow, totalBudget)
    C->>PM: createProject(milestones[])
    PM->>ME: fundProjectMilestones() [locks 100% tUSD8, snapshots feeBps=100]
    F->>PM: acceptProject(projectId, freelancerAgentId)

    Note over F,PM: Happy Path (Milestone 0)
    F->>PM: submitDeliverable(URI, keccak256)
    C->>PM: approveMilestone()
    PM->>ME: releaseMilestone() [99% -> Freelancer, 1% -> Treasury]
    C->>PM: rateCounterparty(95)
    PM->>RR: giveFeedback(freelancerId, 95, "milestone")

    Note over C,RR: Disputed Path (Milestone 1)
    F->>PM: submitDeliverable(URI, keccak256)
    C->>DR: openDispute(evidenceHash, evidenceURI)
    DR->>PM: markMilestoneDisputed()
    DR->>VR: requestValidation() x3 [3 conflict-free arbiters]
    A->>DR: castVote(ruling, reasoningHash, proofURI, teeProof)
    DR->>VR: submitValidation() [records proof on-chain]
    Note over DR: 2-of-3 Quorum Reached!
    DR->>PM: resolveDisputedMilestone(releaseToFreelancer)
    PM->>ME: releaseMilestone() OR refundMilestone() [0% fee on refund]
    DR->>RR: giveFeedback(arbiterId, 100 or 25, "arbiter") [try/catch protected]
```

---

## 3. AccessControl Least-Privilege Role Matrix

| Contract | Role | Granted To | Purpose |
|---|---|---|---|
| `IdentityRegistry` | Permissionless ERC-721 | Any wallet | Mint multiple Client, Freelancer, or AI Arbiter passports; owner/operator controls URI, active flag, metadata |
| `ReputationRegistry` | `REPORTER_ROLE` | `ProjectManager`, `DisputeResolution` | Strictly payment-gated feedback; blocks external spam and self-feedback |
| `ValidationRegistry` | `REQUESTER_ROLE` | `DisputeResolution` | Opens validation requests; verdicts accepted from original requester or assigned arbiter owner/operator |
| `MilestoneEscrow` | `PROJECT_MANAGER_ROLE` | `ProjectManager` **only** | Single state-machine authority (`DISPUTE_RESOLVER_ROLE` intentionally **not** granted on `MilestoneEscrow`) |
| `ProjectManager` | `DISPUTE_RESOLVER_ROLE` | `DisputeResolution` | Transitions milestones `Submitted`/`Overdue Pending` → `Disputed` → `ResolvedRelease`/`ResolvedRefund` |

---

## 4. Security Mitigations (Verified via Internal Security Audits & 82 Tests)

1. **Anti-Ghosting Overdue Recovery:** If a Freelancer accepts a project and ghosts without submitting a deliverable, the Client can dispute any `Pending` milestone once `block.timestamp > milestone.dueDate`, preventing permanent fund lock.
2. **Snapshotted Protocol Fee (`EscrowRecord.feeBps`):** `feeBps` is snapshotted per milestone at funding time (packed into the same storage slot with `payer` and `status` at zero extra gas), preventing retroactive fee hikes on active projects.
3. **Anti-Brick Non-Blocking Arbiter Reputation (`try/catch`):** In `DisputeResolution._finalizeDispute`, `ReputationRegistry.giveFeedback` is wrapped in `try/catch` (emitting `ArbiterFeedbackSkipped` on failure) so a malicious arbiter approving `DisputeResolution` on their NFT can never brick escrow settlement.
4. **Conflict-of-Interest & Self-Hiring Prevention:**
   - `ProjectManager` checks `ownerOf` AND `isAuthorized` so wallets/operators owning both Client and Freelancer NFTs cannot self-hire or farm reputation.
   - `DisputeResolution` excludes any active arbiter owned or operated by the project's Client or Freelancer.
5. **Reentrancy & Token Safety:** All fund-moving functions inherit OpenZeppelin v5 `ReentrancyGuard`, follow Checks-Effects-Interactions (CEI), and use `SafeERC20`.
6. **Direct-Submission Liveness (ValidationRegistry M-2):** Before calling `ValidationRegistry.submitValidation` during `castVote`, `DisputeResolution` checks `status == Pending` so an arbiter who submitted directly to `ValidationRegistry` cannot break quorum settlement.
7. **Deadline Fallback:** `castVote` enforces `block.timestamp <= votingDeadline`, and anyone can call `finalizeExpiredDispute` after the deadline (majority wins; ties default to `RefundToClient` so funds are never stranded).
