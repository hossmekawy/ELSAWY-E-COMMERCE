'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ShoppingCartIcon, MagnifyingGlassIcon, Bars3Icon, XMarkIcon, UserIcon } from '@heroicons/react/24/outline'
import { useCart } from '@/lib/hooks/useCart'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import LanguageToggle from '@/components/shared/LanguageToggle'
import CartDrawer from './CartDrawer'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const { getItemCount } = useCart()
  const { user } = useAuth()
  const { t } = useLanguage()
  const itemCount = getItemCount()

  const navLinks = [
    { href: '/products', label: t('المنتجات', 'Products') },
    { href: '/categories', label: t('الفئات', 'Categories') },
    { href: '/spare-parts', label: t('قطع الغيار', 'Spare Parts') },
    { href: '/services', label: t('الصيانة', 'Services') },
    { href: '/quote', label: t('طلب عرض سعر', 'Request Quote') },
    { href: '/about', label: t('من نحن', 'About') },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        {/* Top bar */}
        <div className="bg-primary text-white text-xs py-1.5 text-center">
          {t('مجموعة الصاوي — متخصصون في ماكينات الخياطة والتطريز والقص الصناعية', 'Elsawy Group — Industrial Sewing, Embroidery & Cutting Machines')}
        </div>

        {/* Main navbar */}
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 flex-shrink-0">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">م</span>
              </div>
              <div>
                <div className="font-bold text-primary text-base leading-tight">{t('مجموعة الصاوي', 'Elsawy Group')}</div>
                <div className="text-xs text-gray-500">{t('للماكينات الصناعية', 'Industrial Machines')}</div>
              </div>
            </Link>

            {/* Desktop nav */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-primary hover:bg-primary-50 rounded-lg transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {/* Search */}
              {searchOpen ? (
                <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-2">
                  <MagnifyingGlassIcon className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  <input
                    autoFocus
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQ.trim()) {
                        window.location.href = `/search?q=${encodeURIComponent(searchQ)}`
                      }
                      if (e.key === 'Escape') setSearchOpen(false)
                    }}
                    placeholder={t('ابحث...', 'Search...')}
                    className="bg-transparent text-sm outline-none w-40"
                  />
                  <button onClick={() => setSearchOpen(false)}>
                    <XMarkIcon className="h-4 w-4 text-gray-500" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  aria-label={t('بحث', 'Search')}
                >
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-700" />
                </button>
              )}

              <LanguageToggle />

              {/* Cart */}
              <button
                onClick={() => setCartOpen(true)}
                className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label={t('سلة التسوق', 'Cart')}
              >
                <ShoppingCartIcon className="h-5 w-5 text-gray-700" />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </button>

              {/* User */}
              <Link
                href={user ? '/account' : '/auth/login'}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label={t('الحساب', 'Account')}
              >
                <UserIcon className="h-5 w-5 text-gray-700" />
              </Link>

              {/* Mobile menu */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
                aria-label="القائمة"
              >
                {mobileOpen ? <XMarkIcon className="h-5 w-5" /> : <Bars3Icon className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile menu */}
          {mobileOpen && (
            <div className="lg:hidden py-3 border-t">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block px-4 py-3 text-sm font-medium text-gray-700 hover:text-primary hover:bg-primary-50 rounded-lg"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}
        </nav>
      </header>

      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
