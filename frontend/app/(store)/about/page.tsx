'use client'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

interface Photo {
  id: number
  image: string
  caption_ar: string
  caption_en: string
  order: number
}

export default function AboutPage() {
  const { t, lang } = useLanguage()

  const { data: page, isLoading: pageLoading } = useQuery({
    queryKey: ['page', 'about'],
    queryFn: () => api.get('/cms/pages/about/').then(r => r.data),
  })

  const { data: settings } = useQuery({
    queryKey: ['site-settings'],
    queryFn: () => api.get('/cms/settings/').then(r => r.data),
  })

  const { data: photos = [] } = useQuery<Photo[]>({
    queryKey: ['about-photos'],
    queryFn: () => api.get('/cms/about-photos/').then(r => r.data?.results || r.data || []),
  })

  const stats = [
    { value: `+${settings?.stat_years    ?? 30}`,   label: t('عاماً من الخبرة', 'Years of Experience') },
    { value: `+${settings?.stat_clients  ?? 5000}`, label: t('عميل راضٍ', 'Satisfied Clients') },
    { value: `+${settings?.stat_products ?? 200}`,  label: t('منتج متوفر', 'Products Available') },
    { value: `${settings?.stat_branches  ?? 4}`,    label: t('فروع', 'Branches') },
  ]

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 space-y-8 sm:space-y-12">

        {pageLoading ? (
          <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
        ) : (
          <>
            {/* ── Header ─────────────────────────────────────────────────── */}
            <div className="border-b border-outline-variant pb-5 sm:pb-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-on-surface leading-tight">
                  {page
                    ? (lang === 'ar' ? page.title_ar : (page.title_en || page.title_ar))
                    : t('عن محمد الصاوي', 'About Elsawy Group')}
                </h1>
              </div>
              {!page && (
                <p className="text-on-surface-variant text-sm sm:text-base lg:text-lg ps-4 mt-1">
                  {t('نحن وكلاء لكبرى العلامات التجارية الصناعية', 'Authorized dealers for top industrial brands')}
                </p>
              )}
            </div>

            {/* ── Stats ──────────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {stats.map((stat) => (
                <div key={stat.label} className="bg-white border border-outline-variant rounded-xl p-3 sm:p-5 text-center shadow-card">
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-1 leading-tight">{stat.value}</p>
                  <p className="text-xs sm:text-sm font-medium text-on-surface-variant leading-tight">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* ── Content ────────────────────────────────────────────────── */}
            {page ? (
              (() => {
                const html = lang === 'ar' ? page.content_ar : (page.content_en || page.content_ar)
                return html ? (
                  <div
                    className="text-on-surface-variant leading-relaxed text-sm sm:text-base lg:text-lg space-y-4 prose prose-sm sm:prose-base prose-headings:text-on-surface prose-a:text-primary max-w-none"
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                ) : null
              })()
            ) : (
              <div className="space-y-4 text-on-surface-variant leading-relaxed text-sm sm:text-base lg:text-lg">
                <p>
                  {t(
                    'محمد الصاوي هي الشركة الرائدة في مجال توريد وتوزيع ماكينات الخياطة والتطريز والقص في مصر والشرق الأوسط.',
                    'Mohamed Elsawy Group is the leading company in importing and distributing sewing, embroidery, and cutting machines in Egypt and the Middle East.'
                  )}
                </p>
                <p>
                  {t(
                    'نحن ملتزمون بتقديم أفضل الماكينات من أشهر العلامات التجارية العالمية مثل Juki وBrother، مع خدمة ما بعد البيع المتميزة وفريق صيانة متخصص.',
                    'We are committed to providing the best machines from top global brands like Juki and Brother, along with outstanding after-sales service and a specialized maintenance team.'
                  )}
                </p>
              </div>
            )}

            {/* ── Photo Gallery ───────────────────────────────────────────── */}
            {photos.length > 0 && (
              <div className="space-y-4 sm:space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-6 bg-primary/40 rounded-full flex-shrink-0" />
                  <h2 className="text-lg sm:text-xl font-bold text-on-surface">
                    {t('معرض الصور', 'Photo Gallery')}
                  </h2>
                </div>

                {/* 1 photo: centered full width; 2: side by side; 3+: 2-col on mobile, 3-col on sm+ */}
                <div className={`grid gap-3 sm:gap-4 ${
                  photos.length === 1
                    ? 'grid-cols-1 max-w-xs sm:max-w-sm mx-auto'
                    : photos.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-3'
                }`}>
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="group relative rounded-xl overflow-hidden bg-surface-low border border-outline-variant shadow-card"
                    >
                      <div className="relative aspect-square">
                        <Image
                          src={photo.image}
                          alt={lang === 'ar' ? photo.caption_ar : (photo.caption_en || photo.caption_ar)}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
                          className="object-cover sm:group-hover:scale-105 sm:transition-transform sm:duration-500"
                          unoptimized
                        />
                        {/* Caption overlay — only shown if caption exists */}
                        {(photo.caption_ar || photo.caption_en) && (
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-2 sm:px-3 py-2 sm:py-3">
                            <p className="text-white text-xs sm:text-sm font-medium text-center line-clamp-2">
                              {lang === 'ar' ? photo.caption_ar : (photo.caption_en || photo.caption_ar)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
