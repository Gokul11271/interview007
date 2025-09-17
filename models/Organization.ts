import mongoose, { type Document, Schema } from "mongoose"

export interface IOrganization extends Document {
  _id: mongoose.Types.ObjectId
  name: string
  description?: string
  createdBy?: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

if (mongoose.models.Organization) {
  delete mongoose.models.Organization
}

export default mongoose.model<IOrganization>("Organization", OrganizationSchema)
