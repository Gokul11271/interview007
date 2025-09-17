import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import Organization from "@/models/Organization"
import Document from "@/models/Document"
import { requireAuth, requireRole } from "@/middleware/auth"
import { successResponse, unauthorizedResponse, forbiddenResponse, serverErrorResponse } from "@/lib/api-response"

export async function GET(request: NextRequest) {
  try {
    const user = requireAuth(request)
    requireRole(user, ["superadmin"])

    await connectDB()

    // Get overall statistics
    const [totalUsers, totalOrganizations, totalDocuments, recentUsers] = await Promise.all([
      User.countDocuments(),
      Organization.countDocuments(),
      Document.countDocuments(),
      User.find({}).sort({ createdAt: -1 }).limit(5).select("-password"),
    ])

    // Get user distribution by role
    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 },
        },
      },
    ])

    // Get document statistics by organization
    const documentsByOrg = await Document.aggregate([
      {
        $group: {
          _id: "$organizationId",
          count: { $sum: 1 },
          totalSize: { $sum: "$size" },
        },
      },
      {
        $lookup: {
          from: "organizations",
          localField: "_id",
          foreignField: "_id",
          as: "organization",
        },
      },
      {
        $unwind: "$organization",
      },
      {
        $project: {
          organizationName: "$organization.name",
          documentCount: "$count",
          totalSize: "$totalSize",
        },
      },
    ])

    return successResponse({
      overview: {
        totalUsers,
        totalOrganizations,
        totalDocuments,
      },
      usersByRole: usersByRole.reduce(
        (acc, item) => {
          acc[item._id] = item.count
          return acc
        },
        {} as Record<string, number>,
      ),
      documentsByOrganization: documentsByOrg,
      recentUsers: recentUsers.map((u) => ({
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
    if (error.message === "Insufficient permissions") {
      return forbiddenResponse()
    }

    console.error("Get stats error:", error)
    return serverErrorResponse()
  }
}
