'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCategories } from '@/lib/hooks/useProducts'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function CategoriesPage() {
  const { t, lang } = useLanguage()
  const { data: categories, isLoading } = useCategories()

  if (isLoading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>

  const rootCategories = (categories || []).filter((c: { parent: null | number }) => !c.parent)

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('جميع الفئات', 'All Categories')}</h1>
      <p className="text-gray-500 mb-8">{t('اكتشف مجموعتنا الكاملة من الماكينات والمعدات', 'Explore our complete range of machines and equipment')}</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {rootCategories.map((cat: { id: number; slug: string; name_ar: string; name_en: string; image?: string; children?: unknown[] }) => (
          <Link key={cat.id} href={`/categories/${cat.slug}`}>
            <div className="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:border-primary hover:shadow-md transition-all duration-200">
              <div className="aspect-video relative bg-gradient-to-br from-primary/5 to-primary/10">
                {cat.image ? (
                  <Image src={cat.image} alt={cat.name_ar} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <svg className="w-12 h-12 text-primary/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors">
                  {lang === 'ar' ? cat.name_ar : cat.name_en}
                </h3>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
