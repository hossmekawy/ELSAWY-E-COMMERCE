'use client'
import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth/AuthContext'
import Sidebar from '@/components/admin/Sidebar'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && (!user || !user.is_staff)) {
      router.push(`/auth/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [user, isLoading, router, pathname])

  if (isLoading) return <LoadingSpinner fullPage />

  if (!user?.is_staff) return null

  return (
    <div className="flex min-h-screen bg-gray-50" dir="rtl" lang="ar">
      <Sidebar />
      <div className="flex-1 ms-64 p-6 min-h-screen">
        {children}
      </div>
    </div>
  )
}
