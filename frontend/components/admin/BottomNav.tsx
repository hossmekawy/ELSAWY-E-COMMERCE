'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  HomeIcon, ShoppingBagIcon, ClipboardDocumentListIcon,
  ArchiveBoxIcon, Cog6ToothIcon,
} from '@heroicons/react/24/outline'
import {
  HomeIcon as HomeIconSolid, ShoppingBagIcon as ShoppingBagSolid,
  ClipboardDocumentListIcon as ClipboardSolid,
  ArchiveBoxIcon as ArchiveSolid, Cog6ToothIcon as CogSolid,
} from '@heroicons/react/24/solid'
import { clsx } from 'clsx'

const items = [
  { href: '/admin/dashboard', label: 'الرئيسية', Icon: HomeIcon,                  ActiveIcon: HomeIconSolid },
  { href: '/admin/products',  label: 'المنتجات',  Icon: ShoppingBagIcon,           ActiveIcon: ShoppingBagSolid },
  { href: '/admin/orders',    label: 'الطلبات',   Icon: ClipboardDocumentListIcon, ActiveIcon: ClipboardSolid },
  { href: '/admin/inventory', label: 'المخزون',   Icon: ArchiveBoxIcon,            ActiveIcon: ArchiveSolid },
  { href: '/admin/settings',  label: 'الإعدادات', Icon: Cog6ToothIcon,             ActiveIcon: CogSolid },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-outline-variant safe-area-pb">
      <div className="grid grid-cols-5 h-16">
        {items.map(({ href, label, Icon, ActiveIcon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          const Ic = active ? ActiveIcon : Icon
          return (
            <Link key={href} href={href}
              className={clsx(
                'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
                active ? 'text-primary' : 'text-outline hover:text-on-surface-variant'
              )}>
              <Ic className="w-5 h-5" />
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
