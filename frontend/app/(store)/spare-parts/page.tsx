'use client'
import { useState } from 'react'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCart } from '@/lib/hooks/useCart'
import { formatPrice } from '@/lib/utils/formatPrice'
import { flyToCart } from '@/lib/utils/flyToCart'
import api from '@/lib/api'
import Badge from '@/components/shared/Badge'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

interface SparePart {
  id: number
  name_ar: string
  name_en: string
  sku: string
  price: string
  stock: number
  image?: string
  description_ar?: string
  description_en?: string
  brand?: { name: string }
}

export default function SparePartsPage() {
  const { t, lang } = useLanguage()
  const { addItem } = useCart()
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['spare-parts', search],
    queryFn: () => api.get('/spare-parts/', { params: search ? { search } : {} }).then((r) => r.data),
  })

  const parts: SparePart[] = data?.results || data || []

  const handleAdd = (part: SparePart, e: React.MouseEvent) => {
    addItem({
      id: part.id,
      name_ar: part.name_ar,
      name_en: part.name_en,
      slug: `spare-${part.id}`,
      price: part.price,
      sale_price: null,
      effective_price: part.price,
      main_image: part.image || null,
    })
    const card = (e.currentTarget as HTMLElement).closest('.group') as HTMLElement | null
    flyToCart(card?.querySelector<HTMLElement>('[data-spare-image]') ?? null, part.image)
    toast.success(t('تمت الإضافة للسلة', 'Added to cart'))
  }

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Header */}
        <div className="mb-8 border-b border-outline-variant pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
            <h1 className="text-3xl sm:text-4xl font-bold text-on-surface">
              {t('قطع الغيار', 'Spare Parts')}
            </h1>
          </div>
          <p className="text-on-surface-variant text-base sm:text-lg ps-4">
            {t('قطع غيار أصلية لجميع أنواع الماكينات', 'Original spare parts for all machine types')}
          </p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ابحث عن قطع الغيار...', 'Search spare parts...')}
              className="w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded ps-10 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : parts.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-outline-variant rounded-lg">
            <svg className="w-16 h-16 text-on-surface-variant/20 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            </svg>
            <p className="text-on-surface-variant">
              {t('لا توجد قطع غيار', 'No spare parts found')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {parts.map((part) => (
              <div key={part.id} className="bg-white border border-outline-variant rounded-lg hover:border-primary/40 hover:shadow-card transition-all overflow-hidden group">
                <div data-spare-image className="h-44 relative bg-surface flex items-center justify-center">
                  {part.image ? (
                    <Image src={part.image} alt={lang === 'ar' ? part.name_ar : (part.name_en || part.name_ar)} fill className="object-contain p-6" />
                  ) : (
                    <svg className="w-20 h-20 text-on-surface-variant/15" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    </svg>
                  )}
                </div>
                <div className="p-5 border-t border-outline-variant">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-on-surface text-sm leading-tight group-hover:text-primary transition-colors">
                      {lang === 'ar' ? part.name_ar : (part.name_en || part.name_ar)}
                    </h3>
                    <Badge variant={part.stock > 0 ? 'success' : 'danger'} size="sm">
                      {part.stock > 0 ? t('متوفر', 'In Stock') : t('نفذ', 'Out')}
                    </Badge>
                  </div>
                  <p className="text-xs text-on-surface-variant font-mono mb-1">{part.sku}</p>
                  {part.brand && <p className="text-xs text-on-surface-variant mb-4">{part.brand.name}</p>}
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-xl text-primary">{formatPrice(parseFloat(part.price), lang)}</p>
                    <button
                      onClick={(e) => handleAdd(part, e)}
                      disabled={part.stock === 0}
                      className="bg-primary text-white font-medium text-sm px-4 py-2 rounded hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {t('أضف للسلة', 'Add')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
