'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'

const STATUS_OPTIONS = ['', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrdersPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', page, status],
    queryFn: () => api.get('/admin/orders/', { headers, params: { page, status: status || undefined } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const orders = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('الطلبات', 'Orders')}</h1>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === '' ? t('الكل', 'All') : t(s, s)}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">#</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('العميل', 'Customer')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الهاتف', 'Phone')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الإجمالي', 'Total')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحالة', 'Status')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('التاريخ', 'Date')}</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order: { id: number; full_name: string; phone: string; total: string; status: string; created_at: string }) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-gray-600">#{order.id}</td>
                    <td className="px-5 py-3 font-medium text-gray-900">{order.full_name}</td>
                    <td className="px-5 py-3 text-gray-600 font-mono">{order.phone}</td>
                    <td className="px-5 py-3 font-bold text-primary">{formatPrice(parseFloat(order.total), lang)}</td>
                    <td className="px-5 py-3"><OrderStatusBadge status={order.status} /></td>
                    <td className="px-5 py-3 text-gray-500">{new Date(order.created_at).toLocaleDateString('ar-EG')}</td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/orders/${order.id}`} className="text-primary text-sm hover:underline">{t('عرض', 'View')}</Link>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-400">{t('لا توجد طلبات', 'No orders')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  )
}
