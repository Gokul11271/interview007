import type { NextRequest } from "next/server"
import { Readable } from "stream"
import connectDB from "@/lib/mongodb"
import { getGridFSBucket } from "@/lib/gridfs"
import Document from "@/models/Document"
import Organization from "@/models/Organization"
import { requireAuth, requireSameOrganization } from "@/middleware/auth"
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

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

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

    // Check permissions: superadmin or member of the same organization
    if (user.role !== "superadmin") {
      requireSameOrganization(user, orgId)
    }

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return errorResponse("No file provided")
    }

    // Validate file type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return errorResponse("Invalid file type. Only PDF, DOC, and DOCX files are allowed")
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return errorResponse("File size too large. Maximum size is 10MB")
    }

    // Get GridFS bucket
    const bucket = await getGridFSBucket()

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Create a readable stream from buffer
    const readableStream = new Readable({
      read() {
        this.push(buffer)
        this.push(null)
      },
    })

    // Generate unique filename
    const timestamp = Date.now()
    const filename = `${timestamp}-${file.name}`

    // Upload file to GridFS
    const uploadStream = bucket.openUploadStream(filename, {
      metadata: {
        originalName: file.name,
        mimeType: file.type,
        organizationId: orgId,
        uploadedBy: user.userId,
      },
    })

    // Create document record
    const document = new Document({
      filename,
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      gridFSFileId: uploadStream.id,
      organizationId: orgId,
      uploadedBy: user.userId,
    })

    // Upload file and save document record
    await new Promise<void>((resolve, reject) => {
      readableStream.pipe(uploadStream)
      uploadStream.on("finish", resolve)
      uploadStream.on("error", reject)
    })

    await document.save()

    return successResponse(
      {
        message: "File uploaded successfully",
        document: {
          id: document._id,
          filename: document.filename,
          originalName: document.originalName,
          mimeType: document.mimeType,
          size: document.size,
          uploadedAt: document.createdAt,
        },
      },
      201,
    )
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("File upload error:", error)
    return serverErrorResponse()
  }
}
