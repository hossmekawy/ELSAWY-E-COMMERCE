'use client'
import { use, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

interface Props { params: Promise<{ id: string }> }

export default function AdminQuoteDetailPage({ params }: Props) {
  const { id } = use(params)
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [response, setResponse] = useState('')

  const { data: quote, isLoading } = useQuery({
    queryKey: ['admin-quote', id],
    queryFn: () => api.get(`/admin/quotes/${id}/`, { headers }).then((r) => r.data),
    enabled: !!accessToken,
  })

  const { mutate, isPending } = useMutation({
    mutationFn: () => api.post(`/admin/quotes/${id}/respond/`, { admin_response: response, status: 'responded' }, { headers }),
    onSuccess: () => {
      toast.success(t('تم إرسال الرد', 'Response sent'))
      qc.invalidateQueries({ queryKey: ['admin-quote', id] })
      setResponse('')
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!quote) return null

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('طلب عرض سعر', 'Quote Request')} #{quote.id}</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-4">
          <div><p className="text-gray-500">{t('الاسم', 'Name')}</p><p className="font-medium">{quote.full_name}</p></div>
          <div><p className="text-gray-500">{t('الشركة', 'Company')}</p><p className="font-medium">{quote.company_name || '—'}</p></div>
          <div><p className="text-gray-500">{t('الهاتف', 'Phone')}</p><p className="font-mono">{quote.phone}</p></div>
          <div><p className="text-gray-500">{t('البريد', 'Email')}</p><p className="font-mono">{quote.email}</p></div>
          <div><p className="text-gray-500">{t('الكمية', 'Quantity')}</p><p className="font-medium">{quote.quantity}</p></div>
          <div><p className="text-gray-500">{t('الحالة', 'Status')}</p><p className="font-medium">{quote.status}</p></div>
        </div>
        <div>
          <p className="text-gray-500 mb-1">{t('وصف المنتج', 'Product Description')}</p>
          <p className="bg-gray-50 rounded-lg p-3">{quote.product_description}</p>
        </div>
        {quote.notes && (
          <div>
            <p className="text-gray-500 mb-1">{t('ملاحظات', 'Notes')}</p>
            <p className="bg-gray-50 rounded-lg p-3 italic">{quote.notes}</p>
          </div>
        )}
        {quote.admin_response && (
          <div>
            <p className="text-gray-500 mb-1">{t('الرد السابق', 'Previous Response')}</p>
            <p className="bg-green-50 text-green-800 rounded-lg p-3">{quote.admin_response}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-bold text-gray-900 mb-3">{t('الرد على الطلب', 'Respond to Request')}</h2>
        <textarea
          rows={4}
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          placeholder={t('اكتب ردك هنا...', 'Write your response here...')}
          className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary mb-3"
        />
        <Button variant="primary" onClick={() => mutate()} loading={isPending} disabled={!response.trim()}>
          {t('إرسال الرد', 'Send Response')}
        </Button>
      </div>
    </div>
  )
}
