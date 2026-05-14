'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Badge from '@/components/shared/Badge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'

const STATUS_VARIANTS: Record<string, 'gray' | 'accent' | 'success' | 'warning' | 'danger'> = {
  new: 'accent',
  reviewed: 'warning',
  responded: 'success',
  converted: 'success',
  rejected: 'danger',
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
      <h1 className="text-2xl font-bold text-gray-900">{t('طلبات عروض الأسعار', 'Quote Requests')}</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">#</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الاسم', 'Name')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الشركة', 'Company')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الهاتف', 'Phone')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحالة', 'Status')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('التاريخ', 'Date')}</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {quotes.map((q: { id: number; full_name: string; company_name?: string; phone: string; status: string; created_at: string }) => (
                  <tr key={q.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-gray-600">#{q.id}</td>
                    <td className="px-5 py-3 font-medium text-gray-900">{q.full_name}</td>
                    <td className="px-5 py-3 text-gray-600">{q.company_name || '—'}</td>
                    <td className="px-5 py-3 font-mono text-gray-600">{q.phone}</td>
                    <td className="px-5 py-3"><Badge variant={STATUS_VARIANTS[q.status] || 'gray'} size="sm">{q.status}</Badge></td>
                    <td className="px-5 py-3 text-gray-500">{new Date(q.created_at).toLocaleDateString('ar-EG')}</td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/quotes/${q.id}`} className="text-primary text-sm hover:underline">{t('عرض', 'View')}</Link>
                    </td>
                  </tr>
                ))}
                {quotes.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-400">{t('لا توجد طلبات', 'No requests')}</td></tr>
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
