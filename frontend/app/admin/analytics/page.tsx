'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import {
  UsersIcon,
  EyeIcon,
  ShoppingCartIcon,
  ArrowTrendingUpIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  GlobeAltIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline'

// ── Types ──────────────────────────────────────────────────────────────────

interface Overview {
  today: { visitors: number; pageviews: number; vs_yesterday_visitors: number; vs_yesterday_pct: number | null }
  period: { days: number; visitors: number; pageviews: number; vs_prev_pct: number | null }
  devices: { mobile: number; tablet: number; desktop: number }
  sources: { source: string; visits: number }[]
  top_pages: { page_url: string; page_type: string; views: number; unique: number }[]
  page_types: Record<string, number>
  funnel: { product_views: number; cart_adds: number; checkout_starts: number; orders_completed: number }
}

interface ChartData { labels: string[]; pageviews: number[]; visitors: number[] }
interface ProductStat { id: number; name_ar: string; slug: string; views: number; unique_views: number }
interface FunnelStep { label: string; count: number; color: string; conversion: number | null }
interface FunnelData {
  steps: FunnelStep[]
  overall_conversion: number | null
  cart_abandonment: number | null
  has_visitor_data: boolean
  has_cart_tracking: boolean
  total_orders: number
}
interface Visitor { id: number; page_url: string; page_type: string; device_type: string; source: string; ip_address: string; user: string | null; timestamp: string }

// ── Helpers ────────────────────────────────────────────────────────────────

const PAGE_TYPE_LABELS: Record<string, string> = {
  home: 'الرئيسية', product: 'منتج', products_list: 'قائمة المنتجات',
  category: 'فئة', categories_list: 'الفئات', cart: 'السلة',
  checkout: 'الدفع', search: 'البحث', auth: 'تسجيل الدخول',
  account: 'الحساب', services: 'الصيانة', spare_parts: 'قطع الغيار',
  quote: 'عرض سعر', about: 'من نحن', contact: 'تواصل', other: 'أخرى',
}

const PAGE_TYPE_COLORS: Record<string, string> = {
  home: '#3b82f6', product: '#8b5cf6', products_list: '#a78bfa',
  category: '#06b6d4', categories_list: '#0891b2', cart: '#f59e0b',
  checkout: '#f97316', search: '#10b981', auth: '#6b7280',
  account: '#64748b', services: '#ef4444', spare_parts: '#dc2626',
  quote: '#22c55e', about: '#84cc16', contact: '#eab308', other: '#9ca3af',
}

function TrendBadge({ pct }: { pct: number | null }) {
  if (pct === null || pct === undefined) return null
  const up = pct >= 0
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded-full ${up ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
      {up ? '↑' : '↓'} {Math.abs(pct).toFixed(1)}%
    </span>
  )
}

// ── Line Chart (SVG) ───────────────────────────────────────────────────────

function LineChart({ labels, values, color = '#3b82f6' }: { labels: string[]; values: number[]; color?: string }) {
  if (!labels.length) return <p className="text-center text-xs text-on-surface-variant py-8">لا توجد بيانات بعد</p>
  const maxVal = Math.max(...values, 1)
  const W = 800; const H = 160; const padL = 50; const padR = 10; const padT = 10; const padB = 25
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const pts = values.map((v, i) => {
    const x = padL + (i / Math.max(values.length - 1, 1)) * plotW
    const y = padT + plotH - (v / maxVal) * plotH
    return `${x},${y}`
  })
  const area = `M${pts.join('L')}L${padL + plotW},${padT + plotH}L${padL},${padT + plotH}Z`
  const line = `M${pts.join('L')}`
  const showEvery = labels.length <= 14 ? 1 : labels.length <= 31 ? 2 : 7
  const yTicks = 4
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" style={{ height: H }}>
      {Array.from({ length: yTicks + 1 }, (_, i) => {
        const val = (maxVal / yTicks) * i
        const y = padT + plotH - (plotH * i) / yTicks
        return (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#e5e7eb" strokeWidth={0.5} />
            <text x={padL - 4} y={y + 4} textAnchor="end" fontSize={9} fill="#9ca3af">
              {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : Math.round(val)}
            </text>
          </g>
        )
      })}
      <path d={area} fill={color} opacity={0.1} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} />
      {values.map((v, i) => {
        const x = padL + (i / Math.max(values.length - 1, 1)) * plotW
        const y = padT + plotH - (v / maxVal) * plotH
        return <circle key={i} cx={x} cy={y} r={2.5} fill={color} />
      })}
      {labels.map((lbl, i) => {
        if (i % showEvery !== 0) return null
        const x = padL + (i / Math.max(labels.length - 1, 1)) * plotW
        return <text key={i} x={x} y={H - 5} textAnchor="middle" fontSize={8} fill="#6b7280">{lbl.slice(5)}</text>
      })}
    </svg>
  )
}

// ── Funnel ─────────────────────────────────────────────────────────────────

function FunnelChart({ steps }: { steps: FunnelStep[] }) {
  const anchorCount = steps[0]?.count || 0
  const maxCount = Math.max(...steps.map(s => s.count), 1)

  return (
    <div className="space-y-3">
      {steps.map((step, i) => {
        // Width relative to the highest count in the funnel (anchored to max so bars make sense)
        const width = step.count > 0 ? Math.min(100, Math.round((step.count / Math.max(anchorCount, maxCount)) * 100)) : 0
        const prevCount = i > 0 ? steps[i - 1].count : 0
        const dropPct = i > 0 && prevCount > 0 && step.count < prevCount
          ? Math.round(((prevCount - step.count) / prevCount) * 100)
          : null

        // Format conversion: show — when null (no baseline data)
        const convLabel = step.conversion === null
          ? '—'
          : `${step.conversion}%`

        return (
          <div key={i}>
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: step.color }}>
                  {i + 1}
                </span>
                <span className="text-sm font-medium text-on-surface truncate">{step.label}</span>
                {dropPct !== null && (
                  <span className="text-xs text-red-500 flex-shrink-0">↓ {dropPct}%</span>
                )}
              </div>
              <div className="text-end flex-shrink-0 ms-2">
                <span className="font-bold text-on-surface">{step.count.toLocaleString('ar-EG')}</span>
                <span className="text-xs text-on-surface-variant me-1"> ({convLabel})</span>
              </div>
            </div>
            <div className="w-full bg-surface-low border border-outline-variant rounded-full h-3 overflow-hidden">
              <div className="h-3 rounded-full transition-all duration-500"
                style={{ width: `${width}%`, backgroundColor: step.color }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Breakdown card ─────────────────────────────────────────────────────────

function BreakdownBar({ title, data, labels, colors }: {
  title: string; data: Record<string, number>; labels: Record<string, string>; colors: Record<string, string>
}) {
  const total = Object.values(data).reduce((a, b) => a + b, 0)
  const entries = Object.entries(data).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 8)
  return (
    <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
      <h3 className="text-sm font-bold text-on-surface mb-3">{title}</h3>
      {!entries.length
        ? <p className="text-xs text-on-surface-variant text-center py-4">لا توجد بيانات بعد</p>
        : (
          <div className="space-y-2">
            {entries.map(([key, count]) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0
              return (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-on-surface-variant">{labels[key] || key}</span>
                    <span className="font-medium text-on-surface">{count} <span className="text-on-surface-variant">({pct}%)</span></span>
                  </div>
                  <div className="w-full bg-surface-low border border-outline-variant rounded-full h-1.5">
                    <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: colors[key] || '#6b7280' }} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
}

// ── Device icon ────────────────────────────────────────────────────────────

function DeviceIcon({ type }: { type: string }) {
  if (type === 'mobile') return <DevicePhoneMobileIcon className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
  if (type === 'tablet') return <DevicePhoneMobileIcon className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />
  return <ComputerDesktopIcon className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return `منذ ${diff} ث`
  if (diff < 3600) return `منذ ${Math.floor(diff / 60)} د`
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} س`
  return `منذ ${Math.floor(diff / 86400)} يوم`
}

// ── Main page ──────────────────────────────────────────────────────────────

export default function AdminAnalyticsPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const [period, setPeriod] = useState('30')
  const [visitorDays, setVisitorDays] = useState('1')
  const [search, setSearch] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: overview, isLoading: ovLoading } = useQuery<Overview>({
    queryKey: ['analytics-overview', period],
    queryFn: () => api.get('/admin/analytics/overview/', { headers, params: { days: period } }).then(r => r.data),
    enabled: !!accessToken,
    refetchInterval: 60_000,
  })

  const { data: chart, isLoading: chartLoading } = useQuery<ChartData>({
    queryKey: ['analytics-chart', period],
    queryFn: () => api.get('/admin/analytics/chart/', { headers, params: { days: period } }).then(r => r.data),
    enabled: !!accessToken,
  })

  const { data: products } = useQuery<ProductStat[]>({
    queryKey: ['analytics-products', period],
    queryFn: () => api.get('/admin/analytics/products/', { headers, params: { days: period } }).then(r => r.data),
    enabled: !!accessToken,
  })

  const { data: funnel } = useQuery<FunnelData>({
    queryKey: ['analytics-funnel', period],
    queryFn: () => api.get('/admin/analytics/funnel/', { headers, params: { days: period } }).then(r => r.data),
    enabled: !!accessToken,
  })

  const { data: visitors, isLoading: visLoading } = useQuery<Visitor[]>({
    queryKey: ['analytics-visitors', visitorDays],
    queryFn: () => api.get('/admin/analytics/visitors/', { headers, params: { days: visitorDays } }).then(r => r.data),
    enabled: !!accessToken,
    refetchInterval: 30_000,
  })

  const isLoading = ovLoading || chartLoading

  const filteredVisitors = (visitors || []).filter(v =>
    !search || v.page_url.includes(search) || (v.user || '').includes(search) || (v.ip_address || '').includes(search)
  )

  // Device total for chart
  const deviceTotal = overview
    ? (overview.devices.mobile + overview.devices.tablet + overview.devices.desktop) || 1
    : 1

  const SOURCE_COLORS: Record<string, string> = {
    'مباشر': '#3b82f6', 'Google': '#ea4335', 'Facebook': '#1877f2',
    'Instagram': '#e1306c', 'YouTube': '#ff0000', 'TikTok': '#000000',
    'Twitter/X': '#1da1f2', 'WhatsApp': '#25d366', 'Bing': '#008272',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-on-surface">{t('تحليلات الزوار', 'Visitor Analytics')}</h1>
          <p className="text-xs text-on-surface-variant mt-0.5">{t('بيانات حية — تتحدث كل دقيقة', 'Live data — updates every minute')}</p>
        </div>
        <select
          value={period}
          onChange={e => setPeriod(e.target.value)}
          className="border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
        >
          <option value="1">{t('اليوم', 'Today')}</option>
          <option value="7">{t('آخر 7 أيام', 'Last 7 days')}</option>
          <option value="30">{t('آخر 30 يوم', 'Last 30 days')}</option>
          <option value="90">{t('آخر 90 يوم', 'Last 90 days')}</option>
          <option value="365">{t('آخر سنة', 'Last year')}</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                  <UsersIcon className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-xs text-on-surface-variant">{t('زوار اليوم', "Today's Visitors")}</p>
              </div>
              <p className="text-2xl font-bold text-blue-600">{(overview?.today.visitors || 0).toLocaleString('ar-EG')}</p>
              <div className="mt-2 flex items-center gap-1.5">
                <TrendBadge pct={overview?.today.vs_yesterday_pct ?? null} />
                <span className="text-xs text-on-surface-variant">{t('عن الأمس', 'vs yesterday')}</span>
              </div>
            </div>

            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center flex-shrink-0">
                  <EyeIcon className="w-4 h-4 text-purple-600" />
                </div>
                <p className="text-xs text-on-surface-variant">{t('مشاهدات الفترة', 'Period Pageviews')}</p>
              </div>
              <p className="text-2xl font-bold text-purple-600">{(overview?.period.pageviews || 0).toLocaleString('ar-EG')}</p>
              <p className="text-xs text-on-surface-variant mt-2">{(overview?.period.visitors || 0).toLocaleString('ar-EG')} {t('زائر فريد', 'unique visitors')}</p>
            </div>

            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <ShoppingCartIcon className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-xs text-on-surface-variant">{t('إضافات للسلة', 'Cart Adds')}</p>
              </div>
              <p className="text-2xl font-bold text-amber-600">{(overview?.funnel.cart_adds || 0).toLocaleString('ar-EG')}</p>
              <p className="text-xs text-on-surface-variant mt-2">{t('من أصل', 'out of')} {(overview?.funnel.product_views || 0).toLocaleString('ar-EG')} {t('مشاهدة منتج', 'product views')}</p>
            </div>

            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
                  <ArrowTrendingUpIcon className="w-4 h-4 text-green-600" />
                </div>
                <p className="text-xs text-on-surface-variant">{t('نسبة التحويل', 'Conversion Rate')}</p>
              </div>
              <p className="text-2xl font-bold text-green-600">
                {funnel?.overall_conversion !== null && funnel?.overall_conversion !== undefined
                  ? `${funnel.overall_conversion}%` : '—'}
              </p>
              <p className="text-xs text-on-surface-variant mt-2">
                {(funnel?.total_orders ?? overview?.funnel.orders_completed ?? 0).toLocaleString('ar-EG')} {t('طلب مكتمل', 'completed orders')}
              </p>
            </div>
          </div>

          {/* Visitors chart */}
          {chart && chart.labels.length > 0 && (
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-1">{t('الزوار والمشاهدات اليومية', 'Daily Visitors & Pageviews')}</h2>
              <div className="flex gap-4 mb-4 text-xs">
                <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded-full inline-block bg-blue-500" />{t('زوار', 'Visitors')}</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded-full inline-block bg-purple-400" />{t('مشاهدات', 'Pageviews')}</span>
              </div>
              <div className="relative">
                <LineChart labels={chart.labels} values={chart.visitors} color="#3b82f6" />
                <div className="mt-2 opacity-60">
                  <LineChart labels={chart.labels} values={chart.pageviews} color="#8b5cf6" />
                </div>
              </div>
            </div>
          )}

          {/* Funnel + Sources */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Conversion Funnel */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <FunnelIcon className="w-5 h-5 text-primary flex-shrink-0" />
                <h2 className="text-base font-bold text-on-surface">{t('قمع التحويل', 'Conversion Funnel')}</h2>
              </div>
              {funnel
                ? (
                  <>
                    {!funnel.has_visitor_data && (
                      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
                        ⚡ بيانات التتبع حديثة — نسب التحويل ستظهر مع زيادة الزيارات المسجّلة
                      </p>
                    )}
                    {!funnel.has_cart_tracking && funnel.total_orders > 0 && (
                      <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-3 py-2 mb-3">
                        📦 إجمالي الطلبات في الفترة: <strong>{funnel.total_orders}</strong> — تتبع سلة التسوق سيبدأ مع الزيارات الجديدة
                      </p>
                    )}
                    <FunnelChart steps={funnel.steps} />
                    <div className="mt-4 pt-4 border-t border-outline-variant grid grid-cols-2 gap-3">
                      <div className="bg-green-50 rounded-lg p-3 text-center">
                        <p className="text-lg font-bold text-green-600">
                          {funnel.overall_conversion !== null ? `${funnel.overall_conversion}%` : '—'}
                        </p>
                        <p className="text-xs text-green-700">{t('معدل التحويل الكلي', 'Overall Conversion')}</p>
                      </div>
                      <div className="bg-red-50 rounded-lg p-3 text-center">
                        <p className="text-lg font-bold text-red-600">
                          {funnel.cart_abandonment !== null ? `${funnel.cart_abandonment}%` : '—'}
                        </p>
                        <p className="text-xs text-red-700">{t('نسبة التخلي عن السلة', 'Cart Abandonment')}</p>
                      </div>
                    </div>
                  </>
                )
                : <p className="text-center text-xs text-on-surface-variant py-8">لا توجد بيانات بعد</p>}
            </div>

            {/* Traffic Sources */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <GlobeAltIcon className="w-5 h-5 text-primary flex-shrink-0" />
                <h2 className="text-base font-bold text-on-surface">{t('مصادر الزيارات', 'Traffic Sources')}</h2>
              </div>
              {!(overview?.sources || []).length
                ? <p className="text-center text-xs text-on-surface-variant py-8">لا توجد بيانات بعد</p>
                : (
                  <div className="space-y-2">
                    {(overview?.sources || []).map(s => {
                      const total = (overview?.sources || []).reduce((a, b) => a + b.visits, 0) || 1
                      const pct = Math.round((s.visits / total) * 100)
                      const color = SOURCE_COLORS[s.source] || '#6b7280'
                      return (
                        <div key={s.source}>
                          <div className="flex justify-between text-xs mb-0.5">
                            <span className="text-on-surface-variant">{s.source}</span>
                            <span className="font-medium text-on-surface">{s.visits.toLocaleString('ar-EG')} <span className="text-on-surface-variant">({pct}%)</span></span>
                          </div>
                          <div className="w-full bg-surface-low border border-outline-variant rounded-full h-1.5">
                            <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
            </div>
          </div>

          {/* Devices + Page Types */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Devices */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h3 className="text-sm font-bold text-on-surface mb-4">{t('الأجهزة', 'Devices')}</h3>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { key: 'mobile', label: t('موبايل', 'Mobile'), icon: <DevicePhoneMobileIcon className="w-5 h-5" />, color: 'text-blue-600 bg-blue-50' },
                  { key: 'tablet', label: t('تابلت', 'Tablet'), icon: <DevicePhoneMobileIcon className="w-5 h-5" />, color: 'text-purple-600 bg-purple-50' },
                  { key: 'desktop', label: t('كمبيوتر', 'Desktop'), icon: <ComputerDesktopIcon className="w-5 h-5" />, color: 'text-gray-600 bg-gray-50' },
                ].map(d => {
                  const count = overview?.devices[d.key as keyof typeof overview.devices] || 0
                  const pct = Math.round((count / deviceTotal) * 100)
                  return (
                    <div key={d.key} className={`rounded-lg p-3 text-center ${d.color.split(' ')[1]}`}>
                      <div className={`flex justify-center mb-1 ${d.color.split(' ')[0]}`}>{d.icon}</div>
                      <p className={`text-lg font-bold ${d.color.split(' ')[0]}`}>{pct}%</p>
                      <p className="text-xs text-on-surface-variant">{d.label}</p>
                      <p className="text-xs text-on-surface-variant">{count.toLocaleString('ar-EG')}</p>
                    </div>
                  )
                })}
              </div>
              {/* device bar */}
              <div className="flex rounded-full overflow-hidden h-3">
                {[
                  { count: overview?.devices.mobile || 0, color: '#3b82f6' },
                  { count: overview?.devices.tablet || 0, color: '#8b5cf6' },
                  { count: overview?.devices.desktop || 0, color: '#6b7280' },
                ].map((d, i) => (
                  <div key={i} style={{ width: `${Math.round((d.count / deviceTotal) * 100)}%`, backgroundColor: d.color }} />
                ))}
              </div>
            </div>

            {/* Page type breakdown */}
            <BreakdownBar
              title={t('أنواع الصفحات المُزارة', 'Page Type Breakdown')}
              data={overview?.page_types || {}}
              labels={PAGE_TYPE_LABELS}
              colors={PAGE_TYPE_COLORS}
            />
          </div>

          {/* Top pages + Top products */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top pages */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('أكثر الصفحات زيارةً', 'Most Visited Pages')}</h2>
              {!(overview?.top_pages || []).length
                ? <p className="text-center text-xs text-on-surface-variant py-8">لا توجد بيانات بعد</p>
                : (
                  <div className="space-y-2">
                    {(overview?.top_pages || []).slice(0, 10).map((p, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="w-5 text-xs font-bold text-on-surface-variant text-center flex-shrink-0">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-on-surface truncate">{p.page_url || '/'}</p>
                          <p className="text-[10px] text-on-surface-variant">{PAGE_TYPE_LABELS[p.page_type] || p.page_type}</p>
                        </div>
                        <div className="text-end flex-shrink-0">
                          <p className="text-xs font-bold text-primary">{p.views}</p>
                          <p className="text-[10px] text-on-surface-variant">{p.unique} {t('فريد', 'unique')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            {/* Top product views */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">{t('أكثر المنتجات مشاهدةً', 'Most Viewed Products')}</h2>
              {!(products || []).length
                ? <p className="text-center text-xs text-on-surface-variant py-8">لا توجد بيانات بعد</p>
                : (
                  <div className="space-y-2">
                    {(products || []).slice(0, 10).map((p, i) => (
                      <div key={p.id} className="flex items-center gap-3">
                        <span className="w-5 text-xs font-bold text-on-surface-variant text-center flex-shrink-0">{i + 1}</span>
                        <p className="flex-1 text-xs font-medium text-on-surface truncate min-w-0">{p.name_ar}</p>
                        <div className="text-end flex-shrink-0">
                          <p className="text-xs font-bold text-purple-600">{p.views}</p>
                          <p className="text-[10px] text-on-surface-variant">{p.unique_views} {t('فريد', 'unique')}</p>
                        </div>
                        <div className="w-16 bg-surface-low border border-outline-variant rounded-full h-1.5 flex-shrink-0">
                          <div className="bg-purple-500 h-1.5 rounded-full" style={{
                            width: `${Math.min(100, (p.views / ((products || [])[0]?.views || 1)) * 100)}%`
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          </div>

          {/* Live Visitors */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <h2 className="text-base font-bold text-on-surface">{t('آخر الزيارات', 'Recent Visitors')}</h2>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <MagnifyingGlassIcon className="w-3.5 h-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={t('بحث...', 'Search...')}
                    className="border border-outline-variant rounded ps-7 pe-3 py-1.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none bg-white"
                  />
                </div>
                <select
                  value={visitorDays}
                  onChange={e => setVisitorDays(e.target.value)}
                  className="border border-outline-variant rounded px-2 py-1.5 text-xs focus:ring-1 focus:ring-primary bg-white focus:outline-none"
                >
                  <option value="1">{t('اليوم', 'Today')}</option>
                  <option value="3">{t('3 أيام', '3 days')}</option>
                  <option value="7">{t('7 أيام', '7 days')}</option>
                </select>
              </div>
            </div>

            {visLoading
              ? <div className="flex justify-center py-8"><LoadingSpinner /></div>
              : !filteredVisitors.length
                ? <p className="text-center text-xs text-on-surface-variant py-8">لا توجد زيارات بعد</p>
                : (
                  <div className="overflow-x-auto -mx-5 px-5">
                    <table className="w-full text-xs min-w-[540px]">
                      <thead>
                        <tr className="border-b border-outline-variant text-on-surface-variant">
                          <th className="text-start pb-2 font-medium pe-3">{t('الصفحة', 'Page')}</th>
                          <th className="text-start pb-2 font-medium pe-3">{t('النوع', 'Type')}</th>
                          <th className="text-start pb-2 font-medium pe-3">{t('الجهاز', 'Device')}</th>
                          <th className="text-start pb-2 font-medium pe-3">{t('المصدر', 'Source')}</th>
                          <th className="text-start pb-2 font-medium pe-3">{t('IP', 'IP')}</th>
                          <th className="text-start pb-2 font-medium">{t('الوقت', 'Time')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredVisitors.slice(0, 50).map(v => (
                          <tr key={v.id} className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors">
                            <td className="py-2 pe-3 max-w-[180px]">
                              <p className="truncate text-on-surface font-medium">{v.page_url || '/'}</p>
                              {v.user && <p className="text-on-surface-variant">{v.user}</p>}
                            </td>
                            <td className="py-2 pe-3 text-on-surface-variant whitespace-nowrap">
                              {PAGE_TYPE_LABELS[v.page_type] || v.page_type}
                            </td>
                            <td className="py-2 pe-3">
                              <div className="flex items-center gap-1">
                                <DeviceIcon type={v.device_type} />
                                <span className="text-on-surface-variant capitalize">{v.device_type}</span>
                              </div>
                            </td>
                            <td className="py-2 pe-3 text-on-surface-variant whitespace-nowrap">{v.source || 'مباشر'}</td>
                            <td className="py-2 pe-3 text-on-surface-variant font-mono">{v.ip_address || '—'}</td>
                            <td className="py-2 text-on-surface-variant whitespace-nowrap">{timeAgo(v.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
          </div>
        </>
      )}
    </div>
  )
}
