'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Badge from '@/components/shared/Badge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import toast from 'react-hot-toast'

const STATUS_VARIANTS: Record<string, 'gray' | 'accent' | 'success' | 'warning' | 'danger'> = {
  new: 'accent',
  assigned: 'warning',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'gray',
}

export default function AdminServicesPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-services', page],
    queryFn: () => api.get('/admin/service-requests/', { headers, params: { page } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/admin/service-requests/${id}/`, { status }, { headers }),
    onSuccess: () => {
      toast.success(t('تم التحديث', 'Updated'))
      qc.invalidateQueries({ queryKey: ['admin-services'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const requests = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('طلبات الصيانة', 'Service Requests')}</h1>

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
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الماكينة', 'Machine')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الحالة', 'Status')}</th>
                  <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('التاريخ', 'Date')}</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {requests.map((r: { id: number; full_name: string; phone: string; machine_model: string; status: string; created_at: string }) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-gray-600">#{r.id}</td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900">{r.full_name}</p>
                      <p className="text-gray-400 font-mono">{r.phone}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{r.machine_model}</td>
                    <td className="px-5 py-3"><Badge variant={STATUS_VARIANTS[r.status] || 'gray'} size="sm">{r.status}</Badge></td>
                    <td className="px-5 py-3 text-gray-500">{new Date(r.created_at).toLocaleDateString('ar-EG')}</td>
                    <td className="px-5 py-3">
                      <select
                        value={r.status}
                        onChange={(e) => updateStatus.mutate({ id: r.id, status: e.target.value })}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {['new', 'assigned', 'in_progress', 'resolved', 'closed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-400">{t('لا توجد طلبات', 'No requests')}</td></tr>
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
