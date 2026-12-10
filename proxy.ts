import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Runs before every page: adds a per-request CSP nonce + security headers and
// keeps non-staff out of /staff (each staff page and action checks again).
export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/staff") && pathname !== "/staff/login") {
    const email = req.auth?.user?.email;
    const isStaff = (req.auth?.user as { role?: string } | undefined)?.role === "staff";
    if (!email || !isStaff) {
      const url = new URL("/staff/login", req.nextUrl.origin);
      url.searchParams.set("next", pathname);
      if (email) url.searchParams.set("error", "NotStaff");
      return NextResponse.redirect(url);
    }
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https://lh3.googleusercontent.com",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
});

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
