'use client'
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

export interface PickerProduct {
  id: number
  name_ar: string
  name_en: string
  effective_price: string
  stock: number
  main_image: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSelect: (product: PickerProduct) => void
  accessToken: string
}

export default function ProductPickerModal({ isOpen, onClose, onSelect, accessToken }: Props) {
  const { t, lang } = useLanguage()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(timer)
  }, [search])

  // Reset search when modal opens
  useEffect(() => {
    if (isOpen) setSearch('')
  }, [isOpen])

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-order-product-picker', debouncedSearch],
    queryFn: () =>
      api
        .get('/admin/orders/products/', {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: { q: debouncedSearch || undefined },
        })
        .then((r) => r.data as PickerProduct[]),
    enabled: isOpen,
    staleTime: 30_000,
  })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-outline-variant">
          <h3 className="text-lg font-bold text-on-surface">{t('اختر منتجاً', 'Select Product')}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-low transition-colors text-on-surface-variant"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-outline-variant">
          <div className="relative">
            <svg
              className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant"
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ابحث بالاسم أو الكود...', 'Search by name or SKU...')}
              className="w-full border border-outline-variant rounded-lg ps-9 pe-4 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white"
              autoFocus
            />
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <LoadingSpinner size="md" />
            </div>
          ) : products.length === 0 ? (
            <div className="py-10 text-center text-on-surface-variant text-sm">
              {t('لا توجد منتجات', 'No products found')}
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/50">
              {products.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => { onSelect(p); onClose() }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-low transition-colors text-start"
                  >
                    {/* Thumbnail */}
                    <div className="w-10 h-10 rounded-lg bg-surface-low overflow-hidden flex-shrink-0 border border-outline-variant">
                      {p.main_image ? (
                        <img
                          src={p.main_image}
                          alt={lang === 'ar' ? p.name_ar : p.name_en}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-on-surface-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-on-surface text-sm truncate">{p.name_ar}</p>
                      <p className="text-xs text-on-surface-variant">{formatPrice(parseFloat(p.effective_price), lang)}</p>
                    </div>

                    {/* Stock badge */}
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                        p.stock <= 5
                          ? 'bg-red-100 text-red-700'
                          : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {t('مخزون', 'Stock')}: {p.stock}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
