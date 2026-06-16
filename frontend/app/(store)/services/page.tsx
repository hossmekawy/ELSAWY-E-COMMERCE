'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useAuth } from '@/lib/auth/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'

interface ServiceForm {
  full_name: string
  phone: string
  machine_model: string
  issue_description: string
}

const inputCls = 'w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors'
const labelCls = 'block text-xs font-semibold text-on-surface-variant mb-1.5'

export default function ServicesPage() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const { register, handleSubmit, formState: { errors }, reset } = useForm<ServiceForm>({
    defaultValues: {
      full_name: user ? `${user.first_name} ${user.last_name}`.trim() : '',
      phone: user?.phone || '',
    },
  })

  const onSubmit = async (data: ServiceForm) => {
    setLoading(true)
    try {
      await api.post('/services/request/', data)
      setSubmitted(true)
      reset()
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
              {t('طلب صيانة', 'Service Request')}
            </h1>
          </div>
          <p className="text-on-surface-variant text-base sm:text-lg ps-4">
            {t('فريقنا المتخصص جاهز لمساعدتك', 'Our specialist team is ready to help')}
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
            <p className="text-on-surface-variant mb-8">{t('سيتواصل معك فني متخصص قريباً عبر واتساب', 'A specialist will contact you via WhatsApp shortly')}</p>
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
                    placeholder={t('محمد أحمد', 'Your Name')}
                    {...register('full_name', { required: true })} />
                </div>
                <div>
                  <label className={labelCls}>{t('رقم الهاتف', 'Phone')} *</label>
                  <input type="tel" className={`${inputCls} ${errors.phone ? 'border-secondary/50' : ''}`}
                    placeholder="01XXXXXXXXX"
                    {...register('phone', { required: true })} />
                </div>
              </div>
              <div>
                <label className={labelCls}>{t('موديل الماكينة', 'Machine Model')} *</label>
                <input className={`${inputCls} ${errors.machine_model ? 'border-secondary/50' : ''}`}
                  placeholder={t('مثال: Juki DDL-8100e', 'e.g. Juki DDL-8100e')}
                  {...register('machine_model', { required: true })} />
              </div>
              <div>
                <label className={labelCls}>{t('وصف المشكلة', 'Issue Description')} *</label>
                <textarea rows={5} className={`${inputCls} resize-none ${errors.issue_description ? 'border-secondary/50' : ''}`}
                  placeholder={t('صف المشكلة بالتفصيل...', 'Describe the issue in detail...')}
                  {...register('issue_description', { required: true })} />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-3.5 rounded transition-colors flex items-center justify-center gap-2"
              >
                {loading
                  ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : t('إرسال طلب الصيانة', 'Submit Service Request')}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
