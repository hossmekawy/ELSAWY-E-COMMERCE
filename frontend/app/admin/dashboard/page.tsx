'use client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import StatCard from '@/components/admin/StatCard'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function DashboardPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/reports/sales/', { headers }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { data: recentOrders } = useQuery({
    queryKey: ['admin-recent-orders'],
    queryFn: () => api.get('/admin/orders/', { headers, params: { page_size: 5 } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const orders = recentOrders?.results || recentOrders || []

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>

  const statCards = [
    {
      title: t('إجمالي المبيعات', 'Total Revenue'),
      value: formatPrice(stats?.total_revenue || 0, lang),
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'primary' as const,
    },
    {
      title: t('الطلبات', 'Orders'),
      value: stats?.total_orders || 0,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      ),
      color: 'blue' as const,
    },
    {
      title: t('العملاء', 'Customers'),
      value: stats?.total_customers || 0,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      color: 'green' as const,
    },
    {
      title: t('المنتجات', 'Products'),
      value: stats?.total_products || 0,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      color: 'yellow' as const,
    },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('لوحة التحكم', 'Dashboard')}</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      {/* Recent orders */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">{t('أحدث الطلبات', 'Recent Orders')}</h2>
          <a href="/admin/orders" className="text-sm text-primary hover:underline">{t('عرض الكل', 'View All')}</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">#</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('العميل', 'Customer')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('المبلغ', 'Amount')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحالة', 'Status')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('التاريخ', 'Date')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map((order: { id: number; full_name: string; total: string; status: string; created_at: string }) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-mono text-gray-600">#{order.id}</td>
                  <td className="px-5 py-3 font-medium text-gray-900">{order.full_name}</td>
                  <td className="px-5 py-3 font-bold text-primary">{formatPrice(parseFloat(order.total), lang)}</td>
                  <td className="px-5 py-3"><OrderStatusBadge status={order.status} /></td>
                  <td className="px-5 py-3 text-gray-500">{new Date(order.created_at).toLocaleDateString('ar-EG')}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400">{t('لا توجد طلبات', 'No orders')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
