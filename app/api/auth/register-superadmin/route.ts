import { type NextRequest, NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { generateToken } from "@/lib/jwt"

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    // Check if superadmin already exists
    const existingSuperAdmin = await User.findOne({ role: "superadmin" })
    if (existingSuperAdmin) {
      return NextResponse.json({ error: "Super admin already exists" }, { status: 400 })
    }

    // Check if user with email already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 400 })
    }

    // Create superadmin user
    const superAdmin = new User({
      email,
      password,
      role: "superadmin",
    })

    await superAdmin.save()

    // Generate JWT token
    const token = generateToken(superAdmin)

    return NextResponse.json(
      {
        message: "Super admin created successfully",
        token,
        user: {
          id: superAdmin._id,
          email: superAdmin.email,
          role: superAdmin.role,
        },
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error("Super admin registration error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
