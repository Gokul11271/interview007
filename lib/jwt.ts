import jwt from "jsonwebtoken"
import type { IUser } from "@/models/User"

const JWT_SECRET = process.env.JWT_SECRET as string

if (!JWT_SECRET) {
  console.error("❌ JWT_SECRET environment variable is not set!")
  throw new Error("JWT_SECRET environment variable is required")
}

console.log("[v0] JWT_SECRET is configured:", !!JWT_SECRET)

export interface JWTPayload {
  userId: string
  email: string
  role: string
  organizationId?: string
}

export function generateToken(user: IUser): string {
  const payload: JWTPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: user.organizationId?.toString(),
  }

  console.log("[v0] Generating token for user:", payload)
  try {
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" })
    console.log("[v0] Token generated successfully:", token ? `${token.substring(0, 20)}...` : "failed")
    console.log("[v0] Token length:", token ? token.length : 0)

    const decoded = jwt.decode(token) as jwt.JwtPayload | null
    if (decoded && decoded.exp) {
      console.log("Token exp:", new Date(decoded.exp * 1000))
    }

    return token
  } catch (error) {
    console.error("[v0] Token generation failed:", error)
    throw error
  }
}

export function verifyToken(token: string): JWTPayload {
  console.log("[v0] Verifying token:", token ? `${token.substring(0, 20)}...` : "empty")
  console.log("[v0] JWT_SECRET available:", !!JWT_SECRET)
  console.log("[v0] Token length:", token ? token.length : 0)

  try {
    const payload = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload

    if (
      typeof payload === "object" &&
      payload !== null &&
      "userId" in payload &&
      "email" in payload &&
      "role" in payload
    ) {
      const jwtPayload: JWTPayload = {
        userId: payload.userId as string,
        email: payload.email as string,
        role: payload.role as string,
        organizationId: payload.organizationId as string | undefined,
      }
      console.log("[v0] Token verification successful:", jwtPayload)
      return jwtPayload
    } else {
      throw new Error("Invalid token payload structure")
    }
  } catch (error: any) {
    console.log("[v0] Token verification failed:", {
      error: error.message,
      name: error.name,
      token: token ? `${token.substring(0, 20)}...` : "empty",
    })
    throw error
  }
}
