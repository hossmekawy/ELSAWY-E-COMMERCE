'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'

const STATUS_COLORS: Record<string, string> = {
  new:       'bg-amber-50 text-amber-700 border border-amber-200',
  reviewed:  'bg-blue-50 text-blue-700 border border-blue-200',
  responded: 'bg-green-50 text-green-700 border border-green-200',
  converted: 'bg-purple-50 text-purple-700 border border-purple-200',
  rejected:  'bg-red-50 text-red-700 border border-red-200',
}

export default function AdminQuotesPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const [page, setPage] = useState(1)
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data, isLoading } = useQuery({
    queryKey: ['admin-quotes', page],
    queryFn: () => api.get('/admin/quotes/', { headers, params: { page } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const quotes = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('طلبات عروض الأسعار', 'Quote Requests')}</h1>
      </div>

      <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-low">
                <tr>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">#</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الاسم', 'Name')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الشركة', 'Company')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الهاتف', 'Phone')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الحالة', 'Status')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('التاريخ', 'Date')}</th>
                  <th className="px-5 py-3 border-b border-outline-variant"></th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q: { id: number; full_name: string; company_name?: string; phone: string; status: string; created_at: string }) => (
                  <tr key={q.id} className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors">
                    <td className="px-5 py-3 font-mono text-on-surface-variant">#{q.id}</td>
                    <td className="px-5 py-3 font-medium text-on-surface">{q.full_name}</td>
                    <td className="px-5 py-3 text-on-surface-variant">{q.company_name || '—'}</td>
                    <td className="px-5 py-3 font-mono text-on-surface-variant">{q.phone}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[q.status] || 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
                        {q.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-on-surface-variant">{new Date(q.created_at).toLocaleDateString('ar-EG')}</td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/quotes/${q.id}`} className="text-primary text-sm hover:underline font-medium">{t('عرض', 'View')}</Link>
                    </td>
                  </tr>
                ))}
                {quotes.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-on-surface-variant">{t('لا توجد طلبات', 'No requests')}</td></tr>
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
