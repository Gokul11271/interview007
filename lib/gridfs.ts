import { GridFSBucket, MongoClient } from "mongodb"
import connectDB from "./mongodb"

let bucket: GridFSBucket | null = null

export async function getGridFSBucket(): Promise<GridFSBucket> {
  if (bucket) {
    return bucket
  }

  await connectDB()

  const client = new MongoClient(process.env.MONGODB_URI!)
  await client.connect()

  const db = client.db()
  bucket = new GridFSBucket(db, { bucketName: "documents" })

  return bucket
}

export { bucket }
