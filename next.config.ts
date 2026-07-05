import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@neondatabase/neon-js",
    "@neondatabase/auth",
    "@neondatabase/auth-ui",
  ],
};

export default nextConfig;
