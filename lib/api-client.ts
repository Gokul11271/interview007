interface User {
  id: string
  name: string
  email: string
  role: "superadmin" | "orgAdmin" | "user"
  organizationId?: string
}

interface LoginResponse {
  user: User
  token: string
}

interface ProfileResponse {
  user: User
}

interface ApiResponse<T = any> {
  data?: T
  error?: string
  message?: string
}

class ApiClient {
  private baseUrl: string
  private token: string | null = null

  constructor(baseUrl = "/api") {
    this.baseUrl = baseUrl
    this.token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null
  }

  setToken(token: string) {
    this.token = token
    if (typeof window !== "undefined") {
      localStorage.setItem("auth_token", token)
    }
  }

  clearToken() {
    this.token = null
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token")
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    }

    console.log("[v0] API Request:", {
      endpoint,
      token: this.token ? `${this.token.substring(0, 20)}...` : "missing",
      tokenLength: this.token?.length || 0,
      localStorage:
        typeof window !== "undefined" ? localStorage.getItem("auth_token")?.substring(0, 20) + "..." : "N/A",
    })

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
      console.log("[v0] Authorization header set:", `Bearer ${this.token.substring(0, 20)}...`)
    } else {
      console.log("[v0] No token available for request")
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()
      console.log("[v0] API Response:", {
        status: response.status,
        ok: response.ok,
        data: data,
        headers: Object.fromEntries(response.headers.entries()),
      })

      if (!response.ok) {
        return { error: data.error || "An error occurred" }
      }

      return { data, message: data.message }
    } catch (error) {
      console.log("[v0] API Error:", error)
      return { error: "Network error occurred" }
    }
  }

  // Authentication endpoints
  async registerSuperAdmin(name: string, email: string, password: string): Promise<ApiResponse<LoginResponse>> {
    return this.request<LoginResponse>("/auth/register-superadmin", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    })
  }

  async login(email: string, password: string): Promise<ApiResponse<LoginResponse>> {
    const response = await this.request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })

    console.log("[v0] Login response:", response)

    if (response.data && typeof response.data === "object") {
      const responseData = response.data as any
      // The login API returns { token, user, message } directly, not nested under data
      const token = responseData.token

      if (token) {
        console.log("[v0] Token found in response, setting token")
        this.setToken(token)
      } else {
        console.log("[v0] No token found in login response:", responseData)
      }
    }

    return response
  }

  async logout() {
    this.clearToken()
  }

  async getProfile(): Promise<ApiResponse<ProfileResponse>> {
    return this.request<ProfileResponse>("/auth/me")
  }

  // Organization endpoints
  async createOrganization(name: string, description?: string) {
    return this.request("/admin/orgs", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    })
  }

  async getOrganizations() {
    return this.request("/admin/orgs")
  }

  async getOrganization(orgId: string) {
    return this.request(`/orgs/${orgId}`)
  }

  async updateOrganization(orgId: string, name: string, description?: string) {
    return this.request(`/orgs/${orgId}`, {
      method: "PUT",
      body: JSON.stringify({ name, description }),
    })
  }

  // User management endpoints
  async createUser(orgId: string, email: string, password: string, role: "user" | "orgAdmin" = "user") {
    return this.request(`/orgs/${orgId}/users`, {
      method: "POST",
      body: JSON.stringify({ email, password, role }),
    })
  }

  async getOrganizationUsers(orgId: string) {
    return this.request(`/orgs/${orgId}/users`)
  }

  // Document endpoints
  async uploadDocument(orgId: string, file: File) {
    const formData = new FormData()
    formData.append("file", file)

    const headers: Record<string, string> = {}
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }

    try {
      const response = await fetch(`${this.baseUrl}/orgs/${orgId}/upload`, {
        method: "POST",
        headers,
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        return { error: data.error || "Upload failed" }
      }

      return { data, message: data.message }
    } catch (error) {
      return { error: "Upload failed" }
    }
  }

  async getDocuments(orgId: string, page = 1, limit = 10) {
    return this.request(`/orgs/${orgId}/documents?page=${page}&limit=${limit}`)
  }

  async downloadDocument(fileId: string) {
    const headers: Record<string, string> = {}
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }

    try {
      const response = await fetch(`${this.baseUrl}/docs/${fileId}`, {
        headers,
      })

      if (!response.ok) {
        const errorData = await response.json()
        return { error: errorData.error || "Download failed" }
      }

      const blob = await response.blob()
      return { data: blob }
    } catch (error) {
      return { error: "Download failed" }
    }
  }

  async deleteDocument(fileId: string) {
    return this.request(`/docs/${fileId}`, {
      method: "DELETE",
    })
  }
}

export const apiClient = new ApiClient()
export default apiClient
