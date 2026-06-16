'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, useEffect } from 'react'
import { useProduct, useRelatedProducts } from '@/lib/hooks/useProducts'
import { useCart } from '@/lib/hooks/useCart'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import ProductCard from '@/components/store/ProductCard'
import { flyToCart } from '@/lib/utils/flyToCart'
import toast from 'react-hot-toast'
import { ShoppingCartIcon } from '@heroicons/react/24/outline'
import { trackProductView, trackCartEvent } from '@/lib/hooks/usePageTracker'
import { trackGAViewItem, trackGAAddToCart } from '@/lib/googleAnalytics'
import { trackMetaEvent } from '@/lib/metaPixel'

function ProductVideoPlayer({ url }: { url: string }) {
  const getYouTubeId = (u: string) => {
    const m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/)
    return m?.[1] || null
  }
  const getVimeoId = (u: string) => {
    const m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/)
    return m?.[1] || null
  }

  const ytId = getYouTubeId(url)
  const vimeoId = getVimeoId(url)

  if (ytId) {
    return (
      <div className="relative w-full rounded-lg overflow-hidden border border-outline-variant bg-black" style={{ aspectRatio: '16/9' }}>
        <iframe
          src={`https://www.youtube.com/embed/${ytId}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
    )
  }
  if (vimeoId) {
    return (
      <div className="relative w-full rounded-lg overflow-hidden border border-outline-variant bg-black" style={{ aspectRatio: '16/9' }}>
        <iframe
          src={`https://player.vimeo.com/video/${vimeoId}`}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
    )
  }
  return (
    <video
      src={url}
      controls
      preload="metadata"
      className="w-full rounded-lg border border-outline-variant bg-black max-h-96"
    />
  )
}

function RelatedProducts({ slug, t }: { slug: string; t: (ar: string, en: string) => string }) {
  const { data } = useRelatedProducts(slug)
  const related: Parameters<typeof ProductCard>[0]['product'][] = data?.results || data || []
  if (!related.length) return null
  return (
    <section className="border-t border-outline-variant mt-8 pt-10 pb-16 sm:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-6 bg-primary rounded-full flex-shrink-0" />
          <h2 className="text-lg sm:text-xl font-bold text-on-surface">
            {t('منتجات قد تعجبك', 'You May Also Like')}
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {related.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  )
}

export default function ProductDetailClient({ slug }: { slug: string }) {
  const { data: product, isLoading } = useProduct(slug)
  const { addItem } = useCart()
  const router = useRouter()
  const { lang, t } = useLanguage()
  const [qty, setQty] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const imageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (product?.id) {
      trackProductView(product.id, product.name_ar)
      trackGAViewItem({
        id: product.id,
        name: product.name_ar,
        price: parseFloat(product.effective_price),
        category: product.category?.name_ar,
      })
      trackMetaEvent('ViewContent', {
        content_ids: [product.id],
        content_name: product.name_ar,
        content_type: 'product',
        value: parseFloat(product.effective_price),
        currency: 'EGP',
      })
    }
  }, [product?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return (
    <div className="bg-surface min-h-screen flex justify-center py-32">
      <LoadingSpinner size="lg" />
    </div>
  )
  if (!product) return (
    <div className="bg-surface min-h-screen flex items-center justify-center">
      <p className="text-xl font-semibold text-on-surface-variant">
        {t('المنتج غير موجود', 'Product Not Found')}
      </p>
    </div>
  )

  const name = lang === 'ar' ? product.name_ar : (product.name_en || product.name_ar)
  const description = lang === 'ar' ? product.description_ar : (product.description_en || product.description_ar)
  const allImages = [product.main_image, ...(product.images?.map((i: { image: string }) => i.image) || [])].filter(Boolean)
  const hasDiscount = product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price)
  const outOfStock = product.stock === 0
  const stockTier = outOfStock ? 'out'
    : product.stock <= 3 ? 'critical'
    : product.stock <= 10 ? 'low'
    : 'normal'

  const handleAddToCart = () => {
    addItem({
      id: product.id, name_ar: product.name_ar, name_en: product.name_en,
      slug: product.slug, price: product.price, sale_price: product.sale_price,
      main_image: product.main_image, effective_price: product.effective_price,
    }, qty)
    flyToCart(imageRef.current, allImages[activeImage] || product.main_image)
    toast.success(t('تمت الإضافة إلى السلة', 'Added to cart'))
    trackCartEvent('add', { productId: product.id, productName: product.name_ar, cartValue: parseFloat(product.effective_price) * qty })
    trackGAAddToCart({ id: product.id, name: product.name_ar, price: parseFloat(product.effective_price), quantity: qty, category: product.category?.name_ar })
    trackMetaEvent('AddToCart', {
      content_ids: [product.id],
      content_name: product.name_ar,
      content_type: 'product',
      value: parseFloat(product.effective_price) * qty,
      currency: 'EGP',
      num_items: qty,
    })
  }

  const handleBuyNow = () => {
    addItem({
      id: product.id, name_ar: product.name_ar, name_en: product.name_en,
      slug: product.slug, price: product.price, sale_price: product.sale_price,
      main_image: product.main_image, effective_price: product.effective_price,
    }, qty)
    trackCartEvent('add', { productId: product.id, productName: product.name_ar, cartValue: parseFloat(product.effective_price) * qty })
    trackGAAddToCart({ id: product.id, name: product.name_ar, price: parseFloat(product.effective_price), quantity: qty, category: product.category?.name_ar })
    trackMetaEvent('AddToCart', {
      content_ids: [product.id],
      content_name: product.name_ar,
      content_type: 'product',
      value: parseFloat(product.effective_price) * qty,
      currency: 'EGP',
      num_items: qty,
    })
    router.push('/checkout')
  }

  const QtyControl = ({ compact = false }: { compact?: boolean }) => (
    <div className={`flex items-center border border-outline-variant rounded bg-white ${compact ? 'h-10' : 'h-12 sm:h-14'}`}>
      <button
        onClick={() => setQty(Math.max(1, qty - 1))}
        className={`text-on-surface-variant hover:text-on-surface hover:bg-surface transition-colors rounded-s ${compact ? 'w-9' : 'w-11 sm:w-12'} h-full`}
      >−</button>
      <span className={`flex items-center justify-center font-semibold text-on-surface border-x border-outline-variant ${compact ? 'w-9 text-base' : 'w-11 sm:w-12 text-lg sm:text-xl'} h-full`}>{qty}</span>
      <button
        onClick={() => setQty(Math.min(product.stock, qty + 1))}
        className={`text-on-surface-variant hover:text-on-surface hover:bg-surface transition-colors rounded-e ${compact ? 'w-9' : 'w-11 sm:w-12'} h-full`}
      >+</button>
    </div>
  )

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-40 sm:pb-10">

        {/* Breadcrumb */}
        <nav className="text-xs sm:text-sm text-on-surface-variant mb-6 flex items-center flex-wrap gap-1">
          <Link href="/" className="hover:text-primary transition-colors">{t('الرئيسية', 'Home')}</Link>
          <span className="opacity-40 mx-1">/</span>
          <Link href="/products" className="hover:text-primary transition-colors">{t('المنتجات', 'Products')}</Link>
          <span className="opacity-40 mx-1">/</span>
          <span className="text-primary line-clamp-1">{name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">

          {/* ── Images ── */}
          <div className="flex flex-col gap-3">
            <div ref={imageRef} className="relative aspect-square bg-white border border-outline-variant rounded-lg overflow-hidden">
              {allImages[activeImage] ? (
                <Image src={allImages[activeImage]} alt={name} fill
                  className="object-contain p-6 sm:p-10" unoptimized />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-on-surface-variant/20">
                  <svg className="w-20 h-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
              )}
              {/* badges */}
              <div className="absolute top-3 start-3 flex flex-col gap-1.5">
                {product.is_new_arrival && (
                  <span className="text-xs font-semibold bg-primary-container text-white px-2.5 py-0.5 rounded">{t('جديد', 'New')}</span>
                )}
                {hasDiscount && (
                  <span className="text-xs font-semibold bg-secondary text-white px-2.5 py-0.5 rounded">
                    -{Math.round((1 - parseFloat(product.sale_price!) / parseFloat(product.price)) * 100)}%
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {allImages.map((img: string, i: number) => (
                  <button key={i} onClick={() => setActiveImage(i)}
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 bg-white overflow-hidden border rounded transition-all ${
                      activeImage === i ? 'border-primary shadow-sm' : 'border-outline-variant hover:border-primary/50'
                    }`}>
                    <Image src={img} alt="" fill className="object-contain p-1.5" unoptimized />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Info ── */}
          <div className="flex flex-col">
            {/* Category */}
            {product.category && (
              <p className="text-primary text-xs font-semibold uppercase tracking-widest mb-2">
                {lang === 'ar' ? product.category.name_ar : (product.category.name_en || product.category.name_ar)}
              </p>
            )}

            {/* Name */}
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-on-surface mb-4 leading-tight">
              {name}
            </h1>

            {/* Tags */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
              {product.brand && (
                <span className="text-xs px-3 py-1 border border-outline-variant text-on-surface-variant rounded">
                  {product.brand.name}
                </span>
              )}
              <span className="text-xs px-3 py-1 border border-outline-variant text-on-surface-variant rounded">
                SKU: {product.sku}
              </span>
              {product.is_featured && (
                <span className="text-xs px-3 py-1 border border-primary/40 text-primary rounded bg-primary/5">
                  {t('مميز', 'Featured')}
                </span>
              )}
            </div>

            {/* Price */}
            <div className="flex items-end gap-3 mb-5 pb-5 border-b border-outline-variant">
              <p className="text-3xl sm:text-4xl font-bold text-primary leading-none">
                {formatPrice(product.effective_price, lang)}
              </p>
              {hasDiscount && (
                <p className="text-base sm:text-lg text-on-surface-variant line-through leading-none pb-0.5">
                  {formatPrice(product.price, lang)}
                </p>
              )}
            </div>

            {/* Stock Urgency */}
            <div className="mb-5">
              {stockTier === 'out' && (
                <p className="text-sm text-secondary flex items-center gap-2">
                  <span className="w-2 h-2 bg-secondary rounded-full flex-shrink-0" />
                  {t('نفذ المخزون', 'Out of Stock')}
                </p>
              )}

              {stockTier === 'critical' && (
                <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg leading-none">🔥</span>
                    <p className="text-sm font-bold text-red-600 animate-pulse">
                      {t(`آخر ${product.stock} ${product.stock === 1 ? 'قطعة' : 'قطع'} فقط!`, `Only ${product.stock} left in stock!`)}
                    </p>
                  </div>
                  <div className="w-full bg-red-100 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-red-500 h-full rounded-full" style={{ width: `${Math.max(6, product.stock * 6)}%` }} />
                  </div>
                  <p className="text-xs text-red-500">
                    {t('اطلب الآن قبل أن تنفد الكمية', 'Order now before it sells out')}
                  </p>
                </div>
              )}

              {stockTier === 'low' && (
                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base leading-none">⚡</span>
                    <p className="text-sm font-semibold text-amber-700">
                      {t(`كميات محدودة — ${product.stock} قطع فقط`, `Limited — only ${product.stock} units left`)}
                    </p>
                  </div>
                  <div className="w-full bg-amber-100 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: `${15 + product.stock * 2}%` }} />
                  </div>
                </div>
              )}

              {stockTier === 'normal' && (
                <p className="text-sm text-green-600 flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse flex-shrink-0" />
                  {t('متوفر في المخزون', 'In Stock')}
                </p>
              )}
            </div>

            {/* ── Desktop: qty + add to cart (hidden on mobile) ── */}
            {!outOfStock && (
              <div className="hidden sm:flex items-stretch gap-3 mb-8 pb-8 border-b border-outline-variant">
                <QtyControl />
                <button onClick={handleAddToCart}
                  className="flex-1 bg-white border-2 border-primary hover:bg-primary/5 text-primary flex items-center justify-center gap-2.5 px-6 h-14 rounded transition-colors active:scale-95">
                  <ShoppingCartIcon className="h-5 w-5 flex-shrink-0" />
                  <span className="font-semibold text-base">{t('أضف إلى السلة', 'Add to Cart')}</span>
                </button>
                <button onClick={handleBuyNow}
                  className="flex-1 bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-2.5 px-6 h-14 rounded transition-colors active:scale-95">
                  <span className="font-semibold text-base">{t('اشترِ الآن', 'Buy Now')}</span>
                </button>
              </div>
            )}

            {/* Description */}
            {description && (
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1 h-5 bg-primary rounded-full flex-shrink-0" />
                  <h3 className="font-semibold text-lg text-on-surface">
                    {t('الوصف', 'Description')}
                  </h3>
                </div>
                <p className="text-on-surface-variant text-base leading-relaxed whitespace-pre-wrap">
                  {description}
                </p>
              </div>
            )}

            {/* Specs */}
            {product.specs?.length > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1 h-5 bg-primary rounded-full flex-shrink-0" />
                  <h3 className="font-semibold text-lg text-on-surface">
                    {t('المواصفات الفنية', 'Specifications')}
                  </h3>
                </div>
                <div className="border border-outline-variant rounded-lg bg-white overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-outline-variant">
                      {product.specs.map((spec: { id: number; key_ar: string; key_en: string; value_ar: string; value_en: string }) => (
                        <tr key={spec.id} className="hover:bg-surface transition-colors">
                          <td className="px-4 py-3 font-medium text-primary w-2/5 border-e border-outline-variant">
                            {lang === 'ar' ? spec.key_ar : (spec.key_en || spec.key_ar)}
                          </td>
                          <td className="px-4 py-3 text-on-surface-variant">
                            {lang === 'ar' ? spec.value_ar : (spec.value_en || spec.value_ar)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Video */}
            {product.video_url && (
              <div className="mt-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1 h-5 bg-primary rounded-full flex-shrink-0" />
                  <h3 className="font-semibold text-lg text-on-surface">
                    {t('فيديو المنتج', 'Product Video')}
                  </h3>
                </div>
                <ProductVideoPlayer url={product.video_url} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile sticky bottom bar ── */}
      {!outOfStock && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-outline-variant px-3 py-2.5 shadow-lg space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex-shrink-0">
              <p className="font-bold text-base text-primary leading-none">{formatPrice(product.effective_price, lang)}</p>
              {hasDiscount && (
                <p className="text-[11px] text-on-surface-variant line-through leading-tight mt-0.5">
                  {formatPrice(product.price, lang)}
                </p>
              )}
              {stockTier === 'critical' && (
                <p className="text-[10px] font-bold text-red-600 animate-pulse leading-tight mt-0.5">
                  🔥 {t(`آخر ${product.stock} قطع`, `Only ${product.stock} left`)}
                </p>
              )}
              {stockTier === 'low' && (
                <p className="text-[10px] font-semibold text-amber-600 leading-tight mt-0.5">
                  ⚡ {t(`${product.stock} قطع فقط`, `${product.stock} left`)}
                </p>
              )}
            </div>
            <div className="flex-1" />
            <QtyControl compact />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleAddToCart}
              className="flex-1 flex items-center justify-center gap-2 bg-white border-2 border-primary text-primary font-medium text-sm px-3 h-10 rounded transition-colors active:scale-95">
              <ShoppingCartIcon className="h-4 w-4" />
              {t('أضف', 'Add')}
            </button>
            <button onClick={handleBuyNow}
              className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold text-sm px-3 h-10 rounded transition-colors active:scale-95">
              {t('اشترِ الآن', 'Buy Now')}
            </button>
          </div>
        </div>
      )}

      {/* Out of stock mobile bar */}
      {outOfStock && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-outline-variant px-4 py-3 flex items-center justify-center shadow-lg">
          <span className="font-semibold text-secondary">
            {t('نفذ المخزون', 'Out of Stock')}
          </span>
        </div>
      )}

      {/* ── Related Products ── */}
      <RelatedProducts slug={slug} t={t} />
    </div>
  )
}
