'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function AdminReportsPage() {
  const { accessToken } = useAuth()
  const { t, lang } = useLanguage()
  const [period, setPeriod] = useState('30')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data: sales, isLoading: salesLoading } = useQuery({
    queryKey: ['report-sales', period],
    queryFn: () => api.get('/admin/reports/sales/', { headers, params: { days: period } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { data: topProducts, isLoading: topLoading } = useQuery({
    queryKey: ['report-top-products', period],
    queryFn: () => api.get('/admin/reports/top-products/', { headers, params: { days: period } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const isLoading = salesLoading || topLoading

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('التقارير', 'Reports')}</h1>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="7">{t('آخر 7 أيام', 'Last 7 days')}</option>
          <option value="30">{t('آخر 30 يوم', 'Last 30 days')}</option>
          <option value="90">{t('آخر 90 يوم', 'Last 90 days')}</option>
          <option value="365">{t('آخر سنة', 'Last year')}</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: t('إجمالي المبيعات', 'Total Revenue'), value: formatPrice(sales?.total_revenue || 0, lang), color: 'text-primary' },
              { label: t('عدد الطلبات', 'Orders'), value: sales?.total_orders || 0, color: 'text-blue-600' },
              { label: t('متوسط قيمة الطلب', 'Avg Order Value'), value: formatPrice(sales?.avg_order_value || 0, lang), color: 'text-purple-600' },
              { label: t('عملاء جدد', 'New Customers'), value: sales?.new_customers || 0, color: 'text-green-600' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-5">
                <p className="text-sm text-gray-500 mb-1">{kpi.label}</p>
                <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Top products */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4">{t('أعلى المنتجات مبيعاً', 'Top Selling Products')}</h2>
            {!(topProducts || []).length ? (
              <p className="text-center text-gray-400 py-8">{t('لا توجد بيانات', 'No data')}</p>
            ) : (
              <div className="space-y-3">
                {(topProducts || []).slice(0, 10).map((p: { id: number; name_ar: string; total_sold: number; total_revenue: number }, i: number) => (
                  <div key={p.id} className="flex items-center gap-4">
                    <span className="w-6 text-center text-sm font-bold text-gray-400">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{p.name_ar}</p>
                    </div>
                    <div className="text-end flex-shrink-0">
                      <p className="font-bold text-primary">{formatPrice(p.total_revenue, lang)}</p>
                      <p className="text-xs text-gray-400">{p.total_sold} {t('وحدة', 'units')}</p>
                    </div>
                    <div className="w-24 bg-gray-100 rounded-full h-1.5 flex-shrink-0">
                      <div
                        className="bg-primary h-1.5 rounded-full"
                        style={{ width: `${Math.min(100, (p.total_sold / ((topProducts || [])[0]?.total_sold || 1)) * 100)}%` }}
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
