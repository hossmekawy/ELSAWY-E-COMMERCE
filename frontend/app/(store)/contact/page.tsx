'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'
import api from '@/lib/api'

interface ContactForm {
  name: string
  email: string
  phone: string
  message: string
}

export default function ContactPage() {
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ContactForm>()

  const onSubmit = async (data: ContactForm) => {
    setLoading(true)
    try {
      await api.post('/cms/contact/', data)
      setSubmitted(true)
      reset()
    } catch {
      toast.error(t('حدث خطأ في الإرسال', 'Submission failed'))
    } finally {
      setLoading(false)
    }
  }

  const contactInfo = [
    {
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      ),
      label: t('الهاتف', 'Phone'),
      value: '+20 2 1234 5678',
    },
    {
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      label: t('البريد الإلكتروني', 'Email'),
      value: 'info@elsawy-group.com',
    },
    {
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      label: t('العنوان', 'Address'),
      value: t('القاهرة، مصر', 'Cairo, Egypt'),
    },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('تواصل معنا', 'Contact Us')}</h1>
        <p className="text-gray-500">{t('نحن هنا لمساعدتك في كل استفساراتك', 'We are here to help with all your inquiries')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Info */}
        <div className="lg:col-span-2 space-y-6">
          {contactInfo.map((info) => (
            <div key={info.label} className="flex items-start gap-4">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary flex-shrink-0">
                {info.icon}
              </div>
              <div>
                <p className="text-sm text-gray-500">{info.label}</p>
                <p className="font-semibold text-gray-900">{info.value}</p>
              </div>
            </div>
          ))}

          <div className="bg-primary/5 rounded-2xl p-5 mt-6">
            <p className="font-bold text-gray-900 mb-1">{t('ساعات العمل', 'Working Hours')}</p>
            <p className="text-sm text-gray-600">{t('السبت – الخميس: 9ص – 6م', 'Sat – Thu: 9AM – 6PM')}</p>
            <p className="text-sm text-gray-600">{t('الجمعة: مغلق', 'Friday: Closed')}</p>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-3">
          {submitted ? (
            <div className="bg-green-50 rounded-2xl p-8 text-center">
              <svg className="w-12 h-12 text-green-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <h2 className="text-xl font-bold text-green-800 mb-2">{t('شكراً لتواصلك!', 'Thank you for reaching out!')}</h2>
              <p className="text-green-700 text-sm mb-6">{t('سنرد عليك في أقرب وقت ممكن', 'We will get back to you as soon as possible')}</p>
              <Button variant="outline" onClick={() => setSubmitted(false)}>{t('إرسال رسالة جديدة', 'Send Another Message')}</Button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input label={t('الاسم', 'Name')} required error={errors.name?.message}
                    {...register('name', { required: true })} />
                  <Input label={t('رقم الهاتف', 'Phone')} type="tel" required error={errors.phone?.message}
                    {...register('phone', { required: true })} />
                </div>
                <Input label={t('البريد الإلكتروني', 'Email')} type="email" required error={errors.email?.message}
                  {...register('email', { required: true })} />
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">{t('الرسالة', 'Message')} *</label>
                  <textarea rows={5} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    {...register('message', { required: true })} />
                </div>
                <Button type="submit" variant="primary" fullWidth size="lg" loading={loading}>
                  {t('إرسال الرسالة', 'Send Message')}
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
