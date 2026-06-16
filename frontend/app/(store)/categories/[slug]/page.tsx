'use client'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCategories } from '@/lib/hooks/useProducts'
import api from '@/lib/api'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

interface Props { params: { slug: string } }

export default function CategoryProductsPage({ params }: Props) {
  const { slug } = params
  const { t, lang } = useLanguage()

  // Use the cached categories list — no separate detail endpoint exists
  const { data: categoriesData, isLoading: catLoading } = useCategories()
  const categoriesList: { id: number; slug: string; name_ar: string; name_en: string }[] =
    Array.isArray(categoriesData) ? categoriesData : (categoriesData?.results ?? [])
  const catData = categoriesList.find((c) => c.slug === slug) ?? null

  const { data, isLoading } = useQuery({
    queryKey: ['category-products', slug],
    queryFn: () => api.get(`/categories/${slug}/products/`).then((r) => r.data),
  })

  const products = data?.results || data || []

  if (catLoading || isLoading) return (
    <div className="bg-surface min-h-screen flex justify-center py-24">
      <LoadingSpinner size="lg" />
    </div>
  )

  const categoryName = catData
    ? (lang === 'ar' ? catData.name_ar : (catData.name_en || catData.name_ar))
    : slug

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Header */}
        <div className="mb-8 border-b border-outline-variant pb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
            <h1 className="text-3xl sm:text-4xl font-bold text-on-surface">
              {categoryName}
            </h1>
          </div>
          <p className="text-on-surface-variant text-sm ps-4 mt-0.5">
            {products.length} {t('منتج', 'products')}
          </p>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-outline-variant rounded-lg">
            <p className="text-on-surface-variant">
              {t('لا توجد منتجات في هذه الفئة', 'No products in this category')}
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
    </div>
  )
}
