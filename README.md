# Trellis

> **Quantum-safe stablecoin milestone escrow and AI-arbitration protocol on QDay Aevum — protecting freelancers, clients, and autonomous AI agents with verifiable upfront `tUSD8` funding, portable ERC-8004 reputation, and 2-of-3 dispute resolution at a 1% fee.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-trellis--flax--nine.vercel.app-EA7A3D?style=flat-square)](https://trellis-flax-nine.vercel.app)
[![CI](https://github.com/PyLaizer/Trellis/actions/workflows/ci.yml/badge.svg)](https://github.com/PyLaizer/Trellis/actions/workflows/ci.yml)
[![QDay Aevum Testnet](https://img.shields.io/badge/QDay%20Aevum%20Testnet-Chain%20ID%2044005-38BDF8?style=flat-square)](https://explorer-test.qday.info)
[![ERC-8004](https://img.shields.io/badge/Standard-ERC--8004%20Trustless%20Agents-EA7A3D?style=flat-square)](https://eips.ethereum.org/EIPS/eip-8004)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24%20(OpenZeppelin%20v5)-10141E?style=flat-square)](https://soliditylang.org/)
[![Tests](https://img.shields.io/badge/Tests-82%2F82%20Passing-2DD4BF?style=flat-square)](#running-the-test-suite)

**Live App (QDay Aevum Testnet):** [https://trellis-flax-nine.vercel.app](https://trellis-flax-nine.vercel.app)

---

## The Problem

The global freelance economy ($1.5T+) and the emerging AI-agent commerce layer face three structural trust failures:

1. **Escrow & Counterparty Fraud:** Freelancers routinely face unpaid deliverables or fraudulent off-platform "escrow" sites, while clients face ghosted milestones and unverified portfolios.
2. **Extractive Fees & Opaque Arbitration:** Centralized platforms charge **20–30% fees**, delay cross-border payouts by 5–7 days, lock reputation inside walled gardens, and run black-box dispute resolution.
3. **Post-Quantum Vulnerability:** Long-lived on-chain agreements and reputation histories on legacy ECDSA blockchains face existential cryptographic risk from future quantum computers ("Q-Day").

---

## The Solution: Trellis on QDay Aevum

Trellis combines **upfront staged `tUSD8` escrow** with all three **ERC-8004 ("Trustless Agents")** registries on QDay's post-quantum EVM Layer 2 (**Aevum Testnet**):

- **Verifiable Upfront Escrow (`MilestoneEscrow` + `ProjectManager`):** Clients lock 100% of milestone budgets in `tUSD8` on project creation, with the **1% protocol fee snapshotted** at funding time (0% fee on client refunds). Freelancers verify real locked funds on-chain before starting work.
- **Portable ERC-8004 Identity (`IdentityRegistry`):** Clients, Freelancers, and AI Arbiter agents mint ERC-721 identity passports linked to `eip-8004#registration-v1` Agent Cards (`data:application/json;base64,...` or IPFS/HTTPS). One wallet can hold multiple identities across roles.
- **2-of-3 AI Arbiter Dispute Resolution (`DisputeResolution` + `ValidationRegistry`):** Disputed (or overdue/abandoned) milestones are assigned to a conflict-free panel of **3 active ERC-8004 AI Arbiters**. Each arbiter submits a verdict, reasoning hash, and opaque zkML/TEE attestation proof into `ValidationRegistry`. Reaching **2-of-3 quorum** settles escrow atomically.
- **Sybil-Resistant Reputation (`ReputationRegistry`):** Ratings (0–100) are strictly gated to `ProjectManager` and `DisputeResolution` with self-feedback guards. Counterparties rate each other per settled milestone; AI arbiters are automatically scored (**100** for majority consensus, **25** for dissent).

---

## Live QDay Aevum Testnet Deployment (`Chain ID: 44005`)

All 6 Trellis contracts are deployed, role-wired (least privilege verified), and seeded with 3 active ERC-8004 AI Arbiters (`AuditMind #1`, `LatticeJudge #2`, `Sentinel-7 #3`) on **QDay Aevum Testnet**:

| Contract | Address | Aevum Explorer |
|---|---|---|
| **`tUSD8` (Test Stablecoin, 6 decimals)** | `0x456569838f1d43009A91ebA4263147Afd7233483` | [Explorer](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |
| **`IdentityRegistry` (ERC-8004)** | `0x9e087125E5323A6D33537B7EC25C5E1EA6D8502F` | [Explorer](https://explorer-test.qday.info/address/0x9e087125E5323A6D33537B7EC25C5E1EA6D8502F) |
| **`ReputationRegistry` (ERC-8004)** | `0x7468080F6C5D30520941cf5B920360996FA0C024` | [Explorer](https://explorer-test.qday.info/address/0x7468080F6C5D30520941cf5B920360996FA0C024) |
| **`ValidationRegistry` (ERC-8004)** | `0x8e49fDb0e3e8C208C21421906f3091a52441E1E3` | [Explorer](https://explorer-test.qday.info/address/0x8e49fDb0e3e8C208C21421906f3091a52441E1E3) |
| **`MilestoneEscrow`** | `0x08c11703F8fe0Cc4ee1c514C390b454E08a9263A` | [Explorer](https://explorer-test.qday.info/address/0x08c11703F8fe0Cc4ee1c514C390b454E08a9263A) |
| **`ProjectManager`** | `0x890Aea54AeF62baa8b846ED66444a7e70d5AAa96` | [Explorer](https://explorer-test.qday.info/address/0x890Aea54AeF62baa8b846ED66444a7e70d5AAa96) |
| **`DisputeResolution`** | `0x413c87AC63244CBa857cdFae8d63fa5651dAAFA3` | [Explorer](https://explorer-test.qday.info/address/0x413c87AC63244CBa857cdFae8d63fa5651dAAFA3) |

- **Network:** QDay Aevum Testnet (`Chain ID: 44005` / `0xABE5`)
- **RPC:** `https://rpc-test.qday.info`
- **Faucet (`tQDAY` & `tUSD8`):** [faucet.qday.info/en](https://faucet.qday.info/en)
- **Deployment Manifest:** [`deployments/aevum.json`](./deployments/aevum.json)

---

## Core Workflows

1. **Identity (`/identity`):** Mint ERC-8004 passports (`Client`, `Freelancer`, `AI Arbiter`), auto-encode ERC-8004 JSON Agent Cards, toggle active arbitration pool status, and store key-value metadata.
2. **Escrow Marketplace & Builder (`/projects`):** Approve `tUSD8` and lock 100% of staged milestone budgets upfront (Open Marketplace or Direct Hire), accept open projects, or cancel unaccepted projects for a 100% (0%-fee) refund.
3. **Milestone Workspace (`/projects/[id]`):** Submit deliverable URIs + `keccak256` integrity hashes, approve & release `tUSD8` (99% Freelancer / 1% Treasury), escalate disputes, and rate counterparties.
4. **AI Arbitration Tribunal (`/disputes`):** Compare deliverables vs. dispute evidence, monitor live 2-of-3 quorum consensus & voting countdowns, inspect `ValidationRegistry` zkML/TEE proofs, cast arbiter verdicts, or finalize expired disputes.
5. **Reputation & Proof Explorer (`/reputation`):** Explore Sybil-resistant ERC-8004 leaderboards, paginated feedback feeds (`milestone` / `arbiter`), and export `.json` validation proof audit bundles.
6. **Autonomous AI Arbiter Agent (`scripts/ai-arbiter-agent.ts`):** Standalone TypeScript ERC-8004 agent that evaluates disputes, generates `ML-DSA-65/TEE-v1` attestation envelopes, and casts on-chain votes.

For deep technical architecture, state machines, and security mitigations, see **[`ARCHITECTURE.md`](./ARCHITECTURE.md)**.

---

## Quick Start

### Option 1: One-Command Docker Launch (Recommended for Demo)

```bash
docker compose up --build
```
Open **[http://localhost:3000](http://localhost:3000)** — pre-configured for live **QDay Aevum Testnet (`44005`)**.

### Option 2: Local Development

```bash
# 1. Install smart contract & script dependencies
npm install

# 2. Run the full 82-test Hardhat 3 + viem suite (unit + E2E integration)
npm test

# 3. Run the autonomous 3-arbiter AI consensus E2E demo in terminal
npm run arbiter:demo

# 4. Install and start the Next.js 15 frontend (Turbopack)
cd frontend
npm install
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** and connect MetaMask or Rabby to **QDay Aevum Testnet (`44005`)**.

### Option 3: Deploy / Interact on QDay Aevum Testnet

```bash
cp .env.example .env
# Add your testnet PRIVATE_KEY (0x-prefixed) to .env

npm run deploy:aevum   # Deploy all 6 contracts & wire roles
npm run export-abis    # Sync ABIs + deployments/aevum.json to frontend
npm run seed:aevum     # Seed 3 active AI Arbiters on Aevum
npm run arbiter:aevum  # Poll & vote on open Aevum disputes assigned to wallet
```

---

## Running the Test Suite

```bash
npm test
```

**82 / 82 passing tests** covering:
- `test/registries/IdentityRegistry.test.ts` (16 tests)
- `test/registries/ReputationRegistry.test.ts` (9 tests)
- `test/registries/ValidationRegistry.test.ts` (11 tests)
- `test/core/MilestoneEscrow.test.ts` (18 tests)
- `test/core/ProjectManager.test.ts` (9 tests)
- `test/core/DisputeResolution.test.ts` (16 tests)
- `test/integration/TrellisE2E.test.ts` (3 full production-wired E2E scenarios, including 3-milestone lifecycle & malicious-arbiter anti-brick verification)

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Blockchain** | QDay Aevum Testnet (`Chain ID: 44005`), `tUSD8` ERC-20 (6 decimals), **ERC-8004** |
| **Smart Contracts** | Solidity `0.8.24` (`cancun` EVM, `viaIR`), OpenZeppelin Contracts v5.6 (`ERC721URIStorage`, `AccessControl`, `SafeERC20`, `ReentrancyGuard`) |
| **Contract Tooling** | Hardhat 3 (`3.22.0`), `@nomicfoundation/hardhat-toolbox-viem`, `viem`, `node:test` |
| **Frontend** | Next.js 15 (App Router, Turbopack, standalone Docker), React 19, TypeScript (strict), Tailwind CSS v3.4, Framer Motion |
| **Web3 Client** | `wagmi` v2, `viem` v2, `@rainbow-me/rainbowkit` v2, `@tanstack/react-query` |
| **DevOps** | Docker (multi-stage Node 22 Alpine), Git & GitHub |

---

## Repository Structure

```text
├── contracts/
│   ├── interfaces/        # IIdentityRegistry, IReputationRegistry, IValidationRegistry,
│   │                      # IMilestoneEscrow, IProjectManager, IDisputeResolution
│   ├── registries/        # ERC-8004 Identity, Reputation, and Validation registries
│   ├── core/              # MilestoneEscrow, ProjectManager, DisputeResolution
│   └── mocks/             # MockTUSD8 (local testing only)
├── test/                  # 82 Hardhat 3 + viem unit & E2E integration tests
├── scripts/               # deploy.ts, export-abis.ts, seed-aevum.ts, ai-arbiter-agent.ts
├── deployments/           # aevum.json (live QDay Aevum Testnet manifest)
├── frontend/              # Next.js 15 Copper & Ice dApp + production Dockerfile
├── ARCHITECTURE.md        # System diagrams, role matrix, and security design
├── DEMO_SCRIPT.md         # 4-minute hackathon pitch & live walkthrough script
├── DECISIONS.md           # Full engineering decision log
└── PROGRESS.md            # Stage-by-stage build tracker
```

---

## License

MIT
