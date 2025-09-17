import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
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

    // Get organization statistics
    const [totalUsers, totalDocuments, usersByRole, recentDocuments] = await Promise.all([
      User.countDocuments({ organizationId: orgId }),
      Document.countDocuments({ organizationId: orgId }),
      User.aggregate([
        { $match: { organizationId: orgId } },
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
          },
        },
      ]),
      Document.find({ organizationId: orgId }).populate("uploadedBy", "email").sort({ createdAt: -1 }).limit(5),
    ])

    // Calculate total storage used
    const storageStats = await Document.aggregate([
      { $match: { organizationId: orgId } },
      {
        $group: {
          _id: null,
          totalSize: { $sum: "$size" },
          avgSize: { $avg: "$size" },
        },
      },
    ])

    // Get document type distribution
    const documentTypes = await Document.aggregate([
      { $match: { organizationId: orgId } },
      {
        $group: {
          _id: "$mimeType",
          count: { $sum: 1 },
        },
      },
    ])

    return successResponse({
      organization: {
        id: organization._id,
        name: organization.name,
        description: organization.description,
      },
      overview: {
        totalUsers,
        totalDocuments,
        totalStorage: storageStats[0]?.totalSize || 0,
        averageFileSize: storageStats[0]?.avgSize || 0,
      },
      usersByRole: usersByRole.reduce(
        (acc, item) => {
          acc[item._id] = item.count
          return acc
        },
        {} as Record<string, number>,
      ),
      documentTypes: documentTypes.reduce(
        (acc, item) => {
          const type = item._id.includes("pdf") ? "PDF" : item._id.includes("word") ? "Word" : "Other"
          acc[type] = (acc[type] || 0) + item.count
          return acc
        },
        {} as Record<string, number>,
      ),
      recentDocuments: recentDocuments.map((doc) => ({
        id: doc._id,
        originalName: doc.originalName,
        size: doc.size,
        uploadedBy: doc.uploadedBy,
        uploadedAt: doc.createdAt,
      })),
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Get organization stats error:", error)
    return serverErrorResponse()
  }
}
