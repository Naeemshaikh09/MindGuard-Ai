/**
 * Next.js Edge Middleware — auth redirect for protected routes.
 *
 * Runs at the edge BEFORE the page is served — no flash of protected content.
 * Replaces the synchronous /auth-redirect.js script in layout.tsx.
 *
 * Note: Edge middleware cannot access localStorage (browser-only).
 * We check for the token in a cookie (set by the frontend on login).
 * If no cookie is present, redirect to /login.
 *
 * The cookie is set by the frontend storage layer when a token is stored.
 * Cookie name: mindguard_auth (httpOnly=false so JS can set it, but Secure in prod)
 */

import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/chat",
  "/bookings",
  "/progress",
  "/journal",
  "/settings",
  "/notifications",
  "/assessment",
  "/report",
  "/upgrade",
  "/vent",
  "/groups",
  "/meditation",
  "/forum",
  "/search",
  "/student",
  "/doctor-dashboard",
  "/doctor-profile",
  "/care-path",
  "/programs",
  "/developer",
  "/admin",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );

  if (!isProtected) return NextResponse.next();

  // Check HttpOnly JWT cookie (set by backend) first — strongest signal
  // Fall back to presence flag cookie (set by frontend JS on login)
  const hasToken =
    request.cookies.get("mg_token")?.value ||
    request.cookies.get("mindguard_auth")?.value;

  if (!hasToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Only run on page routes — skip API, static files, and Next.js internals
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.json|sw.js|icon|.*\\.svg|.*\\.png|.*\\.jpg|.*\\.js).*)",
  ],
};
