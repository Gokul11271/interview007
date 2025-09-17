import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import Organization from "@/models/Organization"
import { requireAuth, requireSameOrganization } from "@/middleware/auth"
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  serverErrorResponse,
  errorResponse,
} from "@/lib/api-response"

interface RouteParams {
  params: Promise<{ orgId: string }>
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { orgId } = await params
    const user = requireAuth(request)

    await connectDB()

    // Check permissions: superadmin or member of the same organization
    if (user.role !== "superadmin") {
      requireSameOrganization(user, orgId)
    }

    const organization = await Organization.findById(orgId).populate("createdBy", "email")

    if (!organization) {
      return notFoundResponse("Organization not found")
    }

    return successResponse({
      organization: {
        id: organization._id,
        name: organization.name,
        description: organization.description,
        createdBy: organization.createdBy,
        createdAt: organization.createdAt,
      },
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Get organization error:", error)
    return serverErrorResponse()
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { orgId } = await params
    const user = requireAuth(request)

    await connectDB()

    // Check permissions: superadmin or orgAdmin of the same organization
    if (user.role !== "superadmin") {
      requireSameOrganization(user, orgId)
      if (user.role !== "orgAdmin") {
        return forbiddenResponse("Only organization admins can update organization details")
      }
    }

    const { name, description } = await request.json()

    const organization = await Organization.findById(orgId)
    if (!organization) {
      return notFoundResponse("Organization not found")
    }

    // Check if new name conflicts with existing organization
    if (name && name !== organization.name) {
      const existingOrg = await Organization.findOne({ name, _id: { $ne: orgId } })
      if (existingOrg) {
        return errorResponse("Organization with this name already exists")
      }
    }

    // Update organization
    if (name) organization.name = name
    if (description !== undefined) organization.description = description

    await organization.save()

    return successResponse({
      message: "Organization updated successfully",
      organization: {
        id: organization._id,
        name: organization.name,
        description: organization.description,
        createdAt: organization.createdAt,
      },
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Update organization error:", error)
    return serverErrorResponse()
  }
}
