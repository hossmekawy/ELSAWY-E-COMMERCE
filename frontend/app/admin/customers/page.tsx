'use client'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import Modal from '@/components/shared/Modal'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'

interface Customer {
  id: number | null
  type: 'registered' | 'guest'
  first_name: string
  last_name: string
  full_name: string
  email: string
  phone: string
  date_joined: string
  last_order_at: string | null
  is_staff: boolean
  is_business_customer: boolean
  order_count: number
  total_spent: string | number
}

export default function AdminCustomersPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [broadcastOpen, setBroadcastOpen] = useState(false)
  const [message, setMessage] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', page, search],
    queryFn: () => api.get('/admin/customers/', { headers, params: { page, search: search || undefined } }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const customers: Customer[] = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  const broadcast = useMutation({
    mutationFn: () => api.post('/admin/customers/broadcast-whatsapp/', {
      message,
      phones: Array.from(selected),
    }, { headers }),
    onSuccess: (res) => {
      toast.success(t(`تم جدولة الإرسال إلى ${res.data.queued} عميل`, `Queued for ${res.data.queued} customers`))
      setBroadcastOpen(false)
      setMessage('')
      setSelected(new Set())
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      toast.error(err?.response?.data?.detail || t('حدث خطأ', 'Error'))
    },
  })

  const toggleOne = (phone: string) => {
    if (!phone) return
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(phone)) next.delete(phone)
      else next.add(phone)
      return next
    })
  }

  const pagePhones = customers.map((c) => c.phone).filter(Boolean)
  const allSelectedOnPage = pagePhones.length > 0 && pagePhones.every((p) => selected.has(p))

  const toggleAllOnPage = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allSelectedOnPage) {
        pagePhones.forEach((p) => next.delete(p))
      } else {
        pagePhones.forEach((p) => next.add(p))
      }
      return next
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between mb-6 gap-4">
        <h1 className="text-xl font-bold text-on-surface">{t('العملاء', 'Customers')}</h1>
        <div className="flex items-center gap-3">
          {selected.size > 0 && (
            <button
              onClick={() => setBroadcastOpen(true)}
              className="bg-green-600 text-white px-4 py-2.5 rounded text-sm font-medium hover:bg-green-700 transition-colors">
              📢 {t(`إرسال واتساب (${selected.size})`, `Send WhatsApp (${selected.size})`)}
            </button>
          )}
          <div className="relative">
            <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder={t('بحث...', 'Search...')}
              className="border border-outline-variant rounded ps-9 pe-4 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white focus:outline-none" />
          </div>
        </div>
      </div>

      <div className="bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-low">
                <tr>
                  <th className="px-5 py-3 border-b border-outline-variant w-10">
                    <input type="checkbox" checked={allSelectedOnPage} onChange={toggleAllOnPage} className="rounded border-outline-variant" />
                  </th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الاسم', 'Name')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('البريد', 'Email')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('الهاتف', 'Phone')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('عدد الطلبات', 'Orders')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('إجمالي المشتريات', 'Total Spent')}</th>
                  <th className="text-start px-5 py-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant">{t('النوع', 'Type')}</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={`${c.type}-${c.id ?? c.phone}`} className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors">
                    <td className="px-5 py-3">
                      <input type="checkbox" checked={!!c.phone && selected.has(c.phone)} onChange={() => toggleOne(c.phone)}
                        disabled={!c.phone} className="rounded border-outline-variant" />
                    </td>
                    <td className="px-5 py-3 font-medium text-on-surface">{c.full_name || '—'}</td>
                    <td className="px-5 py-3 text-on-surface-variant font-mono">{c.email || '—'}</td>
                    <td className="px-5 py-3 text-on-surface-variant font-mono">{c.phone || '—'}</td>
                    <td className="px-5 py-3 text-on-surface-variant">{c.order_count}</td>
                    <td className="px-5 py-3 text-on-surface-variant font-mono">{Number(c.total_spent || 0).toLocaleString('ar-EG')} {t('ج.م', 'EGP')}</td>
                    <td className="px-5 py-3">
                      {c.is_staff ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">{t('مشرف', 'Admin')}</span>
                      ) : c.is_business_customer ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">{t('شركة', 'Business')}</span>
                      ) : c.type === 'guest' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">{t('زائر', 'Guest')}</span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-50 text-gray-600 border border-gray-200">{t('مسجل', 'Registered')}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-on-surface-variant">{t('لا توجد نتائج', 'No results')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}

      <Modal isOpen={broadcastOpen} onClose={() => setBroadcastOpen(false)} title={t('إرسال رسالة واتساب', 'Send WhatsApp Message')}>
        <div className="space-y-4">
          <p className="text-sm text-on-surface-variant">
            {t(`سيتم الإرسال إلى ${selected.size} عميل`, `Will be sent to ${selected.size} customer(s)`)}
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            placeholder={t('اكتب نص الرسالة هنا...', 'Write your message here...')}
            className="w-full border border-outline-variant rounded p-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none resize-none"
          />
          <Button variant="primary" fullWidth onClick={() => broadcast.mutate()} loading={broadcast.isPending} disabled={!message.trim()}>
            {t('إرسال', 'Send')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
