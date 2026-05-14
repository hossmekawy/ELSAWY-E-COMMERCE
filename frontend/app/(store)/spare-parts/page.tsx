'use client'
import { useState } from 'react'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCart } from '@/lib/hooks/useCart'
import { formatPrice } from '@/lib/utils/formatPrice'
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

  const handleAdd = (part: SparePart) => {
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
    toast.success(t('تمت الإضافة للسلة', 'Added to cart'))
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('قطع الغيار', 'Spare Parts')}</h1>
        <p className="text-gray-500">{t('قطع غيار أصلية لجميع أنواع الماكينات', 'Original spare parts for all machine types')}</p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ابحث عن قطع الغيار...', 'Search spare parts...')}
            className="w-full border border-gray-200 rounded-xl ps-10 pe-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : parts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>{t('لا توجد قطع غيار', 'No spare parts found')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {parts.map((part) => (
            <div key={part.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="h-40 relative bg-gray-50">
                {part.image ? (
                  <Image src={part.image} alt={part.name_ar} fill className="object-contain p-4" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-200">
                    <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-gray-900 text-sm leading-tight">
                    {lang === 'ar' ? part.name_ar : part.name_en}
                  </h3>
                  <Badge variant={part.stock > 0 ? 'success' : 'danger'} size="sm">
                    {part.stock > 0 ? t('متوفر', 'In Stock') : t('نفذ', 'Out')}
                  </Badge>
                </div>
                <p className="text-xs text-gray-400 font-mono mb-1">{part.sku}</p>
                {part.brand && <p className="text-xs text-gray-500 mb-3">{part.brand.name}</p>}
                <div className="flex items-center justify-between">
                  <p className="font-bold text-primary">{formatPrice(parseFloat(part.price), lang)}</p>
                  <button
                    onClick={() => handleAdd(part)}
                    disabled={part.stock === 0}
                    className="text-sm bg-primary text-white rounded-lg px-3 py-1.5 hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
  )
}
