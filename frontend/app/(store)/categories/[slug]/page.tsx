'use client'
import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

interface Props { params: Promise<{ slug: string }> }

export default function CategoryProductsPage({ params }: Props) {
  const { slug } = use(params)
  const { t, lang } = useLanguage()

  const { data: catData, isLoading: catLoading } = useQuery({
    queryKey: ['category', slug],
    queryFn: () => api.get(`/categories/${slug}/`).then((r) => r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['category-products', slug],
    queryFn: () => api.get(`/categories/${slug}/products/`).then((r) => r.data),
  })

  const products = data?.results || data || []

  if (catLoading || isLoading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {catData ? (lang === 'ar' ? catData.name_ar : catData.name_en) : slug}
        </h1>
        <p className="text-gray-500 mt-1">{products.length} {t('منتج', 'products')}</p>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>{t('لا توجد منتجات في هذه الفئة', 'No products in this category')}</p>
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
