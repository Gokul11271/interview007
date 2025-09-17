import type { NextRequest } from "next/server"
import { verifyToken, type JWTPayload } from "@/lib/jwt"
import { type Permission, requirePermission, PermissionError } from "@/lib/permissions"

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload
}

export function getAuthToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization")
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }
  return authHeader.substring(7)
}

export function authenticateToken(request: NextRequest): JWTPayload | null {
  try {
    const token = getAuthToken(request)
    if (!token) {
      return null
    }

    const payload = verifyToken(token)
    return payload
  } catch (error) {
    return null
  }
}

export function requireAuth(request: NextRequest): JWTPayload {
  const user = authenticateToken(request)
  if (!user) {
    throw new Error("Authentication required")
  }
  return user
}

export function requireRole(user: JWTPayload, allowedRoles: string[]): void {
  if (!allowedRoles.includes(user.role)) {
    throw new Error("Insufficient permissions")
  }
}

export function requireSameOrganization(user: JWTPayload, organizationId: string): void {
  if (user.role === "superadmin") {
    return // Superadmin can access all organizations
  }

  if (user.organizationId !== organizationId) {
    throw new Error("Access denied: different organization")
  }
}

export function requirePermissionMiddleware(permission: Permission) {
  return (user: JWTPayload) => {
    try {
      requirePermission(user.role, permission)
    } catch (error) {
      if (error instanceof PermissionError) {
        throw new Error(error.message)
      }
      throw error
    }
  }
}

// Enhanced authorization wrapper for API routes
export function withAuth(
  handler: (request: NextRequest, user: JWTPayload, ...args: any[]) => Promise<Response>,
  options: {
    requiredRoles?: string[]
    requiredPermission?: Permission
    requireSameOrg?: boolean
  } = {},
) {
  return async (request: NextRequest, ...args: any[]): Promise<Response> => {
    try {
      const user = requireAuth(request)

      // Check roles if specified
      if (options.requiredRoles) {
        requireRole(user, options.requiredRoles)
      }

      // Check permissions if specified
      if (options.requiredPermission) {
        requirePermission(user.role, options.requiredPermission)
      }

      // Check organization access if specified
      if (options.requireSameOrg && args[0]?.params) {
        const params = await args[0].params
        if (params.orgId) {
          requireSameOrganization(user, params.orgId)
        }
      }

      return await handler(request, user, ...args)
    } catch (error: any) {
      if (error.message === "Authentication required") {
        return new Response(JSON.stringify({ error: "Authentication required" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        })
      }

      if (error.message.includes("Insufficient permissions") || error.message.includes("Permission denied")) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        })
      }

      if (error.message === "Access denied: different organization") {
        return new Response(JSON.stringify({ error: "Access denied: different organization" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        })
      }

      console.error("Authorization error:", error)
      return new Response(JSON.stringify({ error: "Internal server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    }
  }
}
