import mongoose, { type Document, Schema } from "mongoose"

export interface IDocument extends Document {
  _id: mongoose.Types.ObjectId
  filename: string
  originalName: string
  mimeType: string
  size: number
  gridFSFileId: mongoose.Types.ObjectId
  organizationId: mongoose.Types.ObjectId
  uploadedBy: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const DocumentSchema = new Schema<IDocument>(
  {
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
      enum: [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ],
    },
    size: {
      type: Number,
      required: true,
    },
    gridFSFileId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
)

export default mongoose.models.Document || mongoose.model<IDocument>("Document", DocumentSchema)
