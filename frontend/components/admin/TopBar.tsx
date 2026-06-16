'use client'
import { useAuth } from '@/lib/auth/AuthContext'
import { usePathname } from 'next/navigation'
import { Bars3Icon, ArrowRightOnRectangleIcon, UserCircleIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

const PAGE_TITLES: Record<string, string> = {
  '/admin/dashboard':  'لوحة التحكم',
  '/admin/products':   'المنتجات',
  '/admin/categories': 'الفئات',
  '/admin/brands':     'العلامات التجارية',
  '/admin/inventory':  'المخزون',
  '/admin/orders':     'الطلبات',
  '/admin/shipping':   'مناطق الشحن',
  '/admin/quotes':     'عروض الأسعار',
  '/admin/customers':  'العملاء',
  '/admin/promotions': 'الكوبونات',
  '/admin/content':    'المحتوى',
  '/admin/services':   'الصيانة',
  '/admin/reports':    'التقارير',
  '/admin/settings':   'الإعدادات',
}

interface TopBarProps {
  onMenuOpen: () => void
}

export default function TopBar({ onMenuOpen }: TopBarProps) {
  const { user, logout } = useAuth()
  const pathname = usePathname()

  const pageTitle = Object.entries(PAGE_TITLES).find(([key]) =>
    pathname === key || pathname.startsWith(key + '/')
  )?.[1] || 'الإدارة'

  const handleLogout = async () => {
    await logout()
    toast.success('تم تسجيل الخروج')
    window.location.href = '/auth/login'
  }

  return (
    <header className="h-14 sm:h-16 bg-white border-b border-outline-variant flex items-center gap-3 px-4 sm:px-6 sticky top-0 z-30 shadow-sm">
      {/* Hamburger — mobile only */}
      <button
        onClick={onMenuOpen}
        className="lg:hidden w-9 h-9 rounded bg-surface-low hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors flex-shrink-0"
        aria-label="فتح القائمة"
      >
        <Bars3Icon className="w-5 h-5" />
      </button>

      {/* Accent left border */}
      <div className="hidden lg:block w-1 h-6 bg-primary rounded-full flex-shrink-0" />

      {/* Page title */}
      <div className="flex-1 min-w-0">
        <h1 className="text-base sm:text-lg font-bold text-on-surface truncate">{pageTitle}</h1>
      </div>

      {/* User section */}
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-2.5 bg-surface-low border border-outline-variant rounded px-3 py-1.5">
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
            <UserCircleIcon className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-medium text-on-surface truncate max-w-24">
            {user?.first_name || user?.username}
          </span>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-error transition-colors px-3 py-2 rounded hover:bg-error/5 border border-transparent hover:border-error/20"
          title="تسجيل الخروج"
        >
          <ArrowRightOnRectangleIcon className="h-4 w-4" />
          <span className="hidden sm:inline text-xs font-medium">خروج</span>
        </button>
      </div>
    </header>
  )
}
