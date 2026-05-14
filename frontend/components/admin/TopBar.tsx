'use client'
import { useAuth } from '@/lib/auth/AuthContext'
import { ArrowRightOnRectangleIcon, UserCircleIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

interface TopBarProps {
  title: string
}

export default function TopBar({ title }: TopBarProps) {
  const { user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
    toast.success('تم تسجيل الخروج')
    window.location.href = '/auth/login'
  }

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-20">
      <h1 className="text-lg font-bold text-gray-900">{title}</h1>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <UserCircleIcon className="h-5 w-5" />
          <span>{user?.first_name || user?.username}</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50"
          title="تسجيل الخروج"
        >
          <ArrowRightOnRectangleIcon className="h-4 w-4" />
          <span>خروج</span>
        </button>
      </div>
    </header>
  )
}
