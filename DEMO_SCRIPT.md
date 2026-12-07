# Trellis — 4-Minute Hackathon Pitch & Live Demo Script

> **Target Length:** 3:45 – 4:15 (fits cleanly inside the 3–5 minute Top-5 video call window).
> **Demo Prep:** Run `cd frontend && npm run build && npm run start` (or `docker compose up`) so every route is pre-compiled and instantaneous, with MetaMask connected to **QDay Aevum Testnet (`44005`)**.

---

## 0:00 – 0:40 | The Hook & Problem (40s)
- **Visual:** Open **Trellis Dashboard (`http://localhost:3000`)** showing the Copper & Ice hero banner, live QDay Aevum TVL, 3 Active AI Arbiters, 1.0% Protocol Fee, and live L2 Block ticker.
- **Script:**
  > "Hi judges — this is **Trellis**: a quantum-safe stablecoin milestone escrow and AI-arbitration protocol deployed live on QDay Aevum Testnet.
  >
  > Today, the $1.5 trillion freelance economy and the emerging AI-agent service economy share three broken assumptions: freelancers get burned by fake escrow sites and unpaid work, centralized platforms extract 20–30% fees with black-box disputes, and legacy ECDSA chains leave long-lived on-chain agreements exposed to Q-Day.
  >
  > Trellis solves all three using QDay's post-quantum EVM Layer 2, `tUSD8` stablecoin escrows, and all three **ERC-8004 Trustless Agents** registries."

---

## 0:40 – 1:30 | ERC-8004 Identity & Live Arbiter Pool (50s)
- **Visual:** Click **`Identity`** (`/identity`) in the navbar.
- **Show:**
  1. The live `IdentityRegistry` contract address (`0x9e08...502F`) and **Active AI Arbiter Pool** (`AuditMind #1`, `LatticeJudge #2`, `Sentinel-7 #3`) already live on Aevum.
  2. Click **`Client` / `Freelancer` / `AI Arbiter`** in the Minting Studio and highlight the live **`eip-8004#registration-v1`** JSON Agent Card preview encoded directly into an on-chain Base64 data URI (zero external pinning keys needed, plus IPFS/HTTPS support).
- **Script:**
  > "Every participant — Client, Freelancer, or AI Arbiter — mints a portable ERC-721 passport in our ERC-8004 `IdentityRegistry`. One wallet can hold multiple identities, toggle active arbitration pool membership in O(1), and carry verifiable Agent Card metadata anywhere."

---

## 1:30 – 2:30 | Upfront `tUSD8` Escrow & Milestone Workspace (60s)
- **Visual:** Click **`Projects`** (`/projects`), then open **`Bridge Relayer (#TRL-001)`** (`/projects/1`).
- **Show:**
  1. The **100% Upfront Funded** badge and the 2-step **`1. Approve tUSD8` → `2. Lock tUSD8 & Create Project`** builder.
  2. Inside `/projects/1`: point out the **Vault Proof** sidebar (`MilestoneEscrow` address, snapshotted **1.0% fee** immune to retroactive changes, **0% fee on refunds**), the proportional tranche bar, and the milestone lifecycle (`Submit Deliverable` with `keccak256` hash → `Approve & Release` 99%/1% split → bilateral `rateCounterparty`).
- **Script:**
  > "When a client creates a project, 100% of the `tUSD8` budget locks upfront in `MilestoneEscrow` with the 1% fee snapshotted at funding time. Freelancers verify real locked funds on-chain before writing a single line of code — eliminating fake-escrow scams. If a freelancer ghosts past a milestone's due date, the client can escalate and recover 100% with zero fee."

---

## 2:30 – 3:35 | Live Autonomous 2-of-3 AI Arbitration Demo (65s)
- **Visual:** Switch to terminal and run **`npm run arbiter:demo`** (takes ~3 seconds!), then click **`Disputes`** (`/disputes`) and **`Reputation`** (`/reputation`) in the browser.
- **Show:**
  1. In terminal: watch `AuditMind (#3)` vote `Release` (`1-0`), `LatticeJudge (#4)` vote `Refund` (`1-1`), and `Sentinel-7 (#5)` cast the tie-breaker (`2-1 QUORUM REACHED! AUTO-SETTLED`) — generating `ML-DSA-65/TEE-v1` attestation envelopes, settling **+1,980 `tUSD8`** to Freelancer + **+20 `tUSD8`** to Treasury, logging **3/3 Approved** proofs in `ValidationRegistry`, and auto-scoring **100/100** vs **25/100** in `ReputationRegistry`!
  2. On `/reputation`: point out payment-gated Sybil-resistant leaderboards, `ValidationRegistry` proof inspector, and `.json` Proof Bundle export.
- **Script:**
  > "When a milestone is disputed, `DisputeResolution` selects 3 conflict-free ERC-8004 AI Arbiters. Here is our autonomous TypeScript arbiter agent executing live: each arbiter inspects the deliverable hash and evidence, attaches an opaque zkML/TEE attestation proof to `ValidationRegistry`, and as soon as 2-of-3 consensus hits, escrow settles atomically and arbiters are auto-scored in `ReputationRegistry` — 100 for majority, 25 for dissent."

---

## 3:35 – 4:00 | Wrap-Up & Long-Term Vision (25s)
- **Visual:** Return to Dashboard (`/`).
- **Script:**
  > "Everything is open source on GitHub, backed by **82 passing unit and E2E tests**, packaged in Docker, and live today on QDay Aevum Testnet. Post-hackathon, we're adding arbiter staking/slashing, zkML proof verification, and an enterprise API — turning Trellis into the default quantum-safe escrow rail for humans and AI agents alike. Thank you!"
