'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import toast from 'react-hot-toast'

const STATUS_OPTIONS = ['', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
const STATUS_LABELS: Record<string, string> = {
  '': 'الكل',
  pending: 'في الانتظار',
  confirmed: 'مؤكد',
  processing: 'قيد المعالجة',
  shipped: 'تم الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
}

const PAYMENT_OPTIONS = [
  { value: '', label: 'الكل / All' },
  { value: 'cash_on_delivery', label: 'الدفع عند الاستلام' },
  { value: 'instapay', label: 'InstaPay' },
  { value: 'vodafone_cash', label: 'فودافون كاش' },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'other', label: 'أخرى' },
]

interface StatCardProps {
  label: string
  value: string | number
  color: 'blue' | 'amber' | 'indigo' | 'green'
  icon: React.ReactNode
}

function StatCard({ label, value, color, icon }: StatCardProps) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    green: 'bg-green-50 text-green-700 border-green-100',
  }
  return (
    <div className={`rounded-xl border p-4 flex items-center gap-3 ${colors[color]}`}>
      <div className="text-2xl">{icon}</div>
      <div>
        <p className="text-xs font-medium opacity-75">{label}</p>
        <p className="text-lg font-bold">{value}</p>
      </div>
    </div>
  )
}

const STATUS_NEXT_OPTS: Record<string, { value: string; label: string }[]> = {
  pending:    [{ value: 'confirmed',  label: 'تأكيد' }, { value: 'cancelled', label: 'إلغاء' }],
  confirmed:  [{ value: 'processing', label: 'معالجة' }, { value: 'cancelled', label: 'إلغاء' }],
  processing: [{ value: 'shipped',    label: 'شحن' }, { value: 'cancelled', label: 'إلغاء' }],
  shipped:    [{ value: 'delivered',  label: 'تسليم' }],
  delivered:  [],
  cancelled:  [{ value: 'pending',    label: 'إعادة تفعيل' }],
}

function QuickStatusSelect({
  orderId, currentStatus, authHeader, onDone,
}: {
  orderId: number
  currentStatus: string
  authHeader: string
  onDone: () => void
}) {
  const [loading, setLoading] = useState(false)
  const nextOpts = STATUS_NEXT_OPTS[currentStatus] ?? []

  if (nextOpts.length === 0) {
    return <OrderStatusBadge status={currentStatus} />
  }

  const statusColors: Record<string, string> = {
    pending:    'bg-amber-50 border-amber-200 text-amber-800',
    confirmed:  'bg-blue-50 border-blue-200 text-blue-800',
    processing: 'bg-purple-50 border-purple-200 text-purple-800',
    shipped:    'bg-cyan-50 border-cyan-200 text-cyan-800',
    delivered:  'bg-green-50 border-green-200 text-green-800',
    cancelled:  'bg-red-50 border-red-200 text-red-800',
  }

  async function change(newStatus: string) {
    if (loading) return
    setLoading(true)
    try {
      await api.patch(`/admin/orders/${orderId}/`, { status: newStatus }, {
        headers: { Authorization: authHeader },
      })
      toast.success('تم تحديث الحالة')
      onDone()
    } catch {
      toast.error('فشل تحديث الحالة')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-1 flex-wrap">
      <OrderStatusBadge status={currentStatus} />
      {nextOpts.map(opt => (
        <button
          key={opt.value}
          onClick={() => change(opt.value)}
          disabled={loading}
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-all hover:opacity-80 disabled:opacity-40 whitespace-nowrap ${statusColors[opt.value]}`}
        >
          {loading ? '…' : opt.label}
        </button>
      ))}
    </div>
  )
}

export default function AdminOrdersPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }
  const authHeader = `Bearer ${accessToken}`

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const { data: stats } = useQuery({
    queryKey: ['admin-order-stats'],
    queryFn: () => api.get('/admin/orders/stats/', { headers }).then((r) => r.data),
    enabled: !!accessToken,
    staleTime: 30_000,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', page, status, debouncedSearch, paymentMethod],
    queryFn: () =>
      api.get('/admin/orders/', {
        headers,
        params: {
          page,
          status: status || undefined,
          search: debouncedSearch || undefined,
          payment_method: paymentMethod || undefined,
        },
      }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const orders = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-on-surface">{t('الطلبات', 'Orders')}</h1>
        <Link
          href="/admin/orders/new"
          className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('طلب جديد', 'New Order')}
        </Link>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={t('إجمالي الطلبات', 'Total Orders')}
          value={stats?.total ?? '—'}
          color="blue"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
        />
        <StatCard
          label={t('في الانتظار', 'Pending')}
          value={stats?.pending ?? '—'}
          color="amber"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label={t('طلبات اليوم', "Today's Orders")}
          value={stats?.today_count ?? '—'}
          color="indigo"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
        />
        <StatCard
          label={t('إجمالي الإيرادات', 'Total Revenue')}
          value={stats ? formatPrice(stats.total_revenue, lang) : '—'}
          color="green"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <svg
            className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant"
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('بحث بالاسم، الهاتف، رقم الطلب...', 'Search by name, phone, order #...')}
            className="w-full border border-outline-variant rounded-lg ps-9 pe-4 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white"
          />
        </div>

        {/* Status filter */}
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s] || s}
            </option>
          ))}
        </select>

        {/* Payment method filter */}
        <select
          value={paymentMethod}
          onChange={(e) => { setPaymentMethod(e.target.value); setPage(1) }}
          className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
        >
          {PAYMENT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-low">
                <tr>
                  {['#', t('العميل', 'Customer'), t('الهاتف', 'Phone'), t('المحافظة', 'City'),
                    t('الإجمالي', 'Total'), t('الدفع', 'Payment'), t('الحالة', 'Status'),
                    t('التاريخ', 'Date'), ''].map((h, i) => (
                    <th
                      key={i}
                      className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((order: {
                  id: number; full_name: string; email: string; phone: string
                  total: string; status: string; created_at: string
                  payment_method_display: string; governorate: string; city: string
                }) => (
                  <tr
                    key={order.id}
                    className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-on-surface-variant">#{order.id}</td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-on-surface">{order.full_name}</p>
                      {order.email && (
                        <p className="text-xs text-on-surface-variant">{order.email}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-on-surface-variant font-mono">{order.phone}</td>
                    <td className="px-5 py-3 text-on-surface-variant">{order.governorate || order.city}</td>
                    <td className="px-5 py-3 font-bold text-primary">{formatPrice(parseFloat(order.total), lang)}</td>
                    <td className="px-5 py-3 text-on-surface-variant text-xs">{order.payment_method_display}</td>
                    <td className="px-5 py-3">
                      <QuickStatusSelect
                        orderId={order.id}
                        currentStatus={order.status}
                        authHeader={authHeader}
                        onDone={() => {
                          qc.invalidateQueries({ queryKey: ['admin-orders'] })
                          qc.invalidateQueries({ queryKey: ['admin-order-stats'] })
                        }}
                      />
                    </td>
                    <td className="px-5 py-3 text-on-surface-variant">
                      {new Date(order.created_at).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-primary text-sm hover:underline font-medium"
                      >
                        {t('عرض', 'View')}
                      </Link>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center text-on-surface-variant">
                      {t('لا توجد طلبات', 'No orders found')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  )
}
