import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "http",
        hostname: "192.168.1.29",
    },
    {
      protocol: "https",
      hostname: "example.com",
    },
    {
      protocol: "https",
      hostname: "cdn.example.com",
    },
    {
      protocol: "https",
      hostname: "miniios3.aaademosites.com",
    },
  ],
},
};

export default nextConfig;
