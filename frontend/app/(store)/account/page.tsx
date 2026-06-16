'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function AccountPage() {
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()
  const { t } = useLanguage()

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth/login?next=/account')
  }, [user, isLoading, router])

  if (isLoading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
  if (!user) return null

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || user.username[0]}`.toUpperCase()
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username

  const menuItems = [
    {
      href: '/account/orders',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      ),
      label: t('طلباتي', 'My Orders'),
      desc: t('تتبع حالة طلباتك', 'Track your order status'),
    },
    {
      href: '/services',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      label: t('طلب صيانة', 'Service Request'),
      desc: t('صيانة ماكينتك على يد متخصصين', 'Expert maintenance for your machine'),
    },
    {
      href: '/quote',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      label: t('طلب عرض سعر', 'Request a Quote'),
      desc: t('أسعار خاصة للكميات الكبيرة', 'Special prices for bulk orders'),
    },
  ]

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-lg mx-auto px-4 py-10 sm:py-16">

        {/* ── Profile card ── */}
        <div className="bg-white border border-outline-variant rounded-lg p-6 mb-4 shadow-card">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-primary">{initials}</span>
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-on-surface truncate">{fullName}</h1>
              <p className="text-on-surface-variant text-sm truncate">{user.email}</p>
              {user.phone && (
                <p className="text-on-surface-variant text-sm">{user.phone}</p>
              )}
            </div>
          </div>

          {/* Admin link */}
          {user.is_staff && (
            <Link href="/admin/dashboard"
              className="mt-4 flex items-center justify-center gap-2 w-full border border-primary/30 bg-primary/5 hover:bg-primary hover:text-white text-primary font-medium py-2.5 rounded transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {t('لوحة التحكم', 'Admin Panel')}
            </Link>
          )}
        </div>

        {/* ── Menu items ── */}
        <div className="space-y-2 mb-4">
          {menuItems.map((item) => (
            <Link key={item.href} href={item.href}
              className="group flex items-center gap-4 bg-white border border-outline-variant rounded-lg hover:border-primary/40 hover:shadow-card p-4 transition-all duration-200">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-on-surface leading-tight">{item.label}</p>
                <p className="text-xs text-on-surface-variant mt-0.5">{item.desc}</p>
              </div>
              <svg className="w-4 h-4 text-outline group-hover:text-primary transition-colors flex-shrink-0 rtl:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>

        {/* ── Sign out ── */}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 border border-secondary/30 bg-secondary/5 hover:bg-secondary/10 text-secondary font-medium py-3 rounded transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {t('تسجيل الخروج', 'Sign Out')}
        </button>

      </div>
    </div>
  )
}
