'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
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

export default function QuotePage() {
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const { register, handleSubmit, formState: { errors }, reset } = useForm<QuoteForm>()

  const onSubmit = async (data: QuoteForm) => {
    setLoading(true)
    try {
      await api.post('/quotes/request/', data)
      setSubmitted(true)
      reset()
      toast.success(t('تم إرسال طلبك بنجاح', 'Quote request submitted'))
    } catch {
      toast.error(t('حدث خطأ في الإرسال', 'Submission failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('طلب عرض سعر', 'Request a Quote')}</h1>
        <p className="text-gray-500">{t('نقدم أسعار تنافسية للكميات الكبيرة والشركات', 'Competitive prices for bulk orders and businesses')}</p>
      </div>

      {submitted ? (
        <div className="bg-success-light rounded-2xl p-8 text-center">
          <svg className="w-12 h-12 text-success mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <h2 className="text-xl font-bold text-success mb-2">{t('تم استلام طلبك!', 'Request Received!')}</h2>
          <p className="text-green-700 text-sm">{t('سنتواصل معك في أقرب وقت', 'We will contact you shortly')}</p>
          <Button variant="primary" className="mt-6" onClick={() => setSubmitted(false)}>
            {t('طلب جديد', 'New Request')}
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label={t('الاسم الكامل', 'Full Name')} required error={errors.full_name?.message}
                {...register('full_name', { required: true })} />
              <Input label={t('اسم الشركة', 'Company Name')} {...register('company_name')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label={t('رقم الهاتف', 'Phone')} required type="tel" error={errors.phone?.message}
                {...register('phone', { required: true })} />
              <Input label={t('البريد الإلكتروني', 'Email')} required type="email" error={errors.email?.message}
                {...register('email', { required: true })} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">{t('وصف المنتج المطلوب', 'Product Description')} *</label>
              <textarea rows={4} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                {...register('product_description', { required: true })} />
            </div>
            <Input label={t('الكمية المطلوبة', 'Required Quantity')} type="number" required
              {...register('quantity', { required: true, min: 1, valueAsNumber: true })} />
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">{t('ملاحظات إضافية', 'Additional Notes')}</label>
              <textarea rows={3} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                {...register('notes')} />
            </div>
            <Button type="submit" variant="primary" fullWidth size="lg" loading={loading}>
              {t('إرسال الطلب', 'Submit Request')}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
