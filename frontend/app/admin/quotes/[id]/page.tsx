'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import { toWhatsAppLink } from '@/lib/utils/whatsapp'
import toast from 'react-hot-toast'
import { ArrowRightIcon, PhoneIcon, EnvelopeIcon, BuildingOfficeIcon } from '@heroicons/react/24/outline'

interface Props { params: { id: string } }

const STATUS_AR: Record<string, string> = {
  new: 'جديد', reviewed: 'تمت المراجعة', responded: 'تم الرد',
  converted: 'تحوّل لطلب', rejected: 'مرفوض',
}
const STATUS_COLORS: Record<string, string> = {
  new: 'bg-amber-50 text-amber-700 border-amber-200',
  reviewed: 'bg-blue-50 text-blue-700 border-blue-200',
  responded: 'bg-green-50 text-green-700 border-green-200',
  converted: 'bg-purple-50 text-purple-700 border-purple-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
}

export default function AdminQuoteDetailPage({ params }: Props) {
  const { id } = params
  const { accessToken } = useAuth()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [response, setResponse] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('responded')

  const { data: quote, isLoading } = useQuery({
    queryKey: ['admin-quote', id],
    queryFn: () => api.get(`/admin/quotes/${id}/`, { headers }).then(r => r.data),
    enabled: !!accessToken,
  })

  const { mutate: sendResponse, isPending } = useMutation({
    mutationFn: () => api.patch(`/admin/quotes/${id}/respond/`, { admin_response: response, status: selectedStatus }, { headers }),
    onSuccess: () => {
      toast.success('✅ تم إرسال الرد عبر واتساب')
      qc.invalidateQueries({ queryKey: ['admin-quote', id] })
      setResponse('')
    },
    onError: () => toast.error('حدث خطأ في الإرسال'),
  })

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!quote) return null

  const statusColor = STATUS_COLORS[quote.status] || 'bg-gray-50 text-gray-600 border-gray-200'

  return (
    <div className="max-w-3xl space-y-5">

      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/quotes" className="p-2 rounded-lg border border-outline-variant hover:bg-surface-low transition-colors text-on-surface-variant hover:text-on-surface">
          <ArrowRightIcon className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-lg font-bold text-on-surface">طلب عرض سعر #{quote.id}</h1>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${statusColor}`}>
              {STATUS_AR[quote.status] || quote.status}
            </span>
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {new Date(quote.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>

      {/* Client info */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant bg-surface-low">
          <h2 className="font-bold text-on-surface text-sm flex items-center gap-2">
            <span className="w-1 h-4 bg-primary rounded-full" />
            بيانات العميل
          </h2>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0 mt-0.5">
              <span className="text-sm font-bold">{quote.full_name?.[0]}</span>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant mb-0.5">الاسم الكامل</p>
              <p className="font-semibold text-on-surface">{quote.full_name}</p>
            </div>
          </div>
          {quote.company_name && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-surface-low rounded-lg flex items-center justify-center text-on-surface-variant flex-shrink-0 mt-0.5">
                <BuildingOfficeIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-on-surface-variant mb-0.5">الشركة</p>
                <p className="font-medium text-on-surface">{quote.company_name}</p>
              </div>
            </div>
          )}
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center text-green-600 flex-shrink-0 mt-0.5">
              <PhoneIcon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-on-surface-variant mb-0.5">رقم الهاتف</p>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-mono font-medium text-on-surface">{quote.phone}</p>
                <a
                  href={toWhatsAppLink(quote.phone, `مرحباً ${quote.full_name}، بخصوص طلب عرض السعر رقم #${quote.id}`)}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs bg-green-600 text-white px-2.5 py-1 rounded-full hover:bg-green-700 transition-colors"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  واتساب
                </a>
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0 mt-0.5">
              <EnvelopeIcon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-on-surface-variant mb-0.5">البريد الإلكتروني</p>
              <a href={`mailto:${quote.email}`} className="font-mono text-primary hover:underline text-sm">{quote.email}</a>
            </div>
          </div>
          <div>
            <p className="text-xs text-on-surface-variant mb-0.5">الكمية المطلوبة</p>
            <p className="font-bold text-on-surface text-lg">{quote.quantity} <span className="text-sm font-normal text-on-surface-variant">وحدة</span></p>
          </div>
        </div>
      </div>

      {/* Request details */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant bg-surface-low">
          <h2 className="font-bold text-on-surface text-sm flex items-center gap-2">
            <span className="w-1 h-4 bg-primary rounded-full" />
            تفاصيل الطلب
          </h2>
        </div>
        <div className="p-5 space-y-4 text-sm">
          {(quote.product_description || quote.product) && (
            <div>
              <p className="text-xs text-on-surface-variant mb-1.5">المنتج / الوصف</p>
              <div className="bg-surface-low border border-outline-variant rounded-lg p-3 text-on-surface leading-relaxed">
                {quote.product ? (
                  <Link href={`/admin/products/${quote.product}`} className="text-primary hover:underline font-medium">
                    منتج #{quote.product}
                  </Link>
                ) : quote.product_description}
              </div>
            </div>
          )}
          {quote.notes && (
            <div>
              <p className="text-xs text-on-surface-variant mb-1.5">ملاحظات إضافية</p>
              <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 text-on-surface leading-relaxed italic">
                {quote.notes}
              </div>
            </div>
          )}
          {quote.admin_response && (
            <div>
              <p className="text-xs text-on-surface-variant mb-1.5">الرد السابق</p>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-800 leading-relaxed">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  <span className="text-xs font-semibold">تم الإرسال عبر واتساب</span>
                </div>
                {quote.admin_response}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Response form */}
      <div className="bg-white border border-outline-variant rounded-lg shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant bg-surface-low">
          <h2 className="font-bold text-on-surface text-sm flex items-center gap-2">
            <span className="w-1 h-4 bg-green-500 rounded-full" />
            إرسال رد عبر واتساب
          </h2>
        </div>
        <div className="p-5 space-y-4">
          {/* Status selector */}
          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-2">تغيير الحالة إلى</p>
            <div className="flex flex-wrap gap-2">
              {(['responded', 'reviewed', 'converted', 'rejected'] as const).map(s => (
                <button key={s} onClick={() => setSelectedStatus(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedStatus === s ? STATUS_COLORS[s] + ' ring-2 ring-offset-1 ring-primary/30' : 'bg-surface-low text-on-surface-variant border-outline-variant hover:border-primary/30'}`}>
                  {STATUS_AR[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-2">نص الرد <span className="text-red-500">*</span></p>
            <textarea
              rows={5}
              value={response}
              onChange={e => setResponse(e.target.value)}
              placeholder={`مثال:\nتشرفنا باستفساركم عن ${quote.product_description || 'المنتج'}.\nالسعر: .... جنيه للوحدة\nالكمية المتاحة: .... وحدة\nوقت التسليم: .... أيام عمل\nنسعد بخدمتكم 🙏`}
              className="w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant/50 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors resize-none leading-relaxed"
            />
          </div>

          {/* WhatsApp preview */}
          {response.trim() && (
            <div className="bg-[#e9fde3] border border-green-200 rounded-xl p-3 text-sm">
              <p className="text-xs font-semibold text-green-700 mb-2 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                معاينة الرسالة — ستصل للعميل هكذا
              </p>
              <div className="bg-white rounded-lg px-3 py-2.5 text-[#111] text-xs leading-relaxed whitespace-pre-line border border-green-100">
                {`مرحباً ${quote.full_name} 👋\nبخصوص طلب عرض السعر رقم #${quote.id}${quote.product_description ? `\nالمنتج: ${quote.product_description}` : ''}\n──────────────────\n${response.trim()}\n──────────────────\nفريق محمد الصاوي 🏭`}
              </div>
            </div>
          )}

          <button
            onClick={() => sendResponse()}
            disabled={isPending || !response.trim()}
            className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-lg transition-colors"
          >
            {isPending ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                إرسال الرد عبر واتساب
              </>
            )}
          </button>
        </div>
      </div>

    </div>
  )
}
