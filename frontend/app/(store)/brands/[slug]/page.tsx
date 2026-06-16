'use client'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

interface Props { params: { slug: string } }

export default function BrandProductsPage({ params }: Props) {
  const { slug } = params
  const { t } = useLanguage()

  const { data: brand, isLoading: brandLoading } = useQuery({
    queryKey: ['brand', slug],
    queryFn: () => api.get(`/brands/${slug}/`).then((r) => r.data),
  })

  const { data, isLoading: productsLoading } = useQuery({
    queryKey: ['brand-products', slug],
    queryFn: () => api.get(`/brands/${slug}/products/`).then((r) => r.data),
  })

  const products = data?.results || data || []

  if (brandLoading || productsLoading) {
    return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
  }

  return (
    <div className="bg-primary min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Brand header */}
        <div className="flex items-center gap-6 mb-12 border-b border-white/10 pb-8">
          {brand?.logo && (
            <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-white flex-shrink-0 flex items-center justify-center p-3 relative overflow-hidden">
              <Image
                src={brand.logo}
                alt={brand.name}
                fill
                className="object-contain p-3"
              />
            </div>
          )}
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-6 h-1 bg-accent" />
              <h1 className="text-4xl font-bebas text-light-offwhite uppercase tracking-wider">
                {brand?.name || slug}
              </h1>
            </div>
            {brand?.description && (
              <p className="text-light-gray font-barlow-condensed text-base uppercase tracking-wide max-w-xl">
                {brand.description}
              </p>
            )}
            <p className="text-accent font-bebas text-xl mt-2 tracking-widest">
              {products.length} {t('منتج', 'PRODUCTS')}
            </p>
          </div>
        </div>

        {/* Products grid */}
        {products.length === 0 ? (
          <div className="text-center py-20 bg-charcoal border border-dashed border-white/20">
            <p className="font-barlow-condensed text-light-gray uppercase">
              {t('لا توجد منتجات لهذه العلامة التجارية', 'NO PRODUCTS FOR THIS BRAND YET')}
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
