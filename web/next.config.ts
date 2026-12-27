import dotenv from "dotenv";
import type { NextConfig } from "next";

// Share the project's root .env with the CLI. Hosting providers set these directly.
dotenv.config({ path: "../.env", quiet: true });

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
