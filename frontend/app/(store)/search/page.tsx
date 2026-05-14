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
      <div className="text-center py-24 text-gray-400">
        <p>{t('أدخل كلمة للبحث', 'Enter a search term')}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">
          {t('نتائج البحث عن', 'Search results for')} &ldquo;{q}&rdquo;
        </h1>
        {!isLoading && (
          <p className="text-gray-500 text-sm mt-1">{products.length} {t('نتيجة', 'results')}</p>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>{t('لا توجد نتائج', 'No results found')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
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
    <div className="max-w-6xl mx-auto px-4 py-10">
      <Suspense fallback={<div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>}>
        <SearchResults />
      </Suspense>
    </div>
  )
}
