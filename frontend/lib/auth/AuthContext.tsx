'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import axios from 'axios'

interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  phone: string
  address: string
  is_business_customer: boolean
  avatar: string | null
  is_staff: boolean
}

interface AuthContextType {
  user: User | null
  accessToken: string | null
  isLoading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshToken: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  accessToken: null,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
  refreshToken: async () => null,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshToken = useCallback(async (): Promise<string | null> => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' })
      if (!res.ok) return null
      const data = await res.json()
      setAccessToken(data.access)
      setUser(data.user)
      return data.access
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    refreshToken().finally(() => setIsLoading(false))
  }, [refreshToken])

  const login = async (username: string, password: string) => {
    const API = process.env.NEXT_PUBLIC_API_URL
    const res = await axios.post(`${API}/auth/login/`, { username, password })
    const { access, refresh, user: userData } = res.data
    setAccessToken(access)
    setUser(userData)
    await fetch('/api/auth/set-cookie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    })
  }

  const logout = async () => {
    try {
      // Call our Next.js server route — it reads the httpOnly cookie
      // and forwards the refresh token to Django for blacklisting.
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      })
    } catch {}
    setAccessToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, accessToken, isLoading, login, logout, refreshToken }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
