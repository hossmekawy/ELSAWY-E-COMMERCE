'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  HomeIcon, ShoppingBagIcon, FolderIcon, TagIcon, ClipboardDocumentListIcon,
  DocumentTextIcon, WrenchScrewdriverIcon, TicketIcon, PhotoIcon,
  ChartBarIcon, UsersIcon, ArchiveBoxIcon, Cog6ToothIcon, ChevronRightIcon
} from '@heroicons/react/24/outline'
import { clsx } from 'clsx'

const navItems = [
  { href: '/admin/dashboard', icon: HomeIcon, label: 'لوحة التحكم' },
  { href: '/admin/products', icon: ShoppingBagIcon, label: 'المنتجات' },
  { href: '/admin/categories', icon: FolderIcon, label: 'الفئات' },
  { href: '/admin/brands', icon: TagIcon, label: 'العلامات التجارية' },
  { href: '/admin/orders', icon: ClipboardDocumentListIcon, label: 'الطلبات' },
  { href: '/admin/quotes', icon: DocumentTextIcon, label: 'عروض الأسعار' },
  { href: '/admin/promotions', icon: TicketIcon, label: 'الكوبونات' },
  { href: '/admin/content', icon: PhotoIcon, label: 'المحتوى' },
  { href: '/admin/services', icon: WrenchScrewdriverIcon, label: 'الصيانة' },
  { href: '/admin/inventory', icon: ArchiveBoxIcon, label: 'المخزون' },
  { href: '/admin/customers', icon: UsersIcon, label: 'العملاء' },
  { href: '/admin/reports', icon: ChartBarIcon, label: 'التقارير' },
  { href: '/admin/settings', icon: Cog6ToothIcon, label: 'الإعدادات' },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 start-0 z-30 w-64 bg-gray-900 flex flex-col shadow-xl">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold">م</span>
          </div>
          <div>
            <div className="text-white font-bold text-sm">مجموعة الصاوي</div>
            <div className="text-gray-400 text-xs">لوحة الإدارة</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const href = item.href
          const active = pathname === href || pathname.startsWith(href + '/')

          return (
            <Link
              key={item.href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                active
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              <span className="flex-1">{item.label}</span>
              {active && <ChevronRightIcon className="h-4 w-4 rtl:rotate-180" />}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-700">
        <Link href="/" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
          ← العودة للمتجر
        </Link>
      </div>
    </aside>
  )
}
