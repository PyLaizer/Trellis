import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  injectedWallet,
  metaMaskWallet,
  rabbyWallet,
  rainbowWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http } from "wagmi";
import { AEVUM_RPC_URL, aevumTestnet } from "@/lib/chains";

const projectId =
  process.env.NEXT_PUBLIC_WC_PROJECT_ID || "trellis-qday-aevum-demo";

const connectors = connectorsForWallets(
  [
    {
      groupName: "Recommended",
      wallets: [injectedWallet, metaMaskWallet, rabbyWallet, rainbowWallet],
    },
  ],
  {
    appName: "Trellis Protocol",
    projectId,
  }
);

export const wagmiConfig = createConfig({
  connectors,
  chains: [aevumTestnet],
  transports: {
    [aevumTestnet.id]: http(AEVUM_RPC_URL, { batch: { wait: 20 } }),
  },
  ssr: true,
});
