'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useSiteSettings } from '@/lib/hooks/useProducts'
import { trackMetaEvent } from '@/lib/metaPixel'
import api from '@/lib/api'
import toast from 'react-hot-toast'

interface QuoteForm {
  full_name: string
  company_name?: string
  phone: string
  email: string
  product_description: string
  quantity: number
  notes?: string
}

const inputCls = 'w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors'
const labelCls = 'block text-xs font-semibold text-on-surface-variant mb-1.5'

export default function QuotePage() {
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const { register, handleSubmit, formState: { errors }, reset } = useForm<QuoteForm>()
  const { data: settings } = useSiteSettings()

  const onSubmit = async (data: QuoteForm) => {
    setLoading(true)
    try {
      const res = await api.post('/quotes/request/', data)
      setSubmitted(true)
      reset()
      toast.success(t('تم إرسال طلبك بنجاح', 'Quote request submitted'))

      // Fire Meta Pixel "Lead" event once, deduped by the created quote's ID
      if (settings?.meta_pixel_enabled && settings?.meta_pixel_track_leads) {
        trackMetaEvent('Lead', { content_name: 'Quote Request' }, `quote_${res.data?.id ?? Date.now()}`)
      }
    } catch {
      toast.error(t('حدث خطأ في الإرسال', 'Submission failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Header */}
        <div className="mb-10 border-b border-outline-variant pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
            <h1 className="text-3xl sm:text-4xl font-bold text-on-surface">
              {t('طلب عرض سعر', 'Request a Quote')}
            </h1>
          </div>
          <p className="text-on-surface-variant text-base sm:text-lg ps-4">
            {t('نقدم أسعار تنافسية للكميات الكبيرة والشركات', 'Competitive prices for bulk orders & businesses')}
          </p>
        </div>

        {submitted ? (
          <div className="bg-white border border-outline-variant rounded-lg p-10 text-center shadow-card">
            <div className="w-16 h-16 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-primary mb-2">{t('تم استلام طلبك!', 'Request Received!')}</h2>
            <p className="text-on-surface-variant mb-8">{t('سنتواصل معك في أقرب وقت', 'We will contact you shortly')}</p>
            <button
              onClick={() => setSubmitted(false)}
              className="bg-primary text-white font-semibold px-8 py-3 rounded hover:bg-primary/90 transition-colors"
            >
              {t('طلب جديد', 'New Request')}
            </button>
          </div>
        ) : (
          <div className="bg-white border border-outline-variant rounded-lg p-6 sm:p-8 shadow-card">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{t('الاسم الكامل', 'Full Name')} *</label>
                  <input className={`${inputCls} ${errors.full_name ? 'border-secondary/50' : ''}`}
                    {...register('full_name', { required: true })} />
                </div>
                <div>
                  <label className={labelCls}>{t('اسم الشركة', 'Company Name')}</label>
                  <input className={inputCls} {...register('company_name')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{t('رقم الهاتف', 'Phone')} *</label>
                  <input type="tel" className={`${inputCls} ${errors.phone ? 'border-secondary/50' : ''}`}
                    {...register('phone', { required: true })} />
                </div>
                <div>
                  <label className={labelCls}>{t('البريد الإلكتروني', 'Email')} *</label>
                  <input type="email" dir="ltr" className={`${inputCls} ${errors.email ? 'border-secondary/50' : ''}`}
                    {...register('email', { required: true })} />
                </div>
              </div>
              <div>
                <label className={labelCls}>{t('وصف المنتج المطلوب', 'Product Description')} *</label>
                <textarea rows={4} className={`${inputCls} resize-none ${errors.product_description ? 'border-secondary/50' : ''}`}
                  placeholder={t('اذكر نوع الماكينة والمواصفات المطلوبة', 'Mention machine type and required specs')}
                  {...register('product_description', { required: true })} />
              </div>
              <div>
                <label className={labelCls}>{t('الكمية المطلوبة', 'Required Quantity')} *</label>
                <input type="number" min={1} className={`${inputCls} ${errors.quantity ? 'border-secondary/50' : ''}`}
                  {...register('quantity', { required: true, min: 1, valueAsNumber: true })} />
              </div>
              <div>
                <label className={labelCls}>{t('ملاحظات إضافية', 'Additional Notes')}</label>
                <textarea rows={3} className={`${inputCls} resize-none`}
                  placeholder={t('أي تفاصيل أخرى...', 'Any other details...')}
                  {...register('notes')} />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-3.5 rounded transition-colors flex items-center justify-center gap-2"
              >
                {loading
                  ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : t('إرسال الطلب', 'Submit Request')}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
