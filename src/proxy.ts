import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/**
 * - /admin: optimistic check only (is there a session cookie?). The real
 *   verification happens in the Data Access Layer (lib/auth/session.ts).
 * - Everything else: next-intl redirects "/" to the saved or browser
 *   language and keeps /es and /en in sync.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const isLogin = pathname === "/admin/login";
    if (!isLogin && !request.cookies.has("pmv_admin")) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  return intl(request);
}

export const config = {
  // Skip API routes, Next internals and any file with an extension
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
