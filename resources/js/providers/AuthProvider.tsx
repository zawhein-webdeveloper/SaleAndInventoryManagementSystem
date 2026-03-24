import { useEffect, useState, useCallback } from "react"
import authService, { User, AuthResponse } from "@/lib/authService"
import { AuthContext, AuthContextType } from "@/hooks/useAuth"
import { useTheme, BrandColor } from "@/providers/ThemeProvider"

export function useAuthProvider(): AuthContextType {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize auth state on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (authService.isAuthenticated()) {
          // Try to get fresh user data from server
          const response = await authService.getUser()
          if (response.success && response.data) {
            setUser(response.data)
            localStorage.setItem("user", JSON.stringify(response.data))
          } else {
            // Fallback to stored user
            const storedUser = authService.getStoredUser()
            setUser(storedUser)
          }
        } else {
          setUser(null)
        }
      } catch (error) {
        // Fallback to stored user
        const storedUser = authService.getStoredUser()
        setUser(storedUser)
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()
  }, [])

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResponse> => {
      setIsLoading(true)
      try {
        const response = await authService.login({ email, password })

        if (response.success && response.data) {
          setUser(response.data.user)
        }

        return response
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  const logout = useCallback(async () => {
    setIsLoading(true)
    try {
      await authService.logout()
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const refreshToken = useCallback(async () => {
    try {
      const response = await authService.refreshToken()
      if (response.success) {
        // Token refreshed, get updated user
        const userResponse = await authService.getUser()
        if (userResponse.success && userResponse.data) {
          setUser(userResponse.data)
        }
      }
    } catch (error) {
      console.error("Token refresh failed:", error)
      // Clear auth on refresh failure
      await logout()
    }
  }, [logout])

  const clearErrors = useCallback(() => {
    // Errors are handled at component level
  }, [])

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    refreshToken,
    clearErrors,
  }
}

// Provider component
interface AuthProviderProps {
  children: React.ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const auth = useAuthProvider()
  const { setBrand } = useTheme()

  useEffect(() => {
    if (auth.user?.brand_color) {
      setBrand(auth.user.brand_color as BrandColor)
    } else {
      setBrand('blue')
    }
  }, [auth.user?.brand_color, setBrand])

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  )
}

