'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Badge from '@/components/shared/Badge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'

export default function AdminCustomersPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', page, search],
    queryFn: () => api.get('/admin/customers/', { headers, params: { page, search: search || undefined } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const customers = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">{t('العملاء', 'Customers')}</h1>
        <div className="relative">
          <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder={t('بحث...', 'Search...')}
            className="border border-gray-200 rounded-xl ps-9 pe-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الاسم', 'Name')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('البريد', 'Email')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الهاتف', 'Phone')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('تاريخ التسجيل', 'Joined')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('النوع', 'Type')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {customers.map((c: { id: number; first_name: string; last_name: string; email: string; phone: string; date_joined: string; is_staff: boolean; is_business_customer: boolean }) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-900">{c.first_name} {c.last_name}</td>
                    <td className="px-5 py-3 text-gray-600 font-mono">{c.email}</td>
                    <td className="px-5 py-3 text-gray-600 font-mono">{c.phone || '—'}</td>
                    <td className="px-5 py-3 text-gray-500">{new Date(c.date_joined).toLocaleDateString('ar-EG')}</td>
                    <td className="px-5 py-3">
                      {c.is_staff ? (
                        <Badge variant="danger" size="sm">{t('مشرف', 'Admin')}</Badge>
                      ) : c.is_business_customer ? (
                        <Badge variant="accent" size="sm">{t('شركة', 'Business')}</Badge>
                      ) : (
                        <Badge variant="gray" size="sm">{t('عادي', 'Regular')}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-gray-400">{t('لا توجد نتائج', 'No results')}</td></tr>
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
