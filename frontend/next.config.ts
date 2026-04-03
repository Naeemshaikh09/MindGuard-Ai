import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=(self)" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Common paths that bots/crawlers probe — redirect to home instead of 404
      { source: "/docs", destination: "/resources", permanent: false },
      { source: "/api-docs", destination: "/", permanent: false },
      { source: "/swagger", destination: "/", permanent: false },
      { source: "/wp-admin", destination: "/", permanent: false },
      { source: "/wp-login.php", destination: "/", permanent: false },
    ];
  },
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.1.46", "192.168.0.*", "10.0.0.*"],
};

export default nextConfig;
