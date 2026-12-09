import type { NextConfig } from "next";

// The Lovable app was renamed: visual-vanguard-flow.lovable.app now returns "Project not found".
const LOVABLE_BASE = "https://matzav-tzvira.lovable.app";

const lovablePaths = [
  "/compound-interest",
  "/pension",
  "/study-fund",
  "/keren-morot",
  "/management-fees",
  "/budget",
  "/miri-batya",
  "/inflation",
  "/child-savings",
  "/dca",
  "/quiet-wealth-tax",
  "/accumulating-vs-distributing",
  "/chatuna",
  "/stock-market",
  "/calculator",
  "/course-dashboard",
  "/pension-dashboard",
  "/referral-dashboard",
  "/my-links",
];

// Old paths that live under a different name in the Lovable app.
const lovableAliases: Record<string, string> = {
  "/teachers-fund": "/keren-morot",
  "/income": "/miri-batya",
};

const nextConfig: NextConfig = {
  // The VIP Ogen draft (lib/vip/gmail-draft.ts) talks IMAP from Node; keep these unbundled.
  serverExternalPackages: ["imapflow", "nodemailer"],
  async redirects() {
    return [
      ...lovablePaths.map((path) => ({
        source: path,
        destination: `${LOVABLE_BASE}${path}`,
        permanent: false,
      })),
      ...Object.entries(lovableAliases).map(([source, target]) => ({
        source,
        destination: `${LOVABLE_BASE}${target}`,
        permanent: false,
      })),
    ];
  },
  async headers() {
    const cacheImmutable = [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ];
    return [
      { source: "/:path*.mp4",   headers: cacheImmutable },
      { source: "/:path*.png",   headers: cacheImmutable },
      { source: "/:path*.jpg",   headers: cacheImmutable },
      { source: "/:path*.svg",   headers: cacheImmutable },
      { source: "/:path*.webp",  headers: cacheImmutable },
      { source: "/:path*.woff2", headers: cacheImmutable },
      { source: "/:path*.ico",   headers: cacheImmutable },
    ];
  },
};

export default nextConfig;
