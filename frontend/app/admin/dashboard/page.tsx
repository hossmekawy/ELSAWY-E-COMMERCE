'use client'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import {
  ShoppingBagIcon, CurrencyDollarIcon, UsersIcon,
  ClockIcon, DocumentTextIcon, WrenchScrewdriverIcon,
  ArrowTrendingUpIcon, ArrowTrendingDownIcon, ArrowRightIcon,
} from '@heroicons/react/24/outline'

const STATUS_AR: Record<string, string> = {
  new: 'جديد', reviewed: 'مراجعة', responded: 'تم الرد',
  converted: 'تحوّل لطلب', rejected: 'مرفوض',
  pending: 'معلق', confirmed: 'مؤكد', processing: 'يُعالج',
  shipped: 'شُحن', delivered: 'مُسلَّم', cancelled: 'ملغي',
}
const QUOTE_STATUS_COLORS: Record<string, string> = {
  new: 'bg-amber-50 text-amber-700 border-amber-200',
  reviewed: 'bg-blue-50 text-blue-700 border-blue-200',
  responded: 'bg-green-50 text-green-700 border-green-200',
  converted: 'bg-purple-50 text-purple-700 border-purple-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
}
const SERVICE_STATUS_COLORS: Record<string, string> = {
  new: 'bg-amber-50 text-amber-700 border-amber-200',
  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-green-50 text-green-700 border-green-200',
  closed: 'bg-gray-50 text-gray-600 border-gray-200',
}

function TrendBadge({ value }: { value: number }) {
  if (value === 0) return <span className="text-xs text-on-surface-variant">= نفس الأمس</span>
  const up = value > 0
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? 'text-green-600' : 'text-red-500'}`}>
      {up ? <ArrowTrendingUpIcon className="w-3.5 h-3.5" /> : <ArrowTrendingDownIcon className="w-3.5 h-3.5" />}
      {up ? '+' : ''}{value} عن الأمس
    </span>
  )
}

function SectionHeader({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-variant">
      <h3 className="font-bold text-on-surface flex items-center gap-2 text-sm">
        <span className="w-1 h-4 bg-primary rounded-full inline-block flex-shrink-0" />
        {title}
      </h3>
      <Link href={href} className="text-xs text-primary hover:underline font-medium flex items-center gap-1">
        {label} <ArrowRightIcon className="w-3 h-3" />
      </Link>
    </div>
  )
}

function AlertCard({ count, label, href, color }: { count: number; label: string; href: string; color: string }) {
  if (count === 0) return null
  return (
    <Link href={href} className={`flex items-center justify-between px-4 py-3 rounded-lg border text-sm font-medium transition-opacity hover:opacity-80 ${color}`}>
      <span>{label}</span>
      <span className="font-bold text-lg leading-none">{count}</span>
    </Link>
  )
}

export default function DashboardPage() {
  const { accessToken } = useAuth()
  const { lang } = useLanguage()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: () => api.get('/admin/dashboard/stats/', { headers }).then(r => r.data),
    enabled: !!accessToken,
    refetchInterval: 60_000,
  })

  const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  if (isLoading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>

  const t = stats?.today || {}
  const totals = stats?.totals || {}
  const alerts = stats?.alerts || {}
  const recentOrders = stats?.recent_orders || []
  const recentQuotes = stats?.recent_quotes || []
  const recentService = stats?.recent_service || []

  const hasAlerts = alerts.pending_orders > 0 || alerts.low_stock > 0 || alerts.new_quotes > 0 || alerts.new_service > 0

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">لوحة التحكم</h1>
          <p className="text-xs text-on-surface-variant mt-0.5">{today}</p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-primary border border-outline-variant rounded-lg px-3 py-2 transition-colors hover:border-primary/40"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          تحديث
        </button>
      </div>

      {/* ── Alerts banner ── */}
      {hasAlerts && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <AlertCard count={alerts.pending_orders} label="طلبات معلقة" href="/admin/orders?status=pending" color="bg-amber-50 text-amber-800 border-amber-200" />
          <AlertCard count={alerts.new_quotes} label="عروض أسعار جديدة" href="/admin/quotes" color="bg-blue-50 text-blue-800 border-blue-200" />
          <AlertCard count={alerts.new_service} label="طلبات صيانة جديدة" href="/admin/services" color="bg-indigo-50 text-indigo-800 border-indigo-200" />
          <AlertCard count={alerts.low_stock} label="منتجات مخزون منخفض" href="/admin/inventory" color="bg-red-50 text-red-800 border-red-200" />
        </div>
      )}

      {/* ── Today KPIs ── */}
      <div>
        <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-widest mb-3 px-0.5">اليوم</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Today Revenue */}
          <div className="bg-white border border-outline-variant border-s-4 border-s-primary rounded-lg p-4 shadow-card hover:shadow-card-hover transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
                <CurrencyDollarIcon className="w-5 h-5" />
              </div>
              <TrendBadge value={Math.round(t.revenue_vs_yesterday || 0)} />
            </div>
            <p className="text-xs text-on-surface-variant mb-0.5">إيرادات اليوم</p>
            <p className="text-xl font-bold text-primary leading-tight">{formatPrice(t.revenue || 0, lang)}</p>
          </div>

          {/* Today Orders */}
          <div className="bg-white border border-outline-variant border-s-4 border-s-blue-500 rounded-lg p-4 shadow-card hover:shadow-card-hover transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
                <ShoppingBagIcon className="w-5 h-5" />
              </div>
              <TrendBadge value={t.orders_vs_yesterday || 0} />
            </div>
            <p className="text-xs text-on-surface-variant mb-0.5">طلبات اليوم</p>
            <p className="text-xl font-bold text-blue-700 leading-tight">{t.orders || 0}</p>
          </div>

          {/* New Customers Today */}
          <div className="bg-white border border-outline-variant border-s-4 border-s-green-500 rounded-lg p-4 shadow-card hover:shadow-card-hover transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center text-green-600 flex-shrink-0">
                <UsersIcon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-on-surface-variant mb-0.5">عملاء جدد اليوم</p>
            <p className="text-xl font-bold text-green-700 leading-tight">{alerts.new_customers_today || 0}</p>
          </div>

          {/* Pending Orders */}
          <div className="bg-white border border-outline-variant border-s-4 border-s-amber-400 rounded-lg p-4 shadow-card hover:shadow-card-hover transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center text-amber-600 flex-shrink-0">
                <ClockIcon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-on-surface-variant mb-0.5">طلبات تحتاج متابعة</p>
            <p className="text-xl font-bold text-amber-700 leading-tight">{alerts.pending_orders || 0}</p>
          </div>
        </div>
      </div>

      {/* ── All-time KPIs ── */}
      <div>
        <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-widest mb-3 px-0.5">الإجماليات</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-outline-variant rounded-lg p-4 shadow-card text-center">
            <p className="text-2xl font-bold text-primary">{formatPrice(totals.revenue || 0, lang)}</p>
            <p className="text-xs text-on-surface-variant mt-1">إجمالي الإيرادات</p>
          </div>
          <div className="bg-white border border-outline-variant rounded-lg p-4 shadow-card text-center">
            <p className="text-2xl font-bold text-blue-700">{totals.orders || 0}</p>
            <p className="text-xs text-on-surface-variant mt-1">إجمالي الطلبات</p>
          </div>
          <div className="bg-white border border-outline-variant rounded-lg p-4 shadow-card text-center">
            <p className="text-2xl font-bold text-green-700">{totals.customers || 0}</p>
            <p className="text-xs text-on-surface-variant mt-1">العملاء المسجلين</p>
          </div>
          <div className="bg-white border border-outline-variant rounded-lg p-4 shadow-card text-center">
            <p className="text-2xl font-bold text-on-surface">{totals.products || 0}</p>
            <p className="text-xs text-on-surface-variant mt-1">المنتجات النشطة</p>
          </div>
        </div>
      </div>

      {/* ── Status breakdown ── */}
      {stats?.status_breakdown && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant">
            <h3 className="font-bold text-on-surface text-sm flex items-center gap-2">
              <span className="w-1 h-4 bg-primary rounded-full inline-block" />
              توزيع حالات الطلبات
            </h3>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 divide-x divide-x-reverse divide-outline-variant/50">
            {Object.entries(stats.status_breakdown).map(([s, count]) => (
              <Link key={s} href={`/admin/orders?status=${s}`}
                className="flex flex-col items-center py-4 px-2 hover:bg-surface-low transition-colors">
                <p className="text-xl font-bold text-on-surface">{count as number}</p>
                <p className="text-[10px] text-on-surface-variant mt-0.5 text-center leading-tight">{STATUS_AR[s] || s}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Main content grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Recent Orders — spans 2 cols */}
        <div className="xl:col-span-2 bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
          <SectionHeader title="أحدث الطلبات" href="/admin/orders" label="عرض الكل" />
          {recentOrders.length === 0 ? (
            <p className="text-center py-10 text-on-surface-variant text-sm">لا توجد طلبات بعد</p>
          ) : (
            <>
              {/* Mobile */}
              <div className="sm:hidden divide-y divide-outline-variant/40">
                {recentOrders.map((o: { id: number; full_name: string; total: number; status: string; created_at: string }) => (
                  <Link key={o.id} href={`/admin/orders/${o.id}`}
                    className="flex items-center justify-between px-4 py-3 hover:bg-surface-low transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-mono text-on-surface-variant">#{o.id}</span>
                        <OrderStatusBadge status={o.status} />
                      </div>
                      <p className="font-medium text-on-surface text-sm truncate">{o.full_name}</p>
                    </div>
                    <p className="font-bold text-primary text-sm flex-shrink-0 ms-3">{formatPrice(o.total, lang)}</p>
                  </Link>
                ))}
              </div>
              {/* Desktop */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-low">
                    <tr>
                      {['#', 'العميل', 'المبلغ', 'الحالة', 'التاريخ', ''].map(h => (
                        <th key={h} className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((o: { id: number; full_name: string; total: number; status: string; created_at: string }) => (
                      <tr key={o.id} className="border-b border-outline-variant/40 hover:bg-surface-low transition-colors">
                        <td className="px-4 py-2.5 font-mono text-on-surface-variant text-xs">#{o.id}</td>
                        <td className="px-4 py-2.5 font-medium text-on-surface">{o.full_name}</td>
                        <td className="px-4 py-2.5 font-bold text-primary">{formatPrice(o.total, lang)}</td>
                        <td className="px-4 py-2.5"><OrderStatusBadge status={o.status} /></td>
                        <td className="px-4 py-2.5 text-on-surface-variant text-xs">{new Date(o.created_at).toLocaleDateString('ar-EG')}</td>
                        <td className="px-4 py-2.5">
                          <Link href={`/admin/orders/${o.id}`} className="text-primary text-xs hover:underline">عرض</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Right column: Quotes + Service */}
        <div className="space-y-5">

          {/* Recent Quotes */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
            <SectionHeader title="عروض الأسعار" href="/admin/quotes" label="عرض الكل" />
            {recentQuotes.length === 0 ? (
              <p className="text-center py-8 text-on-surface-variant text-xs">لا توجد طلبات</p>
            ) : (
              <div className="divide-y divide-outline-variant/40">
                {recentQuotes.map((q: { id: number; full_name: string; company_name?: string; phone: string; status: string; created_at: string }) => (
                  <Link key={q.id} href={`/admin/quotes/${q.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-surface-low transition-colors">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <DocumentTextIcon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{q.full_name}</p>
                      <p className="text-xs text-on-surface-variant truncate">{q.company_name || q.phone}</p>
                    </div>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border flex-shrink-0 ${QUOTE_STATUS_COLORS[q.status] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                      {STATUS_AR[q.status] || q.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Service Requests */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
            <SectionHeader title="طلبات الصيانة" href="/admin/services" label="عرض الكل" />
            {recentService.length === 0 ? (
              <p className="text-center py-8 text-on-surface-variant text-xs">لا توجد طلبات</p>
            ) : (
              <div className="divide-y divide-outline-variant/40">
                {recentService.map((s: { id: number; full_name: string; machine_model: string; phone: string; status: string; created_at: string }) => (
                  <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <WrenchScrewdriverIcon className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{s.full_name}</p>
                      <p className="text-xs text-on-surface-variant truncate">{s.machine_model || s.phone}</p>
                    </div>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border flex-shrink-0 ${SERVICE_STATUS_COLORS[s.status] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                      {STATUS_AR[s.status] || s.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
        <h3 className="font-bold text-on-surface text-sm flex items-center gap-2 mb-4">
          <span className="w-1 h-4 bg-primary rounded-full inline-block" />
          إجراءات سريعة
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            { label: '+ إضافة منتج', href: '/admin/products/new', color: 'bg-primary text-white hover:bg-primary/90' },
            { label: '+ إضافة طلب', href: '/admin/orders/new', color: 'bg-blue-600 text-white hover:bg-blue-700' },
            { label: 'عرض المخزون', href: '/admin/inventory', color: 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100' },
            { label: 'التقارير', href: '/admin/reports', color: 'bg-surface-low text-on-surface border border-outline-variant hover:bg-outline-variant/20' },
            { label: 'إعدادات الموقع', href: '/admin/settings', color: 'bg-surface-low text-on-surface border border-outline-variant hover:bg-outline-variant/20' },
          ].map(a => (
            <Link key={a.href} href={a.href}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${a.color}`}>
              {a.label}
            </Link>
          ))}
        </div>
      </div>

    </div>
  )
}
