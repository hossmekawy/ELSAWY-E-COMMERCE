'use client'
import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

// ── Types ──────────────────────────────────────────────────────────────────
interface SalesData {
  total_revenue: number
  total_orders: number
  avg_order_value: number
  new_customers: number
  status_breakdown: Record<string, number>
}

interface TopProduct {
  id: number
  name_ar: string
  total_sold: number
  total_revenue: number
}

interface ChartData {
  labels: string[]
  values: number[]
  status_breakdown: Record<string, number>
  payment_breakdown: Record<string, number>
}

// ── Status & payment labels ────────────────────────────────────────────────
const STATUS_LABELS: Record<string, string> = {
  pending: 'في الانتظار',
  confirmed: 'مؤكد',
  processing: 'قيد المعالجة',
  shipped: 'تم الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  processing: '#8b5cf6',
  shipped: '#06b6d4',
  delivered: '#22c55e',
  cancelled: '#ef4444',
}

const PAYMENT_LABELS: Record<string, string> = {
  cash_on_delivery: 'الدفع عند الاستلام',
  instapay: 'InstaPay',
  vodafone_cash: 'فودافون كاش',
  bank_transfer: 'تحويل بنكي',
  other: 'أخرى',
}

const PAYMENT_COLORS: Record<string, string> = {
  cash_on_delivery: '#f59e0b',
  instapay: '#3b82f6',
  vodafone_cash: '#ef4444',
  bank_transfer: '#22c55e',
  other: '#6b7280',
}

// ── SVG Bar Chart ──────────────────────────────────────────────────────────
function BarChart({ labels, values }: { labels: string[]; values: number[] }) {
  const maxVal = Math.max(...values, 1)
  const chartH = 180
  const barAreaH = 140
  const leftPad = 60
  const rightPad = 10
  const topPad = 10
  const totalBars = labels.length
  const viewW = 800
  const barW = Math.max(2, Math.floor((viewW - leftPad - rightPad) / totalBars) - 2)
  const gap = Math.floor((viewW - leftPad - rightPad) / totalBars)

  // Y-axis labels
  const yTicks = 4
  const yStep = maxVal / yTicks

  // Show every Nth x-axis label to avoid overlap
  const showEvery = totalBars <= 14 ? 1 : totalBars <= 31 ? 2 : 7

  return (
    <svg
      viewBox={`0 0 ${viewW} ${chartH}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height: chartH }}
    >
      {/* Y-axis lines + labels */}
      {Array.from({ length: yTicks + 1 }, (_, i) => {
        const val = yStep * i
        const yPos = topPad + barAreaH - (barAreaH * i) / yTicks
        return (
          <g key={i}>
            <line
              x1={leftPad}
              x2={viewW - rightPad}
              y1={yPos}
              y2={yPos}
              stroke="#e5e7eb"
              strokeWidth={0.5}
            />
            <text
              x={leftPad - 4}
              y={yPos + 4}
              textAnchor="end"
              fontSize={9}
              fill="#9ca3af"
            >
              {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(0)}
            </text>
          </g>
        )
      })}

      {/* Bars */}
      {values.map((v, i) => {
        const barH = maxVal > 0 ? (v / maxVal) * barAreaH : 0
        const x = leftPad + i * gap + (gap - barW) / 2
        const y = topPad + barAreaH - barH
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={barW}
            height={barH}
            fill="#3b82f6"
            rx={1}
            opacity={0.85}
          >
            <title>{`${labels[i]}: ${v.toFixed(2)} EGP`}</title>
          </rect>
        )
      })}

      {/* X-axis labels */}
      {labels.map((label, i) => {
        if (i % showEvery !== 0) return null
        const x = leftPad + i * gap + gap / 2
        const shortLabel = label.slice(5) // MM-DD
        return (
          <text
            key={i}
            x={x}
            y={topPad + barAreaH + 16}
            textAnchor="middle"
            fontSize={8}
            fill="#6b7280"
          >
            {shortLabel}
          </text>
        )
      })}
    </svg>
  )
}

// ── Breakdown card ─────────────────────────────────────────────────────────
function BreakdownCard({
  title,
  data,
  labels,
  colors,
}: {
  title: string
  data: Record<string, number>
  labels: Record<string, string>
  colors: Record<string, string>
}) {
  const total = Object.values(data).reduce((a, b) => a + b, 0)
  const entries = Object.entries(data).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])

  return (
    <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
      <h3 className="text-sm font-bold text-on-surface mb-3">{title}</h3>
      {entries.length === 0 ? (
        <p className="text-xs text-on-surface-variant text-center py-4">لا توجد بيانات</p>
      ) : (
        <div className="space-y-2">
          {entries.map(([key, count]) => {
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <div key={key}>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="text-on-surface-variant">{labels[key] || key}</span>
                  <span className="font-medium text-on-surface">
                    {count} <span className="text-on-surface-variant">({pct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-surface-low border border-outline-variant rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: colors[key] || '#6b7280',
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── KPI Trend Arrow ────────────────────────────────────────────────────────
function TrendBadge({ pct }: { pct: number | null }) {
  if (pct === null) return null
  const up = pct >= 0
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded-full ${
        up ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      }`}
    >
      {up ? '↑' : '↓'} {Math.abs(pct).toFixed(1)}%
    </span>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────
export default function AdminReportsPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const [period, setPeriod] = useState('30')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: sales, isLoading: salesLoading } = useQuery<SalesData>({
    queryKey: ['report-sales', period],
    queryFn: () =>
      api.get('/admin/reports/sales/', { headers, params: { days: period } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { data: topProducts, isLoading: topLoading } = useQuery<TopProduct[]>({
    queryKey: ['report-top-products', period],
    queryFn: () =>
      api
        .get('/admin/reports/top-products/', { headers, params: { days: period } })
        .then((r) => r.data),
    enabled: !!accessToken,
  })

  const { data: chartData, isLoading: chartLoading } = useQuery<ChartData>({
    queryKey: ['report-chart', period],
    queryFn: () =>
      api
        .get('/admin/reports/sales-chart/', { headers, params: { days: period } })
        .then((r) => r.data),
    enabled: !!accessToken,
  })

  // Previous period (same duration) for trend comparison
  const prevPeriod = String(parseInt(period) * 2)
  const { data: salesPrev } = useQuery<SalesData>({
    queryKey: ['report-sales', prevPeriod],
    queryFn: () =>
      api.get('/admin/reports/sales/', { headers, params: { days: prevPeriod } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  function trendPct(current: number | undefined, prevTotal: number | undefined): number | null {
    if (!prevTotal || !current) return null
    // The previous period covers 2x the current period, so the "old half" revenue = prevTotal - current
    const old = prevTotal - current
    if (old <= 0) return null
    return ((current - old) / old) * 100
  }

  const isLoading = salesLoading || topLoading || chartLoading

  // ── CSV Export ────────────────────────────────────────────────────────────
  const exportCSV = useCallback(() => {
    if (!chartData) return
    const rows = [['التاريخ', 'الإيراد (ج.م)'], ...chartData.labels.map((l, i) => [l, chartData.values[i].toFixed(2)])]
    const csvContent = '﻿' + rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sales-report-${period}days.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [chartData, period])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 flex-wrap gap-3">
        <h1 className="text-xl font-bold text-on-surface">{t('التقارير', 'Reports')}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="border border-outline-variant rounded px-3 py-2 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none"
          >
            <option value="7">{t('آخر 7 أيام', 'Last 7 days')}</option>
            <option value="30">{t('آخر 30 يوم', 'Last 30 days')}</option>
            <option value="90">{t('آخر 90 يوم', 'Last 90 days')}</option>
            <option value="365">{t('آخر سنة', 'Last year')}</option>
          </select>
          <button
            onClick={exportCSV}
            disabled={!chartData}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-outline-variant rounded hover:bg-surface-low disabled:opacity-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            {t('تصدير CSV', 'Export CSV')}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: t('إجمالي المبيعات', 'Total Revenue'),
                value: formatPrice(sales?.total_revenue || 0, lang),
                color: 'text-primary',
                trend: trendPct(sales?.total_revenue, salesPrev?.total_revenue),
              },
              {
                label: t('عدد الطلبات', 'Orders'),
                value: sales?.total_orders || 0,
                color: 'text-blue-600',
                trend: trendPct(sales?.total_orders, salesPrev?.total_orders),
              },
              {
                label: t('متوسط قيمة الطلب', 'Avg Order Value'),
                value: formatPrice(sales?.avg_order_value || 0, lang),
                color: 'text-purple-600',
                trend: trendPct(sales?.avg_order_value, salesPrev?.avg_order_value),
              },
              {
                label: t('عملاء جدد', 'New Customers'),
                value: sales?.new_customers || 0,
                color: 'text-green-600',
                trend: trendPct(sales?.new_customers, salesPrev?.new_customers),
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-outline-variant rounded-lg shadow-card p-5"
              >
                <p className="text-sm text-on-surface-variant mb-1">{kpi.label}</p>
                <p className={`text-2xl font-bold ${kpi.color} mb-2`}>{kpi.value}</p>
                <TrendBadge pct={kpi.trend} />
              </div>
            ))}
          </div>

          {/* Revenue bar chart */}
          {chartData && chartData.labels.length > 0 && (
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <h2 className="text-base font-bold text-on-surface mb-4">
                {t('الإيرادات اليومية', 'Daily Revenue')}
              </h2>
              <BarChart labels={chartData.labels} values={chartData.values} />
            </div>
          )}

          {/* Breakdown cards */}
          {chartData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BreakdownCard
                title={t('حالة الطلبات', 'Order Status Breakdown')}
                data={chartData.status_breakdown}
                labels={STATUS_LABELS}
                colors={STATUS_COLORS}
              />
              <BreakdownCard
                title={t('طرق الدفع', 'Payment Method Breakdown')}
                data={chartData.payment_breakdown}
                labels={PAYMENT_LABELS}
                colors={PAYMENT_COLORS}
              />
            </div>
          )}

          {/* Top products */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
            <h2 className="text-lg font-bold text-on-surface mb-4">
              {t('أعلى المنتجات مبيعاً', 'Top Selling Products')}
            </h2>
            {!(topProducts || []).length ? (
              <p className="text-center text-on-surface-variant py-8">
                {t('لا توجد بيانات', 'No data')}
              </p>
            ) : (
              <div className="space-y-3">
                {(topProducts || []).slice(0, 10).map((p, i) => (
                  <div key={p.id} className="flex items-center gap-4">
                    <span className="w-6 text-center text-sm font-bold text-on-surface-variant">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-on-surface truncate">{p.name_ar}</p>
                    </div>
                    <div className="text-end flex-shrink-0">
                      <p className="font-bold text-primary">{formatPrice(p.total_revenue, lang)}</p>
                      <p className="text-xs text-on-surface-variant">
                        {p.total_sold} {t('وحدة', 'units')}
                      </p>
                    </div>
                    <div className="w-24 bg-surface-low border border-outline-variant rounded-full h-1.5 flex-shrink-0">
                      <div
                        className="bg-primary h-1.5 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (p.total_sold / ((topProducts || [])[0]?.total_sold || 1)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
