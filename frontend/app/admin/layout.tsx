'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth/AuthContext'
import Sidebar from '@/components/admin/Sidebar'
import TopBar from '@/components/admin/TopBar'
import BottomNav from '@/components/admin/BottomNav'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!isLoading && (!user || !user.is_staff)) {
      router.push(`/auth/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [user, isLoading, router, pathname])

  // Close sidebar on resize to desktop
  useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 1024) setSidebarOpen(false) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  if (isLoading) return <LoadingSpinner fullPage />
  if (!user?.is_staff) return null

  return (
    <div className="min-h-screen bg-surface text-on-surface" dir="rtl" lang="ar">
      {/* Sidebar — fixed on desktop, drawer on mobile */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main content — full width mobile, offset on desktop (ms = margin-start = margin-right in RTL) */}
      <div className="lg:ms-64 flex flex-col min-h-screen">
        <TopBar onMenuOpen={() => setSidebarOpen(true)} />
        {/* pb-20 on mobile to clear the bottom nav bar */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 pb-24 lg:pb-6">
          {children}
        </main>
      </div>

      {/* Bottom nav — mobile only */}
      <BottomNav />
    </div>
  )
}
