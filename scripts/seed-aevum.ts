import fs from "node:fs/promises";
import path from "node:path";
import hre from "hardhat";
import {
  formatEther,
  getAddress,
  hexToString,
  parseEventLogs,
  stringToHex,
  type Address,
  type Hash,
} from "viem";

const AEVUM_CHAIN_ID = 44005;
const AEVUM_EXPLORER_TX_BASE = "https://explorer-test.qday.info/tx/";
const AEVUM_EXPLORER_ADDRESS_BASE = "https://explorer-test.qday.info/address/";
const AEVUM_EXPLORER_TOKEN_BASE = "https://explorer-test.qday.info/token/";
const ARBITER_ROLE = 2; // IIdentityRegistry.AgentRole.Arbiter
const TARGET_ARBITER_COUNT = 3;

interface DeploymentManifest {
  network: string;
  chainId: number;
  deployedAt: string;
  deployer: Address;
  treasury: Address;
  feeBps: number;
  clientReviewPeriod: number;
  votingPeriod: number;
  contracts: {
    tUSD8: Address;
    IdentityRegistry: Address;
    ReputationRegistry: Address;
    ValidationRegistry: Address;
    MilestoneEscrow: Address;
    ProjectManager: Address;
    DisputeResolution: Address;
  };
}

interface ArbiterProfileSpec {
  name: string;
  description: string;
  model: string;
  specialization: string;
  mcpEndpoint: string;
}

interface Erc8004RegistrationCard {
  type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1";
  name: string;
  description: string;
  role: "Arbiter";
  services: Array<{
    name: string;
    endpoint: string;
  }>;
  wallet: Address;
}

const CANONICAL_ARBITERS: readonly ArbiterProfileSpec[] = [
  {
    name: "AuditMind",
    description:
      "Quantitative code & benchmark auditor verifying deliverable acceptance tests, latency SLAs, and cryptographic correctness.",
    model: "trellis-auditmind-v1 (TEE/ML-DSA-65)",
    specialization: "benchmark-and-code-verification",
    mcpEndpoint: "https://arbiter.trellis.qday.network/mcp/auditmind",
  },
  {
    name: "LatticeJudge",
    description:
      "Strict post-quantum security & cross-architecture compliance arbiter enforcing full multi-target SLA adherence.",
    model: "trellis-latticejudge-v1 (TEE/ML-DSA-65)",
    specialization: "strict-pqc-compliance-sla",
    mcpEndpoint: "https://arbiter.trellis.qday.network/mcp/latticejudge",
  },
  {
    name: "Sentinel-7",
    description:
      "Deterministic tie-breaker arbiter performing cryptographic deliverable hash verification and holistic dispute adjudication.",
    model: "trellis-sentinel7-v1 (TEE/ML-DSA-65)",
    specialization: "cryptographic-integrity-tiebreaker",
    mcpEndpoint: "https://arbiter.trellis.qday.network/mcp/sentinel-7",
  },
];

function encodeRegistrationURI(profile: ArbiterProfileSpec, wallet: Address): string {
  const card: Erc8004RegistrationCard = {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: profile.name,
    description: profile.description,
    role: "Arbiter",
    services: [
      {
        name: "MCP",
        endpoint: profile.mcpEndpoint,
      },
    ],
    wallet,
  };
  const json = JSON.stringify(card);
  const base64 = Buffer.from(json, "utf-8").toString("base64");
  return `data:application/json;base64,${base64}`;
}

function decodeAgentNameFromURI(uri: string): string {
  const prefix = "data:application/json;base64,";
  if (!uri.startsWith(prefix)) {
    return "External-URI";
  }
  try {
    const raw = Buffer.from(uri.slice(prefix.length), "base64").toString("utf-8");
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "name" in parsed &&
      typeof (parsed as { name: unknown }).name === "string"
    ) {
      return (parsed as { name: string }).name;
    }
    return "Unnamed";
  } catch {
    return "Invalid-JSON";
  }
}

function decodeHexMetadata(hexValue: `0x${string}`): string {
  if (!hexValue || hexValue === "0x") {
    return "-";
  }
  try {
    return hexToString(hexValue);
  } catch {
    return hexValue;
  }
}

async function loadManifest(chainId: number): Promise<DeploymentManifest> {
  const fileName = chainId === AEVUM_CHAIN_ID ? "aevum.json" : "hardhat.json";
  const manifestPath = path.resolve(process.cwd(), "deployments", fileName);
  const raw = await fs.readFile(manifestPath, "utf-8");
  return JSON.parse(raw) as DeploymentManifest;
}

async function main(): Promise<void> {
  const { viem } = await hre.network.connect();
  const publicClient = await viem.getPublicClient();
  const walletClients = await viem.getWalletClients();

  const deployer = walletClients[0];
  if (!deployer) {
    throw new Error(
      "No deployer wallet client available. Ensure PRIVATE_KEY is configured in .env for live networks.",
    );
  }

  const chainId = await publicClient.getChainId();
  const isAevum = chainId === AEVUM_CHAIN_ID;
  const manifest = await loadManifest(chainId);
  const deployerAddress = getAddress(deployer.account.address);
  const balance = await publicClient.getBalance({ address: deployerAddress });

  const identityRegistry = await viem.getContractAt(
    "IdentityRegistry",
    manifest.contracts.IdentityRegistry,
    { client: { public: publicClient, wallet: deployer } },
  );

  console.log("========================================================================");
  console.log(`Trellis ERC-8004 AI Arbiter Seeder (${manifest.network}, chainId=${chainId})`);
  console.log("========================================================================");
  console.log(`Deployer         : ${deployerAddress}`);
  console.log(`Native Balance   : ${formatEther(balance)} native`);
  console.log(`IdentityRegistry : ${manifest.contracts.IdentityRegistry}`);
  console.log("------------------------------------------------------------------------");

  async function waitForTx(label: string, hash: Hash) {
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      throw new Error(`Transaction failed for ${label}: ${hash}`);
    }
    return receipt;
  }

  const initialActiveCount = await identityRegistry.read.getActiveArbiterCount();
  const existingArbiterIds = await identityRegistry.read.getActiveArbiters();

  const existingNames = new Set<string>();
  for (const agentId of existingArbiterIds) {
    const uri = await identityRegistry.read.tokenURI([agentId]);
    existingNames.add(decodeAgentNameFromURI(uri));
  }

  console.log(
    `Current Active Arbiters: ${initialActiveCount.toString()} / ${TARGET_ARBITER_COUNT}`,
  );

  if (Number(initialActiveCount) < TARGET_ARBITER_COUNT) {
    const needed = TARGET_ARBITER_COUNT - Number(initialActiveCount);
    const profilesToMint = CANONICAL_ARBITERS.filter((p) => !existingNames.has(p.name)).slice(
      0,
      needed,
    );

    // Fallback if non-canonical arbiters already occupy some slots
    while (profilesToMint.length < needed) {
      const idx = profilesToMint.length;
      profilesToMint.push(CANONICAL_ARBITERS[idx % CANONICAL_ARBITERS.length]);
    }

    console.log(`Minting ${profilesToMint.length} canonical ERC-8004 AI Arbiter(s)...`);
    console.log("------------------------------------------------------------------------");

    for (const profile of profilesToMint) {
      const agentURI = encodeRegistrationURI(profile, deployerAddress);
      const registerTx = await identityRegistry.write.register([agentURI, ARBITER_ROLE], {
        account: deployer.account,
      });
      const receipt = await waitForTx(`IdentityRegistry.register(${profile.name})`, registerTx);

      const logs = parseEventLogs({
        abi: identityRegistry.abi,
        logs: receipt.logs,
        eventName: "AgentRegistered",
      });
      const agentId =
        logs.length > 0 && logs[0].args.agentId !== undefined
          ? logs[0].args.agentId
          : await identityRegistry.read.totalAgents();

      const txSuffix = isAevum ? `  (${AEVUM_EXPLORER_TX_BASE}${registerTx})` : "";
      console.log(`[Minted]   Arbiter #${agentId.toString()} — ${profile.name}${txSuffix}`);

      const modelTx = await identityRegistry.write.setMetadata(
        [agentId, "model", stringToHex(profile.model)],
        { account: deployer.account },
      );
      await waitForTx(`setMetadata(${agentId.toString()}, "model")`, modelTx);

      const specTx = await identityRegistry.write.setMetadata(
        [agentId, "specialization", stringToHex(profile.specialization)],
        { account: deployer.account },
      );
      await waitForTx(`setMetadata(${agentId.toString()}, "specialization")`, specTx);

      console.log(
        `[Metadata] #${agentId.toString()} model="${profile.model}" specialization="${profile.specialization}"`,
      );
    }
  } else {
    console.log("Arbiter panel already meets minimum quorum (>= 3 active arbiters). Skipping mint.");
  }

  // Print final active arbiter roster
  const activeArbiters = await identityRegistry.read.getActiveArbiters();

  console.log("------------------------------------------------------------------------");
  console.log(`Active AI Arbiter Roster (${activeArbiters.length} total):`);
  console.log(
    `  ${"ID".padEnd(5)} ${"Name".padEnd(15)} ${"Specialization".padEnd(36)} ${"Owner".padEnd(44)}`,
  );
  console.log("  " + "-".repeat(102));

  for (const agentId of activeArbiters) {
    const [uri, owner, modelHex, specHex] = await Promise.all([
      identityRegistry.read.tokenURI([agentId]),
      identityRegistry.read.ownerOf([agentId]),
      identityRegistry.read.getMetadata([agentId, "model"]),
      identityRegistry.read.getMetadata([agentId, "specialization"]),
    ]);

    const name = decodeAgentNameFromURI(uri);
    const model = decodeHexMetadata(modelHex);
    const specialization = decodeHexMetadata(specHex);

    console.log(
      `  #${agentId.toString().padEnd(4)} ${name.padEnd(15)} ${specialization.padEnd(36)} ${owner}`,
    );
    if (isAevum) {
      console.log(
        `        Model   : ${model}`,
      );
      console.log(
        `        NFT     : ${AEVUM_EXPLORER_TOKEN_BASE}${manifest.contracts.IdentityRegistry}/instance/${agentId.toString()}`,
      );
      console.log(
        `        Owner   : ${AEVUM_EXPLORER_ADDRESS_BASE}${owner}`,
      );
    }
  }

  console.log("------------------------------------------------------------------------");
  console.log(
    "NOTE FOR TESTERS: DisputeResolution enforces a strict conflict-of-interest guard.",
  );
  console.log(
    "  Use a separate wallet (not the deployer above) as Client / Freelancer when",
  );
  console.log(
    "  creating projects and opening disputes so these 3 deployer-owned AI Arbiters",
  );
  console.log(
    "  are eligible to be selected and adjudicate the dispute panel.",
  );
  console.log("========================================================================");
}

main().catch((error: unknown) => {
  console.error("Seeder failed:", error);
  process.exitCode = 1;
});
