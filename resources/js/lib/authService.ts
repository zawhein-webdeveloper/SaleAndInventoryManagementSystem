import api from "@/lib/axios"

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthResponse {
  success: boolean
  message: string
  data?: {
    access_token: string
    token_type: string
    expires_at: string
    user: {
      id: number
      name: string
      email: string
      language: string
      brand_color: string
    }
  }
  errors?: Record<string, string[]>
}
export interface UserWarehouse {
  id: number
  name: string
}

export interface User {
  id: number
  name: string
  email: string
  language: string
  brand_color: string
  roles?: string[]
  permissions?: string[]
  default_warehouse_id?: number | null
  warehouses?: UserWarehouse[]
}

class AuthService {
  /**
   * Login user with email and password
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await api.post<AuthResponse>("/auth/login", credentials)

      // Store token if login successful
      if (response.data.success && response.data.data?.access_token) {
        localStorage.setItem("auth_token", response.data.data.access_token)
        localStorage.setItem("user", JSON.stringify(response.data.data.user))
      }

      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Login failed",
        errors: { general: [error.message] }
      }
    }
  }

  /**
   * Get current authenticated user
   */
  async getUser(): Promise<{ success: boolean; data?: User }> {
    try {
      const response = await api.get("/auth/user")
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to fetch user"
      }
    }
  }

  /**
   * Logout and revoke token
   */
  async logout(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await api.post("/auth/logout")

      // Clear all auth data
      this.clearAllAuthData()

      return response.data
    } catch (error: any) {
      // Clear all auth data anyway
      this.clearAllAuthData()

      return {
        success: true,
        message: "Logged out"
      }
    }
  }

  /**
   * Clear all authentication data including localStorage and cookies
   */
  private clearAllAuthData(): void {
    // Clear localStorage
    localStorage.removeItem("auth_token")
    localStorage.removeItem("user")

    // Clear cookies
    this.clearCookies()
  }

  /**
   * Clear authentication cookies
   */
  private clearCookies(): void {
    const cookies = document.cookie.split(";")

    for (const cookie of cookies) {
      const cookieName = cookie.split("=")[0].trim()
      // Clear common auth-related cookies
      if (
        cookieName.includes('session') ||
        cookieName.includes('token') ||
        cookieName.includes('XSRF') ||
        cookieName.includes('laravel')
      ) {
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;`
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${window.location.hostname};`
      }
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshToken(): Promise<{
    success: boolean;
    data?: {
      access_token: string;
      token_type: string;
      expires_at: string
    }
  }> {
    try {
      const response = await api.post("/auth/refresh")

      // Update token if successful
      // The backend will update the session token automatically
      if (response.data.success && response.data.data?.access_token) {
        localStorage.setItem("auth_token", response.data.data.access_token)
      }

      return response.data
    } catch (error: any) {
      // If refresh fails, clear auth data
      if (error.response?.status === 401) {
        this.clearAllAuthData()
      }
      throw error.response?.data || {
        success: false,
        message: "Failed to refresh token"
      }
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!localStorage.getItem("auth_token")
  }

  /**
   * Get stored user data
   */
  getStoredUser(): User | null {
    const user = localStorage.getItem("user")
    if (!user) {
      return null
    }
    const parsed = JSON.parse(user)
    if (!parsed.brand_color) {
      parsed.brand_color = 'blue'
    }
    return parsed
  }

  /**
   * Get stored auth token
   */
  getToken(): string | null {
    return localStorage.getItem("auth_token")
  }

  /**
   * Clear all auth data
   */
  clearAuth(): void {
    this.clearAllAuthData()
  }
}

export default new AuthService()

