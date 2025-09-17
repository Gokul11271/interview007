import type { NextRequest } from "next/server"
import connectDB from "@/lib/mongodb"
import { getGridFSBucket } from "@/lib/gridfs"
import Document from "@/models/Document"
import { requireAuth, requireSameOrganization } from "@/middleware/auth"
import { unauthorizedResponse, forbiddenResponse, notFoundResponse, serverErrorResponse } from "@/lib/api-response"

interface RouteParams {
  params: Promise<{ fileId: string }>
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { fileId } = await params
    const user = requireAuth(request)

    await connectDB()

    // Find document by ID
    const document = await Document.findById(fileId)
    if (!document) {
      return notFoundResponse("Document not found")
    }

    // Check permissions: superadmin or member of the same organization
    if (user.role !== "superadmin") {
      requireSameOrganization(user, document.organizationId.toString())
    }

    // Get GridFS bucket
    const bucket = await getGridFSBucket()

    // Create download stream
    const downloadStream = bucket.openDownloadStream(document.gridFSFileId)

    // Handle stream errors
    downloadStream.on("error", (error) => {
      console.error("GridFS download error:", error)
    })

    // Set response headers
    const headers = new Headers()
    headers.set("Content-Type", document.mimeType)
    headers.set("Content-Disposition", `attachment; filename="${document.originalName}"`)
    headers.set("Content-Length", document.size.toString())

    // Convert stream to ReadableStream for Response
    const readableStream = new ReadableStream({
      start(controller) {
        downloadStream.on("data", (chunk) => {
          controller.enqueue(new Uint8Array(chunk))
        })

        downloadStream.on("end", () => {
          controller.close()
        })

        downloadStream.on("error", (error) => {
          controller.error(error)
        })
      },
    })

    return new Response(readableStream, {
      status: 200,
      headers,
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Download file error:", error)
    return serverErrorResponse()
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { fileId } = await params
    const user = requireAuth(request)

    await connectDB()

    // Find document by ID
    const document = await Document.findById(fileId)
    if (!document) {
      return notFoundResponse("Document not found")
    }

    // Check permissions: superadmin or member of the same organization with admin role
    if (user.role !== "superadmin") {
      requireSameOrganization(user, document.organizationId.toString())
      if (user.role !== "orgAdmin" && document.uploadedBy.toString() !== user.userId) {
        return forbiddenResponse("Only organization admins or the uploader can delete documents")
      }
    }

    // Get GridFS bucket
    const bucket = await getGridFSBucket()

    // Delete file from GridFS
    await bucket.delete(document.gridFSFileId)

    // Delete document record
    await Document.findByIdAndDelete(fileId)

    return new Response(JSON.stringify({ message: "Document deleted successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  } catch (error: any) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse()
    }
    if (error.message === "Access denied: different organization") {
      return forbiddenResponse("Access denied: different organization")
    }

    console.error("Delete file error:", error)
    return serverErrorResponse()
  }
}
