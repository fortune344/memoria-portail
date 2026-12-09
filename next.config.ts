import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (base locale de démonstration) embarque du WASM : on le laisse hors du bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Les migrations SQL sont lues au démarrage : on les embarque dans les fonctions Vercel.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "8mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
