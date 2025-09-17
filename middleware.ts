import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { verifyToken } from "@/lib/jwt"

// Define protected routes
const protectedRoutes = ["/api/orgs", "/api/docs", "/api/auth/me"]

const publicRoutes = ["/api/auth/login", "/api/auth/register-superadmin"]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check if the route is protected
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))
  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route))

  // Allow public routes
  if (isPublicRoute) {
    return NextResponse.next()
  }

  // Check authentication for protected routes
  if (isProtectedRoute) {
    const authHeader = request.headers.get("authorization")

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const token = authHeader.substring(7)

    try {
      const payload = verifyToken(token)

      // Add user info to headers for API routes to access
      const requestHeaders = new Headers(request.headers)
      requestHeaders.set("x-user-id", payload.userId)
      requestHeaders.set("x-user-email", payload.email)
      requestHeaders.set("x-user-role", payload.role)
      if (payload.organizationId) {
        requestHeaders.set("x-user-org-id", payload.organizationId)
      }

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      })
    } catch (error) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
}
