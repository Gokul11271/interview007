import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import Document from "@/models/Document"
import Organization from "@/models/Organization"
import { requireAuth, requireSameOrganization } from "@/middleware/auth"
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  serverErrorResponse,
} from "@/lib/api-response"

interface RouteParams {
  params: Promise<{ orgId: string }>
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

    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const skip = (page - 1) * limit

    // Get documents for the organization
    const documents = await Document.find({ organizationId: orgId })
      .populate("uploadedBy", "email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const totalDocuments = await Document.countDocuments({ organizationId: orgId })
    const totalPages = Math.ceil(totalDocuments / limit)

    return successResponse({
      documents: documents.map((doc) => ({
        id: doc._id,
        filename: doc.filename,
        originalName: doc.originalName,
        mimeType: doc.mimeType,
        size: doc.size,
        uploadedBy: doc.uploadedBy,
        uploadedAt: doc.createdAt,
      })),
      pagination: {
        currentPage: page,
        totalPages,
        totalDocuments,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Get documents error:", error)
    return serverErrorResponse()
  }
}
