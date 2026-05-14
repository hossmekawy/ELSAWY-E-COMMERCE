'use client'
import { useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCategories } from '@/lib/hooks/useProducts'
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline'

function ProductsContent() {
  const { t, lang } = useLanguage()
  const searchParams = useSearchParams()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    min_price: '',
    max_price: '',
    is_featured: searchParams.get('featured') === 'true',
    is_new_arrival: searchParams.get('new_arrival') === 'true',
  })
  const [filtersOpen, setFiltersOpen] = useState(false)

  const { data: categoriesData } = useCategories()
  const categories = categoriesData?.results || categoriesData || []

  const params: Record<string, string | number | boolean> = { page }
  if (filters.category) params.category_slug = filters.category
  if (filters.min_price) params.min_price = filters.min_price
  if (filters.max_price) params.max_price = filters.max_price
  if (filters.is_featured) params.is_featured = true
  if (filters.is_new_arrival) params.is_new_arrival = true

  const { data, isLoading } = useQuery({
    queryKey: ['products', params],
    queryFn: async () => {
      const res = await api.get('/products/', { params })
      return res.data
    },
  })

  const products = data?.results || data || []
  const totalPages = data?.count ? Math.ceil(data.count / 20) : 1

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('جميع المنتجات', 'All Products')}</h1>
          {data?.count && (
            <p className="text-gray-500 text-sm mt-1">
              {data.count} {t('منتج', 'products')}
            </p>
          )}
        </div>
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm hover:border-primary hover:text-primary transition-colors"
        >
          <AdjustmentsHorizontalIcon className="h-4 w-4" />
          {t('تصفية', 'Filter')}
        </button>
      </div>

      <div className="flex gap-6">
        {/* Filters sidebar */}
        {filtersOpen && (
          <aside className="w-64 flex-shrink-0">
            <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
              <h3 className="font-bold text-gray-900">{t('تصفية النتائج', 'Filter Results')}</h3>

              <div>
                <label className="text-sm font-medium text-gray-700 block mb-2">{t('الفئة', 'Category')}</label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">{t('جميع الفئات', 'All Categories')}</option>
                  {categories.map((cat: { id: number; slug: string; name_ar: string; name_en: string }) => (
                    <option key={cat.id} value={cat.slug}>
                      {lang === 'ar' ? cat.name_ar : cat.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 block mb-2">{t('السعر', 'Price')}</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder={t('من', 'Min')}
                    value={filters.min_price}
                    onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="number"
                    placeholder={t('إلى', 'Max')}
                    value={filters.max_price}
                    onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.is_featured}
                    onChange={(e) => setFilters({ ...filters, is_featured: e.target.checked })}
                    className="rounded text-primary focus:ring-primary"
                  />
                  {t('المميزة فقط', 'Featured Only')}
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.is_new_arrival}
                    onChange={(e) => setFilters({ ...filters, is_new_arrival: e.target.checked })}
                    className="rounded text-primary focus:ring-primary"
                  />
                  {t('وصل حديثاً', 'New Arrivals')}
                </label>
              </div>

              <button
                onClick={() => setFilters({ category: '', min_price: '', max_price: '', is_featured: false, is_new_arrival: false })}
                className="text-sm text-gray-500 hover:text-primary underline"
              >
                {t('مسح التصفية', 'Clear Filters')}
              </button>
            </div>
          </aside>
        )}

        {/* Products grid */}
        <div className="flex-1">
          {isLoading ? (
            <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-xl font-medium">{t('لا توجد منتجات', 'No products found')}</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((product: { id: number; name_ar: string; name_en: string; slug: string; price: string; sale_price: string | null; effective_price: string; main_image: string | null; is_featured: boolean; is_new_arrival: boolean; stock: number; category_name?: string }) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>}>
      <ProductsContent />
    </Suspense>
  )
}
