'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'
import api from '@/lib/api'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import { cld } from '@/lib/utils/cloudinary'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

interface SearchProduct {
  id: number
  name_ar: string
  name_en: string
  slug: string
  sku: string
  price: string
  sale_price: string | null
  effective_price: string
  main_image: string | null
}

const RESULTS_LIMIT = 6

export default function SearchAutocomplete({ onClose }: { onClose: () => void }) {
  const { t, lang } = useLanguage()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  // Debounce input → live search after 300ms of no typing
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => clearTimeout(handle)
  }, [query])

  const { data, isFetching } = useQuery({
    queryKey: ['search-autocomplete', debouncedQuery],
    queryFn: () => api.get('/search/', { params: { q: debouncedQuery } }).then((r) => r.data),
    enabled: debouncedQuery.length >= 2,
    staleTime: 1000 * 30,
  })

  const results: SearchProduct[] = (data?.results || data || []).slice(0, RESULTS_LIMIT)
  const showDropdown = debouncedQuery.length >= 2
  const totalCount: number = data?.count ?? results.length

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [onClose])

  function goToFullResults() {
    if (!query.trim()) return
    router.push(`/search?q=${encodeURIComponent(query.trim())}`)
    onClose()
  }

  return (
    <div ref={containerRef} className="relative w-60 sm:w-80">
      <div className="flex items-center gap-2 bg-surface-low border border-outline-variant rounded px-3 py-2">
        <MagnifyingGlassIcon className="h-4 w-4 text-outline flex-shrink-0" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') goToFullResults()
            if (e.key === 'Escape') onClose()
          }}
          placeholder={t('ابحث بالاسم أو الكود...', 'Search by name or code...')}
          className="bg-transparent text-sm outline-none w-full text-on-surface placeholder:text-outline"
        />
        <button onClick={onClose} aria-label={t('إغلاق', 'Close')}>
          <XMarkIcon className="h-4 w-4 text-outline" />
        </button>
      </div>

      {showDropdown && (
        <div className="absolute top-full mt-1.5 inset-x-0 bg-white border border-outline-variant rounded-lg shadow-lg max-h-[28rem] overflow-y-auto z-50">
          {isFetching ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : results.length === 0 ? (
            <p className="text-center text-sm text-on-surface-variant py-8 px-4">
              {t('لا توجد نتائج', 'No results found')}
            </p>
          ) : (
            <>
              <ul className="divide-y divide-outline-variant/60">
                {results.map((p) => {
                  const name = lang === 'ar' ? p.name_ar : (p.name_en || p.name_ar)
                  const hasDiscount = p.sale_price && parseFloat(p.sale_price) < parseFloat(p.price)
                  return (
                    <li key={p.id}>
                      <Link
                        href={`/products/${p.slug}`}
                        onClick={onClose}
                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-low transition-colors"
                      >
                        <div className="relative w-12 h-12 flex-shrink-0 rounded border border-outline-variant bg-surface-low overflow-hidden">
                          {p.main_image ? (
                            <Image
                              src={cld(p.main_image, 'f_auto,q_auto,w_96')}
                              alt={name}
                              fill
                              className="object-contain p-1"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-outline text-[10px]">
                              {t('بدون صورة', 'No image')}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-on-surface truncate">{name}</p>
                          <p className="text-xs text-on-surface-variant">SKU: {p.sku}</p>
                        </div>
                        <div className="flex-shrink-0 text-end">
                          {hasDiscount ? (
                            <>
                              <p className="text-sm font-bold text-primary">{formatPrice(p.effective_price, lang)}</p>
                              <p className="text-[11px] text-on-surface-variant line-through">{formatPrice(p.price, lang)}</p>
                            </>
                          ) : (
                            <p className="text-sm font-bold text-on-surface">{formatPrice(p.price, lang)}</p>
                          )}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
              {totalCount > RESULTS_LIMIT && (
                <button
                  onClick={goToFullResults}
                  className="w-full text-center text-sm font-medium text-primary py-2.5 border-t border-outline-variant hover:bg-surface-low transition-colors"
                >
                  {t(`عرض كل النتائج (${totalCount})`, `View all results (${totalCount})`)}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
