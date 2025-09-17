import type { NextRequest } from "next/server"
import { verifyToken, type JWTPayload } from "@/lib/jwt"

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload
}

export function getAuthToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization")
  console.log("[v0] Auth header:", authHeader)

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    console.log("[v0] No valid auth header found")
    return null
  }

  const token = authHeader.substring(7)
  console.log("[v0] Extracted token:", token ? `${token.substring(0, 20)}...` : "empty")
  return token
}

export function authenticateToken(request: NextRequest): JWTPayload | null {
  try {
    const token = getAuthToken(request)
    if (!token) {
      console.log("[v0] No token found in request")
      return null
    }

    console.log("[v0] Attempting to verify token...")
    const payload = verifyToken(token)
    console.log("[v0] Token verified successfully:", payload)
    return payload
  } catch (error) {
    console.log("[v0] Token verification failed:", error)
    return null
  }
}

export function requireAuth(request: NextRequest): JWTPayload {
  console.log("[v0] requireAuth called")
  const user = authenticateToken(request)
  if (!user) {
    console.log("[v0] Authentication failed - throwing error")
    throw new Error("Authentication required")
  }
  console.log("[v0] Authentication successful:", user)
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
