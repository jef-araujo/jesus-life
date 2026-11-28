import type { NextConfig } from "next";
import { siteBasePath } from "./lib/base-path";

const basePath = siteBasePath();

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath,
  trailingSlash: basePath.length > 0,
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
};

export default nextConfig;
