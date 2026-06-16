'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { useSiteSettings } from '@/lib/hooks/useProducts'
import { cld } from '@/lib/utils/cloudinary'
import {
  HomeIcon, ShoppingBagIcon, FolderIcon, TagIcon, ClipboardDocumentListIcon,
  DocumentTextIcon, WrenchScrewdriverIcon, TicketIcon, PhotoIcon,
  ChartBarIcon, UsersIcon, ArchiveBoxIcon, Cog6ToothIcon,
  XMarkIcon, ArrowTopRightOnSquareIcon, TruckIcon, RectangleGroupIcon,
  BellAlertIcon,
  ChatBubbleBottomCenterTextIcon,
  BuildingOffice2Icon,
  InformationCircleIcon,
  ShieldCheckIcon,
  DocumentCheckIcon,
  PresentationChartLineIcon,
} from '@heroicons/react/24/outline'
import { clsx } from 'clsx'

const navItems = [
  { href: '/admin/dashboard',  icon: HomeIcon,                  label: 'لوحة التحكم',       group: 'main' },
  { href: '/admin/products',   icon: ShoppingBagIcon,           label: 'المنتجات',           group: 'catalog' },
  { href: '/admin/categories', icon: FolderIcon,                label: 'الفئات',             group: 'catalog' },
  { href: '/admin/brands',     icon: TagIcon,                   label: 'العلامات التجارية',  group: 'catalog' },
  { href: '/admin/inventory',          icon: ArchiveBoxIcon,       label: 'المخزون',             group: 'catalog' },
  { href: '/admin/production-lines',   icon: BuildingOffice2Icon,  label: 'خطوط الإنتاج',       group: 'catalog' },
  { href: '/admin/orders',     icon: ClipboardDocumentListIcon, label: 'الطلبات',            group: 'sales' },
  { href: '/admin/shipping',   icon: TruckIcon,                 label: 'مناطق الشحن',        group: 'sales' },
  { href: '/admin/quotes',     icon: DocumentTextIcon,          label: 'عروض الأسعار',       group: 'sales' },
  { href: '/admin/customers',  icon: UsersIcon,                 label: 'العملاء',            group: 'sales' },
  { href: '/admin/promotions', icon: TicketIcon,                label: 'الكوبونات',          group: 'sales' },
  { href: '/admin/content',    icon: PhotoIcon,                 label: 'المحتوى',            group: 'site' },
  { href: '/admin/about',      icon: InformationCircleIcon,     label: 'من نحن',             group: 'site' },
  { href: '/admin/privacy',    icon: ShieldCheckIcon,           label: 'سياسة الخصوصية',     group: 'site' },
  { href: '/admin/terms',      icon: DocumentCheckIcon,         label: 'الشروط والأحكام',     group: 'site' },
  { href: '/admin/popups',     icon: RectangleGroupIcon,        label: 'النوافذ المنبثقة',   group: 'site' },
  { href: '/admin/services',   icon: WrenchScrewdriverIcon,     label: 'الصيانة',            group: 'site' },
  { href: '/admin/analytics',  icon: PresentationChartLineIcon, label: 'تحليلات الزوار',     group: 'site' },
  { href: '/admin/reports',    icon: ChartBarIcon,              label: 'التقارير',           group: 'site' },
  { href: '/admin/notifications',     icon: BellAlertIcon,                        label: 'الإشعارات',        group: 'site' },
  { href: '/admin/message-templates', icon: ChatBubbleBottomCenterTextIcon,       label: 'قوالب الرسائل',    group: 'site' },
  { href: '/admin/settings',   icon: Cog6ToothIcon,             label: 'الإعدادات',          group: 'site' },
]

const groups: { key: string; label: string }[] = [
  { key: 'main',    label: 'الرئيسية' },
  { key: 'catalog', label: 'الكتالوج' },
  { key: 'sales',   label: 'المبيعات' },
  { key: 'site',    label: 'الموقع' },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()
  const { data: settings } = useSiteSettings()
  const logoUrl = settings?.logo || null

  useEffect(() => { onClose() }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {/* Backdrop — mobile */}
      <div
        onClick={onClose}
        className={clsx(
          'fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
      />

      {/* Sidebar */}
      <aside className={clsx(
        'fixed inset-y-0 start-0 z-50 w-64 flex flex-col',
        'bg-white border-e border-outline-variant shadow-card',
        'transition-transform duration-300 ease-in-out lg:translate-x-0',
        isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
      )}>

        {/* Logo */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-outline-variant flex-shrink-0">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
            {logoUrl ? (
              <Image src={cld(logoUrl, 'f_auto,q_auto,w_220')} alt="Logo" width={110} height={34}
                className="object-contain max-h-9 w-auto" unoptimized={logoUrl.startsWith('data:')} />
            ) : (
              <>
                <div className="w-8 h-8 bg-primary rounded flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">م</span>
                </div>
                <div className="leading-tight min-w-0">
                  <div className="text-on-surface font-bold text-sm truncate">محمد الصاوي</div>
                  <div className="text-on-surface-variant text-[10px] tracking-widest">Admin Panel</div>
                </div>
              </>
            )}
          </Link>
          <button onClick={onClose}
            className="lg:hidden w-7 h-7 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-low transition-colors flex-shrink-0">
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {groups.map(group => {
            const items = navItems.filter(n => n.group === group.key)
            return (
              <div key={group.key}>
                <p className="text-[10px] font-semibold text-on-surface-variant/60 uppercase tracking-widest px-3 mb-2">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {items.map(item => {
                    const Icon = item.icon
                    const active = pathname === item.href || pathname.startsWith(item.href + '/')
                    return (
                      <Link key={item.href} href={item.href}
                        className={clsx(
                          'flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all rounded',
                          active
                            ? 'bg-primary/10 text-primary border-s-2 border-primary'
                            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-low border-s-2 border-transparent'
                        )}>
                        <Icon className={clsx(
                          'h-4 w-4 flex-shrink-0 transition-colors',
                          active ? 'text-primary' : 'text-outline'
                        )} />
                        <span className="flex-1 truncate">{item.label}</span>
                        {active && (
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-container flex-shrink-0" />
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-3 border-t border-outline-variant flex-shrink-0 space-y-1">
          <Link href="/" target="_blank"
            className="flex items-center gap-2 text-xs text-on-surface-variant hover:text-primary transition-colors px-3 py-2 rounded hover:bg-surface-low">
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 flex-shrink-0" />
            <span>عرض الموقع</span>
          </Link>
          <a
            href="https://Qodix.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded hover:bg-surface-low transition-colors group"
          >
            <span className="text-[11px] text-outline">Powered by</span>
            <span className="text-[11px] font-bold text-on-surface-variant group-hover:text-primary transition-colors">Qodix</span>
          </a>
        </div>
      </aside>
    </>
  )
}
