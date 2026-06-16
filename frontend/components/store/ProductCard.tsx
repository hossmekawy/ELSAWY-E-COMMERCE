'use client'
import { useRef, useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCartIcon } from '@heroicons/react/24/outline'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCart } from '@/lib/hooks/useCart'
import { formatPrice } from '@/lib/utils/formatPrice'
import { flyToCart } from '@/lib/utils/flyToCart'
import toast from 'react-hot-toast'

interface ListImage {
  image: string
  alt_text: string
}

interface Product {
  id: number
  name_ar: string
  name_en: string
  slug: string
  price: string
  sale_price: string | null
  effective_price: string
  main_image: string | null
  images?: ListImage[]
  is_featured: boolean
  is_new_arrival: boolean
  stock: number
  category_name?: string
}

export default function ProductCard({ product, showOfferBadge }: { product: Product; showOfferBadge?: boolean }) {
  const { lang, t } = useLanguage()
  const { addItem } = useCart()
  const name = lang === 'ar' ? product.name_ar : (product.name_en || product.name_ar)
  const hasDiscount = product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price)
  const discountPct = hasDiscount
    ? Math.round((1 - parseFloat(product.sale_price!) / parseFloat(product.price)) * 100)
    : 0
  const outOfStock = product.stock === 0
  const stockTier = outOfStock ? 'out'
    : product.stock <= 3 ? 'critical'
    : product.stock <= 10 ? 'low'
    : 'normal'

  // Build ordered image list: main_image first, then deduplicated gallery
  const galleryUrls = (product.images || []).map(i => i.image).filter(Boolean)
  const allImages = [
    ...(product.main_image ? [product.main_image] : []),
    ...galleryUrls.filter(url => url !== product.main_image),
  ]
  const hasSlider = allImages.length > 1

  const [activeIdx, setActiveIdx] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const imageRef = useRef<HTMLDivElement>(null)

  const startSlider = () => {
    if (!hasSlider) return
    setIsHovered(true)
    intervalRef.current = setInterval(() => {
      setActiveIdx(prev => (prev + 1) % allImages.length)
    }, 1500)
  }

  const stopSlider = () => {
    setIsHovered(false)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setActiveIdx(0)
  }

  // Cleanup interval on unmount
  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current) }, [])

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    addItem({
      id: product.id, name_ar: product.name_ar, name_en: product.name_en,
      slug: product.slug, price: product.price, sale_price: product.sale_price,
      main_image: product.main_image, effective_price: product.effective_price,
    })
    flyToCart(imageRef.current, allImages[0] || product.main_image)
    toast.success(t('تمت الإضافة إلى السلة', 'Added to cart'))
  }

  return (
    <Link href={`/products/${product.slug}`} className="group block h-full">
      <div
        className="bg-white border border-outline-variant hover:border-primary/40 transition-all duration-200 rounded-lg flex flex-col h-full overflow-hidden hover:shadow-card-hover"
        onMouseEnter={startSlider}
        onMouseLeave={stopSlider}
      >

        {/* ── Image / Slider ── */}
        <div ref={imageRef} className="relative aspect-[4/3] bg-surface-low overflow-hidden">

          {allImages.length === 0 ? (
            /* No image placeholder — identical to original */
            <div className="absolute inset-0 flex items-center justify-center text-outline-variant">
              <svg className="w-14 h-14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>

          ) : hasSlider ? (
            /* Multi-image: stacked layers, crossfade via opacity */
            allImages.map((src, idx) => (
              <Image
                key={idx}
                src={src}
                alt={name}
                fill
                className={`object-contain p-4 transition-opacity duration-300 ${
                  idx === activeIdx ? 'opacity-100' : 'opacity-0'
                }`}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                unoptimized
              />
            ))

          ) : (
            /* Single image — original scale-on-hover behaviour preserved exactly */
            <Image
              src={allImages[0]}
              alt={name}
              fill
              className="object-contain p-4 group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              unoptimized
            />
          )}

          {/* Badges */}
          <div className="absolute top-2 start-2 flex flex-col gap-1 z-10">
            {showOfferBadge && (
              <span className="text-[10px] font-bold bg-secondary text-white px-2 py-0.5 rounded">
                {t('عرض خاص', 'OFFER')}
              </span>
            )}
            {product.is_new_arrival && (
              <span className="text-xs bg-primary text-white px-2 py-0.5 rounded font-semibold">
                {t('جديد', 'NEW')}
              </span>
            )}
            {hasDiscount && (
              <span className="text-xs bg-secondary text-white px-2 py-0.5 rounded font-semibold">
                -{discountPct}%
              </span>
            )}
          </div>

          {/* Full overlay CTA — only for single-image products (original behaviour) */}
          {!outOfStock && !hasSlider && (
            <div className="absolute inset-0 bg-primary/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
              <span className="bg-white text-primary font-semibold text-sm px-5 py-2 rounded flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                {t('عرض التفاصيل', 'View Details')}
              </span>
            </div>
          )}

          {/* Slider progress dots — appear only when hovering a multi-image card */}
          {hasSlider && isHovered && (
            <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1 z-20 pointer-events-none">
              {allImages.map((_, idx) => (
                <span
                  key={idx}
                  className={`block rounded-full transition-all duration-200 shadow-sm ${
                    idx === activeIdx
                      ? 'w-4 h-1.5 bg-primary'
                      : 'w-1.5 h-1.5 bg-white/80 border border-primary/30'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Out of stock overlay — unchanged */}
          {outOfStock && (
            <div className="absolute inset-0 bg-surface/90 flex items-center justify-center z-10">
              <span className="text-sm text-secondary border border-secondary/40 bg-secondary/5 px-4 py-1.5 rounded font-semibold">
                {t('نفذ المخزون', 'OUT OF STOCK')}
              </span>
            </div>
          )}
        </div>

        {/* ── Info — unchanged ── */}
        <div className="p-4 flex flex-col flex-1">
          {product.category_name && (
            <p className="text-[11px] text-primary font-semibold uppercase tracking-widest mb-1">
              {product.category_name}
            </p>
          )}
          <h3 className="font-semibold text-sm sm:text-base text-on-surface line-clamp-2 leading-snug group-hover:text-primary transition-colors">
            {name}
          </h3>

          {/* Stock urgency */}
          {stockTier === 'critical' && (
            <p className="text-[11px] font-semibold text-red-600 animate-pulse mt-1.5 flex items-center gap-1">
              <span>🔥</span>
              {t(`آخر ${product.stock} ${product.stock === 1 ? 'قطعة' : 'قطع'} فقط!`, `Only ${product.stock} left!`)}
            </p>
          )}
          {stockTier === 'low' && (
            <p className="text-[11px] font-semibold text-primary mt-1.5 flex items-center gap-1">
              <span>⚡</span>
              {t(`${product.stock} قطع فقط`, `${product.stock} left`)}
            </p>
          )}

          <div className="flex-1" />

          {/* Price + cart — unchanged */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-outline-variant gap-2">
            <div className="min-w-0">
              <p className="font-bold text-lg text-primary leading-none">
                {formatPrice(product.effective_price, lang)}
              </p>
              {hasDiscount && (
                <p className="text-xs text-outline line-through leading-tight mt-0.5">
                  {formatPrice(product.price, lang)}
                </p>
              )}
            </div>
            {!outOfStock && (
              <button
                onClick={handleAddToCart}
                className="w-9 h-9 bg-primary/10 border border-primary/30 hover:bg-primary text-primary hover:text-white flex items-center justify-center rounded transition-colors flex-shrink-0"
                aria-label={t('أضف إلى السلة', 'Add to cart')}
              >
                <ShoppingCartIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
