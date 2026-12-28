/** @type {import('next').NextConfig} */

// Product photos are served from Supabase Storage.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

// Only this site's own scripts may run, and nothing may frame it. Next.js needs
// inline scripts; a per-request nonce would stop pages from being cached.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase?.origin ?? ""}`,
  `connect-src 'self' ${supabase?.origin ?? ""}${process.env.NODE_ENV === "development" ? " ws:" : ""}`,
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].map((rule) => rule.trim()).join("; ");

const nextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Seed placeholder images are local SVGs; real photos are WebP.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      ...(supabase
        ? [{ protocol: supabase.protocol.replace(":", ""), hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/**" }]
        : []),
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Never tell other websites which product someone was looking at.
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      // Lets the admin service worker (in /admin/) control the /admin start page.
      { source: "/admin/sw.js", headers: [{ key: "Service-Worker-Allowed", value: "/admin" }, { key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default nextConfig;
