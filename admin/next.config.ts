import type { NextConfig } from "next";

// Backend stores locally-uploaded files as relative paths ("/uploads/profile/x.jpg"). On the admin domain that path
// does not exist (404), so proxy it to the API server, which serves the files. Baked in at build time.
const apiBase = (process.env.NEXT_PUBLIC_BASE_URL || "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return apiBase ? [{ source: "/uploads/:path*", destination: `${apiBase}/uploads/:path*` }] : [];
  },
  images: {
    remotePatterns: [
      // Uploaded files (Firebase Storage)
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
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
