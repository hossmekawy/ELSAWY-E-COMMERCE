'use client'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function AboutPage() {
  const { t, lang } = useLanguage()

  const { data, isLoading } = useQuery({
    queryKey: ['page', 'about'],
    queryFn: () => api.get('/cms/pages/about/').then((r) => r.data),
  })

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : data ? (
        <>
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            {lang === 'ar' ? data.title_ar : data.title_en}
          </h1>
          <div
            className="prose prose-lg max-w-none text-gray-600 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: lang === 'ar' ? data.content_ar : data.content_en }}
          />
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold text-gray-900 mb-8">{t('عن مجموعة الصاوي', 'About Mohamed Elsawy Group')}</h1>
          <div className="space-y-6 text-gray-600 leading-relaxed">
            <p className="text-lg">
              {t(
                'مجموعة الصاوي هي الشركة الرائدة في مجال توريد وتوزيع ماكينات الخياطة والتطريز والقص في مصر والشرق الأوسط.',
                'Mohamed Elsawy Group is the leading company in importing and distributing sewing, embroidery, and cutting machines in Egypt and the Middle East.'
              )}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-10">
              {[
                { value: '+30', label: t('عاماً من الخبرة', 'Years of Experience') },
                { value: '+5000', label: t('عميل راضٍ', 'Satisfied Clients') },
                { value: '+200', label: t('منتج متوفر', 'Products Available') },
              ].map((stat) => (
                <div key={stat.label} className="bg-primary/5 rounded-2xl p-6 text-center">
                  <p className="text-4xl font-bold text-primary mb-2">{stat.value}</p>
                  <p className="text-gray-600">{stat.label}</p>
                </div>
              ))}
            </div>

            <p>
              {t(
                'نحن ملتزمون بتقديم أفضل الماكينات من أشهر العلامات التجارية العالمية مثل Juki وBrother، مع خدمة ما بعد البيع المتميزة وفريق صيانة متخصص.',
                'We are committed to providing the best machines from top global brands like Juki and Brother, along with outstanding after-sales service and a specialized maintenance team.'
              )}
            </p>
          </div>
        </>
      )}
    </div>
  )
}
