import path from "node:path";
import type { NextConfig } from "next";

const emptyStubRelative = "./src/lib/emptyModule.ts";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname),
  turbopack: {
    resolveAlias: {
      "pino-pretty": emptyStubRelative,
      lokijs: emptyStubRelative,
      encoding: emptyStubRelative,
      "@react-native-async-storage/async-storage": emptyStubRelative,
      "@coinbase/cdp-sdk": emptyStubRelative,
      "@x402/core/client": emptyStubRelative,
      "@x402/evm": emptyStubRelative,
      "@x402/evm/upto/client": emptyStubRelative,
      "@x402/evm/exact/client": emptyStubRelative,
      "@x402/svm/exact/client": emptyStubRelative,
    },
  },
  webpack: (config) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");
    config.output = {
      ...config.output,
      chunkLoadTimeout: 300_000,
    };
    config.resolve.alias = {
      ...config.resolve.alias,
      "@coinbase/cdp-sdk": false,
      "@x402/core/client": false,
      "@x402/evm": false,
      "@x402/evm/upto/client": false,
      "@x402/evm/exact/client": false,
      "@x402/svm/exact/client": false,
    };
    config.resolve.fallback = {
      ...config.resolve.fallback,
      "@react-native-async-storage/async-storage": false,
    };
    return config;
  },
};

export default nextConfig;
