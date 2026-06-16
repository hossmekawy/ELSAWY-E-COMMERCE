'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { motion } from 'framer-motion'

interface Product {
  id: number
  name_ar: string
  name_en: string
  slug: string
  main_image: string
  price: string
  sale_price: string | null
  effective_price: string
  images: { image: string; alt_text: string }[]
}

interface Machine {
  id: number
  order: number
  stage: string
  role_ar: string
  role_en: string
  product: Product
}

interface ProductionLineDetail {
  id: number
  name_ar: string
  name_en: string
  slug: string
  description_ar: string
  description_en: string
  cover_image: string
  machines: Machine[]
}

const STAGE_LABELS: Record<string, { ar: string; en: string; color: string }> = {
  cutting:   { ar: 'قص',    en: 'Cutting',   color: 'bg-orange-100 text-orange-700 border-orange-200' },
  sewing:    { ar: 'خياطة', en: 'Sewing',    color: 'bg-blue-100 text-blue-700 border-blue-200' },
  finishing: { ar: 'تشطيب', en: 'Finishing', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  ironing:   { ar: 'كي',    en: 'Ironing',   color: 'bg-red-100 text-red-700 border-red-200' },
  packing:   { ar: 'تعبئة', en: 'Packing',   color: 'bg-green-100 text-green-700 border-green-200' },
  other:     { ar: 'أخرى',  en: 'Other',     color: 'bg-surface-container text-on-surface-variant border-outline-variant' },
}

const fade = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } }
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }

export default function ProductionLineDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { t, lang } = useLanguage()

  const { data: line, isLoading, isError } = useQuery<ProductionLineDetail>({
    queryKey: ['production-line', slug],
    queryFn: () => api.get(`/production-lines/${slug}/`).then(r => r.data),
    staleTime: 1000 * 60 * 10,
    enabled: !!slug,
  })

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-1/3 bg-surface-container rounded" />
          <div className="h-4 w-2/3 bg-surface-container rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-surface-container rounded-xl aspect-[4/3]" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (isError || !line) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <p className="text-on-surface-variant text-lg">{t('خط الإنتاج غير موجود', 'Production line not found')}</p>
        <Link href="/production-lines" className="mt-4 inline-block text-primary font-medium hover:underline">
          {t('العودة للقائمة', 'Back to list')}
        </Link>
      </div>
    )
  }

  const stages = Array.from(new Set(line.machines.map(m => m.stage)))

  return (
    <div className="bg-surface min-h-screen">

      {/* Hero */}
      <div className="relative bg-primary overflow-hidden">
        {line.cover_image && (
          <Image src={line.cover_image} alt={line.name_ar} fill className="object-cover opacity-20" />
        )}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <Link href="/production-lines"
            className="inline-flex items-center gap-1.5 text-white/70 hover:text-white text-sm mb-5 transition-colors">
            <svg className={`w-4 h-4 ${lang === 'ar' ? '' : 'rotate-180'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            {t('دليل خطوط الإنتاج', 'Production Line Guide')}
          </Link>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-3 leading-tight">
            {t(line.name_ar, line.name_en)}
          </h1>
          {(line.description_ar || line.description_en) && (
            <p className="text-white/80 text-base sm:text-lg max-w-2xl">
              {t(line.description_ar, line.description_en)}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {stages.map(stage => {
              const s = STAGE_LABELS[stage] || STAGE_LABELS.other
              const count = line.machines.filter(m => m.stage === stage).length
              return (
                <span key={stage} className="bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/30">
                  {t(s.ar, s.en)} ({count})
                </span>
              )
            })}
          </div>
        </div>
      </div>

      {/* Machines */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">

        {line.machines.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-on-surface-variant text-lg">{t('لم تُضف ماكينات لهذا الخط بعد', 'No machines added to this line yet')}</p>
          </div>
        ) : (
          <motion.div
            initial="hidden" animate="visible" variants={stagger}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {line.machines.map((machine, idx) => {
              const stageInfo = STAGE_LABELS[machine.stage] || STAGE_LABELS.other
              const img = machine.product.main_image || machine.product.images?.[0]?.image
              return (
                <motion.div key={machine.id} variants={fade}>
                  <div className="bg-white border border-outline-variant rounded-xl overflow-hidden hover:border-primary/40 hover:shadow-card transition-all group h-full flex flex-col">
                    {/* Step badge */}
                    <div className="relative">
                      <div className="aspect-[4/3] bg-surface-container overflow-hidden relative">
                        {img ? (
                          <Image src={img} alt={machine.product.name_ar} fill className="object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-12 h-12 text-primary/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      {/* Order badge */}
                      <div className="absolute top-3 start-3 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm shadow">
                        {idx + 1}
                      </div>
                      {/* Stage badge */}
                      <span className={`absolute top-3 end-3 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${stageInfo.color}`}>
                        {t(stageInfo.ar, stageInfo.en)}
                      </span>
                    </div>

                    <div className="p-4 flex flex-col flex-1">
                      <h3 className="font-bold text-on-surface text-base leading-tight mb-1 group-hover:text-primary transition-colors">
                        {machine.product.name_ar || machine.product.name_en}
                      </h3>
                      {(machine.role_ar || machine.role_en) && (
                        <p className="text-on-surface-variant text-sm mb-3 leading-relaxed">
                          {t(machine.role_ar, machine.role_en)}
                        </p>
                      )}
                      <div className="mt-auto pt-3 border-t border-outline-variant flex items-center justify-between">
                        {machine.product.effective_price && machine.product.effective_price !== '0.00' && (
                          <div>
                            <span className="text-primary font-bold text-base">
                              {Number(machine.product.effective_price).toLocaleString()} {t('ج.م', 'EGP')}
                            </span>
                            {machine.product.sale_price && (
                              <span className="text-on-surface-variant text-xs line-through ms-2">
                                {Number(machine.product.price).toLocaleString()}
                              </span>
                            )}
                          </div>
                        )}
                        <Link href={`/products/${machine.product.slug}`}
                          className="inline-flex items-center gap-1.5 bg-primary text-white text-xs font-semibold px-3 py-2 rounded hover:bg-primary/90 transition-colors ms-auto">
                          {t('عرض المنتج', 'View Product')}
                          <svg className={`w-3.5 h-3.5 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        )}

        {/* Quote CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="mt-12 sm:mt-16 bg-primary rounded-xl p-8 sm:p-12 text-center text-white"
        >
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">
            {t('هل تريد تجهيز هذا الخط كاملاً؟', 'Want to set up this full production line?')}
          </h2>
          <p className="text-white/80 mb-6 max-w-xl mx-auto">
            {t(
              'فريقنا يساعدك في الحصول على أفضل سعر لكامل الماكينات دفعة واحدة',
              'Our team will help you get the best price for all machines at once',
            )}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/quote"
              className="bg-white text-primary font-semibold px-7 py-3 rounded hover:bg-primary-container hover:text-white transition-colors">
              {t('اطلب عرض سعر للخط كاملاً', 'Request Full Line Quote')}
            </Link>
            <Link href="/contact"
              className="border-2 border-white text-white font-semibold px-7 py-3 rounded hover:bg-white hover:text-primary transition-colors">
              {t('تواصل معنا', 'Contact Us')}
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
