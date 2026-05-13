import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
// Extract origin from API_URL for CSP (CSP needs origin, not full path)
const API_ORIGIN = (() => {
  try { return new URL(API_URL).origin; } catch { return 'http://localhost:5000'; }
})();
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
const SOCKET_ORIGIN = (() => {
  try { return new URL(SOCKET_URL).origin; } catch { return 'http://localhost:5000'; }
})();
const DAILY_URL = 'https://*.daily.co https://daily.co';

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), payment=(self)",
  },
  {
    // CSP: restrict scripts, styles, frames, connections
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://checkout.razorpay.com", // unsafe-eval needed for Next.js dev
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      `img-src 'self' blob: data: https://res.cloudinary.com https://*.cloudinary.com https://lh3.googleusercontent.com https://api.dicebear.com https://images.unsplash.com`,
      `connect-src 'self' ${API_ORIGIN} ${SOCKET_ORIGIN} wss://localhost:5000 ws://localhost:5000 wss://localhost:* ws://localhost:* https://*.daily.co https://accounts.google.com https://api.dicebear.com`,
      `frame-src 'self' ${DAILY_URL}`, // Daily.co video iframe
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
  // HSTS — only in production
  ...(process.env.NODE_ENV === 'production' ? [{
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload",
  }] : []),
];

const nextConfig: NextConfig = {
  // Standalone output enables minimal Docker image (copies only required files)
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  // Skip type checking and linting during dev builds for speed
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // Pre-bundle heavy packages to avoid re-compiling them on every page
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'socket.io-client',
      '@radix-ui/react-slot',
    ],
  },
  // Fix chunk loading issues
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      // Increase chunk loading timeout in development
      config.output.chunkLoadTimeout = 30000; // 30 seconds
      
      // Optimize chunk splitting for better loading
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          ...config.optimization.splitChunks,
          cacheGroups: {
            ...config.optimization.splitChunks?.cacheGroups,
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
              maxSize: 244000, // 244KB chunks
            },
          },
        },
      };
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Prevent the service worker file from being cached by the browser.
        // The browser must always fetch the latest sw.js to detect updates.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Pragma", value: "no-cache" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/docs", destination: "/resources", permanent: false },
      { source: "/api-docs", destination: "/", permanent: false },
      { source: "/swagger", destination: "/", permanent: false },
      { source: "/wp-admin", destination: "/", permanent: false },
      { source: "/wp-login.php", destination: "/", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "*.cloudinary.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "api.dicebear.com" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  // Allow dev access from LAN IPs (e.g. testing on phone or another machine)
  // Add your machine's LAN IP here if it changes, or use a wildcard subnet
  allowedDevOrigins: [
    "192.168.1.*",
    "192.168.0.*",
    "10.0.0.*",
    "10.134.*",
    "172.16.*",
    "172.17.*",
    "172.18.*",
    "172.19.*",
    "172.20.*",
    "172.21.*",
    "172.22.*",
    "172.23.*",
    "172.24.*",
    "172.25.*",
    "172.26.*",
    "172.27.*",
    "172.28.*",
    "172.29.*",
    "172.30.*",
    "172.31.*",
  ],
};

export default nextConfig;
