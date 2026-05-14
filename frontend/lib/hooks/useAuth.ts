'use client'
import { useAuth as useAuthContext } from '@/lib/auth/AuthContext'
export { useAuth as useAuthContext } from '@/lib/auth/AuthContext'

export function useAuth() {
  return useAuthContext()
}
