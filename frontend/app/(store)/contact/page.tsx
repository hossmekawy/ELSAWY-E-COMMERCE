'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useSiteSettings } from '@/lib/hooks/useProducts'
import { toWhatsAppNumber } from '@/lib/utils/whatsapp'
import { trackMetaEvent } from '@/lib/metaPixel'
import toast from 'react-hot-toast'
import api from '@/lib/api'

interface ContactForm {
  name: string
  email: string
  phone: string
  message: string
}

const inputCls = 'w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors'
const labelCls = 'block text-xs font-semibold text-on-surface-variant mb-1.5'

export default function ContactPage() {
  const { t, lang } = useLanguage()
  const { data: settings } = useSiteSettings()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ContactForm>()

  const onSubmit = async (data: ContactForm) => {
    setLoading(true)
    try {
      const res = await api.post('/cms/contact/', data)
      setSubmitted(true)
      reset()

      // Fire Meta Pixel "Lead" event once, deduped by the created message's ID
      if (settings?.meta_pixel_enabled && settings?.meta_pixel_track_leads) {
        trackMetaEvent('Lead', { content_name: 'Contact Form' }, `contact_${res.data?.id ?? Date.now()}`)
      }
    } catch {
      toast.error(t('حدث خطأ في الإرسال', 'Submission failed'))
    } finally {
      setLoading(false)
    }
  }

  // Pull from admin settings with sensible fallbacks
  const phone = settings?.phone || settings?.whatsapp || ''
  const email = settings?.email || ''
  const address = lang === 'ar'
    ? (settings?.address_ar || 'القاهرة، مصر')
    : (settings?.address_en || settings?.address_ar || 'Cairo, Egypt')
  const workingHours = lang === 'ar'
    ? (settings?.working_hours_ar || 'السبت – الخميس: 9ص – 6م | الجمعة: مغلق')
    : (settings?.working_hours_en || 'Sat – Thu: 9AM – 6PM | Friday: Closed')

  const contactInfo = [
    ...(phone ? [{
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      ),
      label: t('الهاتف', 'Phone'),
      value: phone,
      href: `tel:${phone}`,
    }] : []),
    ...(email ? [{
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      label: t('البريد الإلكتروني', 'Email'),
      value: email,
      href: `mailto:${email}`,
    }] : []),
    {
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      label: t('العنوان', 'Address'),
      value: address,
      href: `https://maps.google.com/?q=${encodeURIComponent(address)}`,
    },
  ]

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">

        {/* Header */}
        <div className="mb-10 border-b border-outline-variant pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
            <h1 className="text-3xl sm:text-4xl font-bold text-on-surface">
              {t('تواصل معنا', 'Contact Us')}
            </h1>
          </div>
          <p className="text-on-surface-variant text-base sm:text-lg ps-4">
            {t('نحن هنا لمساعدتك في كل استفساراتك', 'We are here to help with all your inquiries')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

          {/* ── Contact info ── */}
          <div className="lg:col-span-2 space-y-3">
            {contactInfo.map((info) => (
              <a key={info.label} href={info.href} target={info.href?.startsWith('http') ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="flex items-start gap-4 bg-white border border-outline-variant rounded-lg hover:border-primary/40 hover:shadow-card p-4 transition-all group">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                  {info.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-on-surface-variant mb-0.5">
                    {info.label}
                  </p>
                  <p className="font-medium text-on-surface group-hover:text-primary transition-colors break-all">
                    {info.value}
                  </p>
                </div>
              </a>
            ))}

            {/* Working hours */}
            <div className="bg-white border border-outline-variant rounded-lg p-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-semibold text-on-surface-variant mb-1">
                    {t('ساعات العمل', 'Working Hours')}
                  </p>
                  {workingHours.split('|').map((line: string, i: number) => (
                    <p key={i} className="text-sm text-on-surface leading-relaxed">
                      {line.trim()}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {/* WhatsApp quick link */}
            {settings?.whatsapp && (
              <a
                href={`https://wa.me/${toWhatsAppNumber(settings.whatsapp)}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full bg-green-50 border border-green-200 hover:bg-green-100 text-green-700 font-medium py-3 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                {t('تواصل عبر واتساب', 'Chat on WhatsApp')}
              </a>
            )}
          </div>

          {/* ── Form ── */}
          <div className="lg:col-span-3">
            {submitted ? (
              <div className="bg-white border border-outline-variant rounded-lg p-10 text-center h-full flex flex-col items-center justify-center">
                <div className="w-16 h-16 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-primary mb-2">{t('شكراً لتواصلك!', 'Thank You!')}</h2>
                <p className="text-on-surface-variant mb-8">
                  {t('سنرد عليك في أقرب وقت ممكن', 'We will get back to you shortly')}
                </p>
                <button onClick={() => setSubmitted(false)}
                  className="bg-primary text-white font-medium px-8 py-3 rounded hover:bg-primary/90 transition-colors">
                  {t('إرسال رسالة جديدة', 'Send Another Message')}
                </button>
              </div>
            ) : (
              <div className="bg-white border border-outline-variant rounded-lg p-6 sm:p-8 shadow-card">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>{t('الاسم', 'Name')} *</label>
                      <input className={`${inputCls} ${errors.name ? 'border-secondary/50' : ''}`}
                        placeholder={t('محمد أحمد', 'Your Name')}
                        {...register('name', { required: true })} />
                    </div>
                    <div>
                      <label className={labelCls}>{t('رقم الهاتف', 'Phone')} *</label>
                      <input type="tel" className={`${inputCls} ${errors.phone ? 'border-secondary/50' : ''}`}
                        placeholder="+20 1XX XXX XXXX"
                        {...register('phone', { required: true })} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>{t('البريد الإلكتروني', 'Email')} *</label>
                    <input type="email" className={`${inputCls} ${errors.email ? 'border-secondary/50' : ''}`}
                      placeholder="example@email.com" dir="ltr"
                      {...register('email', { required: true })} />
                  </div>
                  <div>
                    <label className={labelCls}>{t('الرسالة', 'Message')} *</label>
                    <textarea rows={6} className={`${inputCls} resize-none ${errors.message ? 'border-secondary/50' : ''}`}
                      placeholder={t('اكتب رسالتك هنا...', 'Write your message here...')}
                      {...register('message', { required: true })} />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-3.5 rounded transition-colors flex items-center justify-center gap-2">
                    {loading
                      ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : t('إرسال الرسالة', 'Send Message')}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
