'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useAuth } from '@/lib/auth/AuthContext'
import api from '@/lib/api'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'

interface ServiceForm {
  full_name: string
  phone: string
  machine_model: string
  issue_description: string
}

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
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('طلب صيانة', 'Service Request')}</h1>
        <p className="text-gray-500">{t('فريقنا المتخصص جاهز لمساعدتك', 'Our specialized team is ready to help')}</p>
      </div>

      {submitted ? (
        <div className="bg-success-light rounded-2xl p-8 text-center">
          <svg className="w-12 h-12 text-success mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <h2 className="text-xl font-bold text-success mb-2">{t('تم استلام طلبك!', 'Request Received!')}</h2>
          <p className="text-green-700 text-sm mb-6">{t('سيتواصل معك فني متخصص قريباً', 'A specialist will contact you shortly')}</p>
          <Button variant="primary" onClick={() => setSubmitted(false)}>{t('طلب جديد', 'New Request')}</Button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label={t('الاسم الكامل', 'Full Name')} required error={errors.full_name?.message}
                {...register('full_name', { required: true })} />
              <Input label={t('رقم الهاتف', 'Phone')} required type="tel" error={errors.phone?.message}
                {...register('phone', { required: true })} />
            </div>
            <Input label={t('موديل الماكينة', 'Machine Model')} required error={errors.machine_model?.message}
              {...register('machine_model', { required: true })} />
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">{t('وصف المشكلة', 'Issue Description')} *</label>
              <textarea rows={5} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                {...register('issue_description', { required: true })} />
            </div>
            <Button type="submit" variant="primary" fullWidth size="lg" loading={loading}>
              {t('إرسال طلب الصيانة', 'Submit Service Request')}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
