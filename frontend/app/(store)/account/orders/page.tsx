'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function MyOrdersPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const { t, lang } = useLanguage()

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login?next=/account/orders')
  }, [user, authLoading, router])

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => {
      const res = await api.get('/orders/my-orders/', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      return res.data
    },
    enabled: !!accessToken,
  })

  const orders = data?.results || data || []

  if (authLoading || isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{t('طلباتي', 'My Orders')}</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>{t('لا توجد طلبات', 'No orders yet')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order: { id: number; created_at: string; status: string; total: string; items: { product_name?: string; quantity: number }[] }) => (
            <div key={order.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-bold text-gray-900">#{order.id}</p>
                  <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString('ar-EG')}</p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="text-sm text-gray-600 mb-3">
                {order.items?.map((item, i) => (
                  <span key={i}>{item.product_name}{i < order.items.length - 1 ? '، ' : ''}</span>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <p className="font-bold text-primary">{formatPrice(order.total, lang)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
