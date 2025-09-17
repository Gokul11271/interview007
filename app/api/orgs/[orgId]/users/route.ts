import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import Organization from "@/models/Organization"
import { requireAuth, requireRole, requireSameOrganization } from "@/middleware/auth"
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  errorResponse,
  notFoundResponse,
  serverErrorResponse,
} from "@/lib/api-response"

interface RouteParams {
  params: Promise<{ orgId: string }>
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { orgId } = await params
    const user = requireAuth(request)

    await connectDB()

    // Check if organization exists
    const organization = await Organization.findById(orgId)
    if (!organization) {
      return notFoundResponse("Organization not found")
    }

    // Check permissions: superadmin or orgAdmin of the same organization
    if (user.role !== "superadmin") {
      requireRole(user, ["orgAdmin"])
      requireSameOrganization(user, orgId)
    }

    const { email, password, role = "user" } = await request.json()

    if (!email || !password) {
      return errorResponse("Email and password are required")
    }

    // Validate role
    if (!["user", "orgAdmin"].includes(role)) {
      return errorResponse("Invalid role. Must be 'user' or 'orgAdmin'")
    }

    // Check if user with email already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return errorResponse("User with this email already exists")
    }

    // Create new user
    const newUser = new User({
      email,
      password,
      role,
      organizationId: orgId,
    })

    await newUser.save()

    return successResponse(
      {
        message: "User created successfully",
        user: {
          id: newUser._id,
          email: newUser.email,
          role: newUser.role,
          organizationId: newUser.organizationId,
          createdAt: newUser.createdAt,
        },
      },
      201,
    )
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Insufficient permissions") {
      return forbiddenResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Create user error:", error)
    return serverErrorResponse()
  }
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { orgId } = await params
    const user = requireAuth(request)

    await connectDB()

    // Check if organization exists
    const organization = await Organization.findById(orgId)
    if (!organization) {
      return notFoundResponse("Organization not found")
    }

    // Check permissions: superadmin or member of the same organization
    if (user.role !== "superadmin") {
      requireSameOrganization(user, orgId)
    }

    const users = await User.find({ organizationId: orgId }).select("-password").sort({ createdAt: -1 })

    return successResponse({
      users: users.map((u) => ({
        id: u._id,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
      })),
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Get organization users error:", error)
    return serverErrorResponse()
  }
}
