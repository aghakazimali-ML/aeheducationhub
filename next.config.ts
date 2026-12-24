import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/admin-login", destination: "/teacher-login", permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
