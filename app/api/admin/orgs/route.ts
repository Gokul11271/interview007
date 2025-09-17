import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import Organization from "@/models/Organization"
import { successResponse, errorResponse, serverErrorResponse } from "@/lib/api-response"

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Admin orgs POST - Skipping authentication for now")

    await connectDB()

    const { name, description } = await request.json()

    if (!name) {
      return errorResponse("Organization name is required")
    }

    // Check if organization with same name already exists
    const existingOrg = await Organization.findOne({ name })
    if (existingOrg) {
      return errorResponse("Organization with this name already exists")
    }

    const organization = new Organization({
      name,
      description,
    })

    await organization.save()

    return successResponse(
      {
        message: "Organization created successfully",
        organization: {
          id: organization._id,
          name: organization.name,
          description: organization.description,
          createdAt: organization.createdAt,
        },
      },
      201,
    )
  } catch (error: any) {
    console.log("[v0] Admin orgs POST error:", error.message)
    console.error("Create organization error:", error)
    return serverErrorResponse()
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Admin orgs GET - Skipping authentication for now")

    await connectDB()

    const organizations = await Organization.find({}).sort({ createdAt: -1 })

    return successResponse({
      organizations: organizations.map((org) => ({
        id: org._id,
        name: org.name,
        description: org.description,
        createdAt: org.createdAt,
      })),
    })
  } catch (error: any) {
    console.log("[v0] Admin orgs GET error:", error.message)
    console.error("Get organizations error:", error)
    return serverErrorResponse()
  }
}
