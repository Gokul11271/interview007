"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import { apiClient } from "@/lib/api-client"

interface User {
  id: string
  name: string
  email: string
  role: "superadmin" | "orgAdmin" | "user"
  organizationId?: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("auth_token")
      console.log("[v0] Checking auth on mount, token:", token ? "present" : "missing")

      if (token) {
        apiClient.setToken(token)
        const response = await apiClient.getProfile()
        console.log("[v0] Profile response:", response)

        if (response.data && typeof response.data === "object") {
          const profileData = response.data as any
          const userData = profileData.user

          if (userData) {
            setUser(userData)
          } else {
            // Token is invalid, clear it
            console.log("[v0] Invalid token, clearing")
            localStorage.removeItem("auth_token")
            apiClient.clearToken()
          }
        } else {
          // Token is invalid, clear it
          console.log("[v0] Invalid token, clearing")
          localStorage.removeItem("auth_token")
          apiClient.clearToken()
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string) => {
    try {
      console.log("[v0] Attempting login with:", { email })
      const response = await apiClient.login(email, password)

      console.log("[v0] Login response:", response)

      if (response.data && typeof response.data === "object") {
        const responseData = response.data as any
        const userData = responseData.data?.user || responseData.user
        const token = responseData.data?.token || responseData.token

        console.log("[v0] Extracted from response:", { userData, token: token ? "present" : "missing" })

        if (token && userData) {
          localStorage.setItem("auth_token", token)
          apiClient.setToken(token)
          setUser(userData)
          console.log("[v0] Login successful, user set:", userData)
          return { success: true }
        } else {
          console.log("[v0] Login failed - missing token or user data")
          return { success: false, error: response.error || "Login failed" }
        }
      } else {
        console.log("[v0] Login failed - invalid response format")
        return { success: false, error: response.error || "Login failed" }
      }
    } catch (error) {
      console.error("[v0] Login error:", error)
      return { success: false, error: "Network error occurred" }
    }
  }

  const logout = () => {
    console.log("[v0] Logging out")
    setUser(null)
    localStorage.removeItem("auth_token")
    apiClient.logout()
  }

  const value = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
