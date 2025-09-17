"use client"

import type React from "react"

import { useAuth } from "@/hooks/use-auth"
import { Badge } from "@/components/ui/badge"

interface HeaderProps {
  title: string
  description?: string
  action?: React.ReactNode
}

export function Header({ title, description, action }: HeaderProps) {
  const { user } = useAuth()

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "superadmin":
        return "destructive"
      case "orgAdmin":
        return "secondary"
      default:
        return "outline"
    }
  }

  return (
    <div className="flex items-center justify-between pb-6 border-b border-border">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold text-foreground">{title}</h1>
          {user && (
            <Badge variant={getRoleBadgeVariant(user.role)} className="capitalize">
              {user.role}
            </Badge>
          )}
        </div>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
