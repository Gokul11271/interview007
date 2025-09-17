import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { requireAuth } from "@/middleware/auth"
import { successResponse, unauthorizedResponse, serverErrorResponse } from "@/lib/api-response"

export async function GET(request: NextRequest) {
  try {
    const user = requireAuth(request)

    await connectDB()

    const userData = await User.findById(user.userId).select("-password").populate("organizationId")

    if (!userData) {
      return unauthorizedResponse("User not found")
    }

    return successResponse({
      user: {
        id: userData._id,
        email: userData.email,
        role: userData.role,
        organizationId: userData.organizationId,
        createdAt: userData.createdAt,
      },
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }

    console.error("Get user profile error:", error)
    return serverErrorResponse()
  }
}
