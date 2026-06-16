'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

const STATUS_MAP: Record<string, { ar: string; en: string; color: string }> = {
  pending:    { ar: 'قيد الانتظار', en: 'Pending',    color: 'bg-amber-50 text-amber-700 border-amber-200' },
  confirmed:  { ar: 'مؤكد',         en: 'Confirmed',  color: 'bg-blue-50 text-blue-700 border-blue-200' },
  processing: { ar: 'جاري التجهيز', en: 'Processing', color: 'bg-primary/5 text-primary border-primary/20' },
  shipped:    { ar: 'تم الشحن',     en: 'Shipped',    color: 'bg-purple-50 text-purple-700 border-purple-200' },
  delivered:  { ar: 'تم التسليم',   en: 'Delivered',  color: 'bg-green-50 text-green-700 border-green-200' },
  cancelled:  { ar: 'ملغي',         en: 'Cancelled',  color: 'bg-secondary/5 text-secondary border-secondary/20' },
}

export default function MyOrdersPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const { t, lang } = useLanguage()

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login?next=/account/orders')
  }, [user, authLoading, router])

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders/my-orders/', {
      headers: { Authorization: `Bearer ${accessToken}` },
    }).then(r => r.data),
    enabled: !!accessToken,
  })

  const orders = data?.results || data || []

  if (authLoading || isLoading) {
    return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
  }

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-10 sm:py-16">

        {/* Header */}
        <div className="flex items-center gap-4 mb-8 border-b border-outline-variant pb-6">
          <Link href="/account"
            className="w-9 h-9 border border-outline-variant rounded-lg flex items-center justify-center text-on-surface-variant hover:text-primary hover:border-primary transition-colors flex-shrink-0">
            <svg className="w-4 h-4 rtl:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <div className="w-1 h-6 bg-primary rounded-full flex-shrink-0" />
              <h1 className="text-2xl sm:text-3xl font-bold text-on-surface leading-none">
                {t('طلباتي', 'My Orders')}
              </h1>
            </div>
            <p className="text-on-surface-variant text-sm ps-4 mt-0.5">
              {orders.length} {t('طلب', 'orders')}
            </p>
          </div>
        </div>

        {/* Empty state */}
        {orders.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-outline-variant rounded-lg">
            <svg className="w-16 h-16 text-on-surface-variant/20 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <p className="text-lg font-semibold text-on-surface-variant mb-2">
              {t('لا توجد طلبات بعد', 'No Orders Yet')}
            </p>
            <p className="text-on-surface-variant text-sm mb-6">
              {t('ابدأ التسوق وستظهر طلباتك هنا', 'Start shopping and your orders will appear here')}
            </p>
            <Link href="/products"
              className="inline-block bg-primary text-white font-medium px-8 py-3 rounded hover:bg-primary/90 transition-colors">
              {t('تصفح المنتجات', 'Browse Products')}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order: {
              id: number
              created_at: string
              status: string
              total: string
              items: { product_name?: string; quantity: number }[]
            }) => {
              const s = STATUS_MAP[order.status] || { ar: order.status, en: order.status, color: 'bg-surface-container text-on-surface-variant border-outline-variant' }
              return (
                <div key={order.id} className="bg-white border border-outline-variant rounded-lg hover:border-primary/30 transition-colors p-5">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-bold text-lg text-on-surface">#{order.id}</span>
                        <span className={`text-xs font-semibold px-2.5 py-0.5 border rounded-full ${s.color}`}>
                          {lang === 'ar' ? s.ar : s.en}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        {new Date(order.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
                          year: 'numeric', month: 'long', day: 'numeric'
                        })}
                      </p>
                    </div>
                    <p className="font-bold text-lg text-primary flex-shrink-0">
                      {formatPrice(parseFloat(order.total), lang)}
                    </p>
                  </div>

                  {/* Items */}
                  {order.items?.length > 0 && (
                    <div className="border-t border-outline-variant pt-3">
                      <p className="text-xs text-on-surface-variant mb-1">
                        {t('المنتجات', 'Items')}
                      </p>
                      <p className="text-sm text-on-surface leading-relaxed">
                        {order.items.map((item, i) => (
                          <span key={i}>
                            {item.product_name}
                            {item.quantity > 1 && <span className="text-primary/60"> ×{item.quantity}</span>}
                            {i < order.items.length - 1 ? ' — ' : ''}
                          </span>
                        ))}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
