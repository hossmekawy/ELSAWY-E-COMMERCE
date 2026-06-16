'use client'
import { useState } from 'react'
import { useSpecialOffers } from '@/lib/hooks/useProducts'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export default function SpecialOffersPage() {
  const { t } = useLanguage()
  const { data, isLoading } = useSpecialOffers()
  const [search, setSearch] = useState('')

  const raw: Parameters<typeof ProductCard>[0]['product'][] = data?.results || data || []
  const products = search
    ? raw.filter(p =>
        p.name_ar?.includes(search) ||
        p.name_en?.toLowerCase().includes(search.toLowerCase())
      )
    : raw

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">

        {/* Header */}
        <div className="mb-8 border-b border-outline-variant pb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-1 h-7 bg-secondary rounded-full flex-shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface leading-none">
              {t('العروض الخاصة', 'Special Offers')}
            </h1>
          </div>
          <p className="text-on-surface-variant text-sm mt-2 ms-4">
            {t('أفضل الأسعار والعروض المحدودة على ماكيناتنا الصناعية', 'Best prices and limited deals on our industrial machines')}
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('ابحث في العروض...', 'Search offers...')}
            className="w-full sm:w-80 bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
          />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-24">
            <LoadingSpinner size="lg" />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <svg className="w-10 h-10 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </div>
            <p className="text-on-surface-variant font-medium">
              {search ? t('لا توجد نتائج', 'No results found') : t('لا توجد عروض خاصة حالياً', 'No special offers at the moment')}
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs text-on-surface-variant mb-4">
              {t(`${products.length} عرض`, `${products.length} offers`)}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
