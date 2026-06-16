'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ShoppingCartIcon, MagnifyingGlassIcon, Bars3Icon, XMarkIcon, UserIcon } from '@heroicons/react/24/outline'
import { useCart } from '@/lib/hooks/useCart'
import { useCartBump } from '@/lib/hooks/useCartBump'
import { useHasMounted } from '@/lib/hooks/useHasMounted'
import { useSiteSettings } from '@/lib/hooks/useProducts'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import LanguageToggle from '@/components/shared/LanguageToggle'
import SearchAutocomplete from './SearchAutocomplete'
import CartDrawer from './CartDrawer'
import { toWhatsAppLink } from '@/lib/utils/whatsapp'
import { cld } from '@/lib/utils/cloudinary'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { getItemCount } = useCart()
  const { user } = useAuth()
  const { t, lang } = useLanguage()
  const { data: settings } = useSiteSettings()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const logoUrl = settings?.logo || null
  const announcement = lang === 'ar'
    ? (settings?.announcement_ar || 'محمد الصاوي — متخصصون في ماكينات الخياطة والتطريز والقص الصناعية')
    : (settings?.announcement_en || 'Elsawy Group — Industrial Sewing, Embroidery & Cutting Machines')
  // The cart is persisted in localStorage and only exists on the client, so the
  // count must stay 0 until after mount — otherwise the badge <span> renders on
  // the client but not on the server, causing a hydration mismatch.
  const mounted = useHasMounted()
  const itemCount = mounted ? getItemCount() : 0
  const cartBump = useCartBump(itemCount)

  useEffect(() => {
    const handler = () => setCartOpen(true)
    window.addEventListener('toggle-cart', handler)
    return () => window.removeEventListener('toggle-cart', handler)
  }, [])

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const navLinks = [
    { href: '/products',          label: t('المنتجات', 'Products') },
    { href: '/categories',        label: t('الفئات', 'Categories') },
    { href: '/brands',            label: t('العلامات التجارية', 'Brands') },
    { href: '/production-lines',  label: t('دليل الإنتاج', 'Production Guide') },
    { href: '/services',          label: t('الصيانة', 'Services') },
    { href: '/quote',             label: t('طلب عرض سعر', 'Request Quote') },
    { href: '/about',             label: t('من نحن', 'About') },
  ]

  return (
    <>
      <header className={`sticky top-0 z-40 bg-white transition-shadow duration-200 ${scrolled ? 'shadow-md border-b border-outline-variant' : 'border-b border-outline-variant'}`}>
        {/* Announcement bar */}
        <div className="bg-primary text-white text-xs py-2 text-center px-4 truncate">
          <span className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse hidden sm:inline-block" />
            {announcement}
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse hidden sm:inline-block" />
          </span>
        </div>

        {/* Main navbar */}
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 flex-shrink-0">
              {logoUrl ? (
                <Image
                  src={cld(logoUrl, 'f_auto,q_auto,w_280')}
                  alt={t('محمد الصاوي', 'Elsawy Group')}
                  width={140} height={48}
                  className="object-contain max-h-12 w-auto"
                  priority
                  unoptimized={logoUrl.startsWith('data:')}
                />
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-primary rounded flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-base">م</span>
                  </div>
                  <div>
                    <div className="font-bold text-on-surface text-base leading-tight">{t('محمد الصاوي', 'Elsawy Group')}</div>
                    <div className="text-[11px] text-on-surface-variant">{t('للماكينات الصناعية', 'Industrial Machines')}</div>
                  </div>
                </div>
              )}
            </Link>

            {/* Desktop nav */}
            <div className="hidden lg:flex items-center gap-0.5">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-3 py-2 text-sm font-medium text-on-surface-variant hover:text-primary hover:bg-surface-low rounded transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1">
              {searchOpen ? (
                <SearchAutocomplete onClose={() => setSearchOpen(false)} />
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="p-2 rounded hover:bg-surface-low transition-colors"
                  aria-label={t('بحث', 'Search')}
                >
                  <MagnifyingGlassIcon className="h-5 w-5 text-on-surface-variant" />
                </button>
              )}

              <LanguageToggle />

              {/* Cart */}
              <button
                onClick={() => setCartOpen(true)}
                data-cart-icon-target
                className="relative p-2 rounded hover:bg-surface-low transition-colors"
                aria-label={t('سلة التسوق', 'Cart')}
              >
                <ShoppingCartIcon className={`h-5 w-5 text-on-surface-variant ${cartBump ? 'animate-cart-bump' : ''}`} />
                {itemCount > 0 && (
                  <span className={`absolute -top-0.5 -end-0.5 bg-primary-container text-white text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-bold ${cartBump ? 'animate-badge-pop' : ''}`}>
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </button>

              {/* User */}
              <Link
                href={user ? '/account' : '/auth/login'}
                className="p-2 rounded hover:bg-surface-low transition-colors"
                aria-label={t('الحساب', 'Account')}
              >
                <UserIcon className="h-5 w-5 text-on-surface-variant" />
              </Link>

              {/* Mobile menu toggle */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded hover:bg-surface-low transition-colors"
                aria-label="القائمة"
              >
                {mobileOpen
                  ? <XMarkIcon className="h-5 w-5 text-on-surface" />
                  : <Bars3Icon className="h-5 w-5 text-on-surface" />
                }
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-white flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-5 h-16 border-b border-outline-variant flex-shrink-0">
            <Link href="/" onClick={() => setMobileOpen(false)}>
              {logoUrl ? (
                <Image src={cld(logoUrl, 'f_auto,q_auto,w_280')} alt="Logo" width={110} height={36} className="object-contain max-h-10 w-auto" priority unoptimized={logoUrl.startsWith('data:')} />
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-primary rounded flex items-center justify-center">
                    <span className="text-white font-bold text-sm">م</span>
                  </div>
                  <span className="font-bold text-on-surface text-base">{t('محمد الصاوي', 'Elsawy Group')}</span>
                </div>
              )}
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-low transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Nav links */}
          <nav className="flex-1 overflow-y-auto divide-y divide-outline-variant/50">
            {[
              { href: '/products',         ar: 'المنتجات',          en: 'Products' },
              { href: '/categories',       ar: 'الفئات',            en: 'Categories' },
              { href: '/brands',           ar: 'العلامات التجارية', en: 'Brands' },
              { href: '/production-lines', ar: 'دليل خطوط الإنتاج', en: 'Production Guide' },
              { href: '/services',         ar: 'الصيانة والدعم',    en: 'Maintenance' },
              { href: '/quote',            ar: 'طلب عرض سعر',       en: 'Request Quote' },
              { href: '/about',            ar: 'من نحن',            en: 'About Us' },
              { href: '/contact',          ar: 'تواصل معنا',        en: 'Contact Us' },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-6 py-4 text-on-surface hover:text-primary hover:bg-surface-low transition-colors"
              >
                <span className="font-medium text-base">{t(link.ar, link.en)}</span>
                <svg className={`w-4 h-4 text-outline flex-shrink-0 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </nav>

          {/* Mobile footer */}
          <div className="px-5 py-5 border-t border-outline-variant space-y-3 flex-shrink-0">
            {(settings?.whatsapp || settings?.phone) && (
              <a
                href={toWhatsAppLink(settings?.whatsapp || settings?.phone || '')}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-green-600 text-white font-semibold py-3 rounded text-sm"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                واتساب
              </a>
            )}
            <Link
              href={user ? '/account' : '/auth/login'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 w-full border border-primary text-primary font-semibold py-3 rounded text-sm hover:bg-primary/5 transition-colors"
            >
              <UserIcon className="w-4 h-4" />
              {user ? t('حسابي', 'My Account') : t('تسجيل الدخول', 'Sign In')}
            </Link>
          </div>
        </div>
      )}

      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
