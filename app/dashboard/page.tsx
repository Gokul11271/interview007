"use client"

import { useAuth } from "@/hooks/use-auth"
import { Header } from "@/components/dashboard/header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Users, FileText, Shield } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function DashboardPage() {
  const { user } = useAuth()
  const router = useRouter()

  const stats = [
    {
      title: "Organizations",
      value: "12",
      description: "Active organizations",
      icon: Building2,
      visible: user?.role === "superadmin",
    },
    {
      title: "Users",
      value: "48",
      description: "Total users",
      icon: Users,
      visible: ["superadmin", "orgAdmin"].includes(user?.role || ""),
    },
    {
      title: "Documents",
      value: "156",
      description: "Uploaded documents",
      icon: FileText,
      visible: true,
    },
    {
      title: "Storage",
      value: "2.4 GB",
      description: "Used storage",
      icon: Shield,
      visible: true,
    },
  ]

  const visibleStats = stats.filter((stat) => stat.visible)

  return (
    <div>
      <Header title="Dashboard" description={`Welcome back, ${user?.email}`} />

      <div className="mt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleStats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions in your organization</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-primary rounded-full" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Document uploaded</p>
                  <p className="text-xs text-muted-foreground">2 minutes ago</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-secondary rounded-full" />
                <div className="flex-1">
                  <p className="text-sm font-medium">New user added</p>
                  <p className="text-xs text-muted-foreground">1 hour ago</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-accent rounded-full" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Organization updated</p>
                  <p className="text-xs text-muted-foreground">3 hours ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks for your role</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {user?.role === "superadmin" && (
                <Link href="/dashboard/organizations">
                  <div className="p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                    <p className="text-sm font-medium">Create Organization</p>
                    <p className="text-xs text-muted-foreground">Add a new organization to the system</p>
                  </div>
                </Link>
              )}
              {["superadmin", "orgAdmin"].includes(user?.role || "") && (
                <Link href="/dashboard/users">
                  <div className="p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                    <p className="text-sm font-medium">Add User</p>
                    <p className="text-xs text-muted-foreground">Invite a new user to your organization</p>
                  </div>
                </Link>
              )}
              <Link href="/dashboard/documents">
                <div className="p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                  <p className="text-sm font-medium">Upload Document</p>
                  <p className="text-xs text-muted-foreground">Add a new document to your organization</p>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
