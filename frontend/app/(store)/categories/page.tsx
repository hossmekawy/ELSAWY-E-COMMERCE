'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCategories } from '@/lib/hooks/useProducts'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function CategoriesPage() {
  const { t, lang } = useLanguage()
  const { data: categories, isLoading } = useCategories()

  if (isLoading) return (
    <div className="bg-surface min-h-screen flex justify-center py-24">
      <LoadingSpinner size="lg" />
    </div>
  )

  const categoryList: { parent: null | number; id: number; slug: string; name_ar: string; name_en: string; image?: string }[] =
    Array.isArray(categories) ? categories : (categories?.results ?? [])
  const rootCategories = categoryList.filter((c) => !c.parent)

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Header */}
        <div className="mb-10 border-b border-outline-variant pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
            <h1 className="text-3xl sm:text-4xl font-bold text-on-surface">
              {t('جميع الفئات', 'All Categories')}
            </h1>
          </div>
          <p className="text-on-surface-variant text-base sm:text-lg ps-4">
            {t('اكتشف مجموعتنا الكاملة من الماكينات والمعدات', 'Explore our complete range of machines & equipment')}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {rootCategories.map((cat) => (
            <Link key={cat.id} href={`/categories/${cat.slug}`} className="group">
              <div className="bg-white border border-outline-variant rounded-lg hover:border-primary/40 hover:shadow-card transition-all duration-300 overflow-hidden">
                <div className="aspect-video relative bg-surface">
                  {cat.image ? (
                    <Image
                      src={cat.image}
                      alt={cat.name_ar}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-12 h-12 text-on-surface-variant/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-4 border-t border-outline-variant">
                  <h3 className="font-semibold text-on-surface group-hover:text-primary transition-colors">
                    {lang === 'ar' ? cat.name_ar : (cat.name_en || cat.name_ar)}
                  </h3>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
