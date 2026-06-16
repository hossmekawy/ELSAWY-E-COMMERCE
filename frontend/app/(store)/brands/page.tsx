'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useBrands } from '@/lib/hooks/useProducts'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export default function BrandsPage() {
  const { t } = useLanguage()
  const { data, isLoading } = useBrands()

  const brands: { id: number; name: string; slug: string; logo: string; description?: string }[] =
    Array.isArray(data) ? data : (data?.results ?? [])

  if (isLoading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>

  return (
    <div className="bg-primary min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-12 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-1 bg-accent" />
            <h1 className="text-4xl font-bebas text-light-offwhite uppercase tracking-wider">
              {t('علاماتنا التجارية', 'OUR BRANDS')}
            </h1>
          </div>
          <p className="text-light-gray font-barlow-condensed text-lg uppercase tracking-wide">
            {t('نحن وكلاء لكبرى الشركات العالمية', 'AUTHORIZED DEALERS FOR GLOBAL BRANDS')}
          </p>
        </div>

        {brands.length === 0 ? (
          <div className="text-center py-20 bg-charcoal border border-dashed border-white/20">
            <p className="font-barlow-condensed text-light-gray uppercase">
              {t('لا توجد علامات تجارية حالياً', 'NO BRANDS AVAILABLE YET')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="flex flex-col items-center gap-4 group"
              >
                <div className="w-full aspect-square rounded-2xl bg-white overflow-hidden flex items-center justify-center transition-all duration-300 group-hover:shadow-[0_0_24px_rgba(46,155,245,0.4)] group-hover:scale-105 border-2 border-transparent group-hover:border-accent p-4 relative">
                  {brand.logo ? (
                    <Image
                      src={brand.logo}
                      alt={brand.name}
                      fill
                      className="object-contain p-4"
                    />
                  ) : (
                    <span className="font-bebas text-3xl text-primary">
                      {brand.name.substring(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="font-barlow-condensed font-semibold text-light-gray text-center uppercase tracking-wider group-hover:text-accent transition-colors text-sm">
                  {brand.name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
