'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { motion } from 'framer-motion'

interface ProductionLine {
  id: number
  name_ar: string
  name_en: string
  slug: string
  description_ar: string
  description_en: string
  cover_image: string
  machine_count: number
}

const fade = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45 } } }
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } }

export default function ProductionLinesPage() {
  const { t, lang } = useLanguage()

  const { data, isLoading } = useQuery<ProductionLine[]>({
    queryKey: ['production-lines'],
    queryFn: () => api.get('/production-lines/').then(r => r.data?.results || r.data || []),
    staleTime: 1000 * 60 * 10,
  })

  const lines = data || []

  return (
    <div className="bg-surface min-h-screen">

      {/* Page header */}
      <div className="bg-primary text-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-white/60 text-sm font-medium uppercase tracking-widest mb-3">
            {t('دليل المصنعين', 'Manufacturer Guide')}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 leading-tight">
            {t('دليل خطوط الإنتاج', 'Production Line Guide')}
          </h1>
          <p className="text-white/80 text-base sm:text-lg max-w-2xl mx-auto">
            {t(
              'اختر نوع الملابس التي تصنعها وشاهد قائمة الماكينات الكاملة المطلوبة لخط الإنتاج',
              'Choose your garment type and see the complete list of machines required for your production line',
            )}
          </p>
        </div>
      </div>

      {/* Lines grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white border border-outline-variant rounded-xl overflow-hidden">
                <div className="aspect-video bg-surface-container animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 bg-surface-container animate-pulse rounded" />
                  <div className="h-3 w-full bg-surface-container animate-pulse rounded" />
                  <div className="h-3 w-2/3 bg-surface-container animate-pulse rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : lines.length === 0 ? (
          <div className="text-center py-24">
            <svg className="w-16 h-16 text-primary/20 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
            <p className="text-on-surface-variant text-lg font-medium">
              {t('لا توجد خطوط إنتاج متاحة حالياً', 'No production lines available yet')}
            </p>
          </div>
        ) : (
          <motion.div
            initial="hidden" animate="visible" variants={stagger}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {lines.map((line) => (
              <motion.div key={line.id} variants={fade}>
                <Link href={`/production-lines/${line.slug}`}
                  className="group bg-white border border-outline-variant rounded-xl overflow-hidden hover:border-primary/40 hover:shadow-card transition-all block h-full">
                  <div className="aspect-video bg-surface-container overflow-hidden relative">
                    {line.cover_image ? (
                      <Image src={line.cover_image} alt={line.name_ar} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                        <svg className="w-14 h-14 text-primary/25" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                      </div>
                    )}
                    {line.machine_count > 0 && (
                      <div className="absolute bottom-3 start-3 bg-primary text-white text-xs font-bold px-2.5 py-1 rounded-full shadow">
                        {line.machine_count} {t('ماكينة', 'machines')}
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h2 className="text-lg font-bold text-on-surface mb-2 group-hover:text-primary transition-colors leading-tight">
                      {t(line.name_ar, line.name_en)}
                    </h2>
                    {(line.description_ar || line.description_en) && (
                      <p className="text-on-surface-variant text-sm leading-relaxed line-clamp-2 mb-4">
                        {t(line.description_ar, line.description_en)}
                      </p>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-primary font-semibold text-sm group-hover:gap-3 transition-all">
                      {t('عرض الخط الكامل', 'View Full Line')}
                      <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      {/* CTA */}
      <section className="bg-surface-container py-12 sm:py-16 text-center mb-12 mx-4 sm:mx-6 rounded-xl">
        <h2 className="text-2xl sm:text-3xl font-bold text-on-surface mb-3">
          {t('لم تجد ما تبحث عنه؟', "Can't find what you're looking for?")}
        </h2>
        <p className="text-on-surface-variant mb-6 max-w-md mx-auto">
          {t('تواصل مع فريقنا وسنساعدك في بناء خط الإنتاج المناسب لمصنعك', 'Contact our team and we will help you build the right production line for your factory')}
        </p>
        <Link href="/quote"
          className="inline-flex items-center gap-2 bg-primary text-white px-7 py-3 rounded font-semibold hover:bg-primary/90 transition-colors">
          {t('اطلب استشارة مجانية', 'Request Free Consultation')}
        </Link>
      </section>
    </div>
  )
}
