'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Button from '@/components/shared/Button'

export default function AccountPage() {
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()
  const { t } = useLanguage()

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth/login?next=/account')
  }, [user, isLoading, router])

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!user) return null

  const menuItems = [
    {
      href: '/account/orders',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      ),
      label: t('طلباتي', 'My Orders'),
      desc: t('تتبع حالة طلباتك', 'Track your order status'),
    },
    {
      href: '/services',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      label: t('طلب صيانة', 'Service Request'),
      desc: t('طلب خدمة صيانة لماكينتك', 'Request maintenance for your machine'),
    },
    {
      href: '/quote',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      label: t('طلب عرض سعر', 'Request a Quote'),
      desc: t('احصل على سعر مخصص', 'Get a custom price quote'),
    },
  ]

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Profile header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 flex items-center gap-4">
        <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
          {user.first_name?.[0] || user.username[0]}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 truncate">
            {user.first_name} {user.last_name}
          </h1>
          <p className="text-gray-500 text-sm truncate">{user.email}</p>
          {user.phone && <p className="text-gray-500 text-sm">{user.phone}</p>}
        </div>
        {user.is_staff && (
          <Link href="/admin/dashboard">
            <Button variant="outline" size="sm">{t('لوحة التحكم', 'Admin Panel')}</Button>
          </Link>
        )}
      </div>

      {/* Menu */}
      <div className="space-y-3 mb-6">
        {menuItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 hover:border-primary hover:shadow-sm transition-all group">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                {item.icon}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{item.label}</p>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
              <svg className="w-4 h-4 text-gray-400 rtl:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        ))}
      </div>

      <Button variant="outline" fullWidth onClick={logout} className="text-red-500 border-red-200 hover:bg-red-50">
        {t('تسجيل الخروج', 'Sign Out')}
      </Button>
    </div>
  )
}
