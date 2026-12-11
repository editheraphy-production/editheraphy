import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  transpilePackages: [
    "@tbc/support-chat",
    "@tbc/admin-auth",
    "@tbc/rate-limit",
    "@tbc/crm",
    "@tbc/ai",
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
