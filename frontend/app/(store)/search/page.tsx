'use client'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import { Suspense } from 'react'

function SearchResults() {
  const searchParams = useSearchParams()
  const q = searchParams.get('q') || ''
  const { t } = useLanguage()

  const { data, isLoading } = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.get('/search/', { params: { q } }).then((r) => r.data),
    enabled: q.length > 0,
  })

  const products = data?.results || data || []

  if (!q) {
    return (
      <div className="text-center py-24">
        <svg className="w-16 h-16 text-on-surface-variant/20 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <p className="text-on-surface-variant">
          {t('أدخل كلمة للبحث', 'Enter a search term')}
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8 border-b border-outline-variant pb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface">
            {t('نتائج البحث', 'Search Results')}
          </h1>
        </div>
        <p className="text-on-surface-variant text-sm ps-4 mt-0.5">
          {t('البحث عن', 'For')} &ldquo;{q}&rdquo;
          {!isLoading && ` — ${products.length} ${t('نتيجة', 'results')}`}
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white border border-dashed border-outline-variant rounded-lg">
          <p className="text-on-surface-variant">
            {t('لا توجد نتائج لهذا البحث', 'No results found')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product: Parameters<typeof ProductCard>[0]['product']) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Suspense fallback={<div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>}>
          <SearchResults />
        </Suspense>
      </div>
    </div>
  )
}
