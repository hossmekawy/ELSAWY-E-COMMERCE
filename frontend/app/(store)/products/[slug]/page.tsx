'use client'
import { use } from 'react'
import Image from 'next/image'
import { useState } from 'react'
import { useProduct } from '@/lib/hooks/useProducts'
import { useCart } from '@/lib/hooks/useCart'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { formatPrice } from '@/lib/utils/formatPrice'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Badge from '@/components/shared/Badge'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'
import { ShoppingCartIcon, TagIcon } from '@heroicons/react/24/outline'

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { data: product, isLoading } = useProduct(slug)
  const { addItem } = useCart()
  const { lang, t } = useLanguage()
  const [qty, setQty] = useState(1)
  const [activeImage, setActiveImage] = useState(0)

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
  if (!product) return <div className="text-center py-16 text-gray-400">{t('المنتج غير موجود', 'Product not found')}</div>

  const name = lang === 'ar' ? product.name_ar : product.name_en
  const description = lang === 'ar' ? product.description_ar : product.description_en
  const allImages = [product.main_image, ...(product.images?.map((i: { image: string }) => i.image) || [])].filter(Boolean)

  const handleAddToCart = () => {
    addItem({
      id: product.id, name_ar: product.name_ar, name_en: product.name_en,
      slug: product.slug, price: product.price, sale_price: product.sale_price,
      main_image: product.main_image, effective_price: product.effective_price,
    }, qty)
    toast.success(t('تمت الإضافة إلى السلة', 'Added to cart'))
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 mb-6">
        <span>{t('الرئيسية', 'Home')}</span>
        <span className="mx-2">/</span>
        <span>{t('المنتجات', 'Products')}</span>
        <span className="mx-2">/</span>
        <span className="text-primary font-medium">{name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Images */}
        <div>
          <div className="relative aspect-square bg-gray-50 rounded-2xl overflow-hidden border mb-4">
            {allImages[activeImage] ? (
              <Image src={allImages[activeImage]} alt={name} fill className="object-contain p-6" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-200">
                <TagIcon className="w-24 h-24" />
              </div>
            )}
          </div>
          {allImages.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {allImages.map((img: string, i: number) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${activeImage === i ? 'border-primary' : 'border-gray-200'}`}
                >
                  <Image src={img} alt="" fill className="object-contain p-1" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.category && (
            <p className="text-sm text-gray-400 mb-2">
              {lang === 'ar' ? product.category.name_ar : product.category.name_en}
            </p>
          )}
          <h1 className="text-2xl font-bold text-gray-900 mb-3 leading-tight">{name}</h1>

          <div className="flex items-center gap-3 mb-4">
            {product.brand && (
              <Badge variant="gray">{product.brand.name}</Badge>
            )}
            <Badge variant="gray">SKU: {product.sku}</Badge>
            {product.is_new_arrival && <Badge variant="accent">{t('جديد', 'New')}</Badge>}
            {product.is_featured && <Badge variant="primary">{t('مميز', 'Featured')}</Badge>}
          </div>

          {/* Price */}
          <div className="flex items-end gap-3 mb-6">
            <p className="text-3xl font-bold text-primary">
              {formatPrice(product.effective_price, lang)}
            </p>
            {product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price) && (
              <p className="text-lg text-gray-400 line-through pb-0.5">
                {formatPrice(product.price, lang)}
              </p>
            )}
          </div>

          {/* Stock */}
          <div className="mb-6">
            {product.stock > 0 ? (
              <p className="text-success font-medium text-sm">
                ✓ {t(`متوفر (${product.stock} قطعة)`, `In Stock (${product.stock} units)`)}
              </p>
            ) : (
              <p className="text-red-500 font-medium text-sm">{t('نفذ المخزون', 'Out of Stock')}</p>
            )}
          </div>

          {/* Quantity + Add to cart */}
          {product.stock > 0 && (
            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-3 text-gray-600 hover:bg-gray-100 text-lg font-bold">−</button>
                <span className="px-4 py-3 font-bold min-w-[3rem] text-center">{qty}</span>
                <button onClick={() => setQty(Math.min(product.stock, qty + 1))} className="px-4 py-3 text-gray-600 hover:bg-gray-100 text-lg font-bold">+</button>
              </div>
              <Button variant="primary" size="lg" onClick={handleAddToCart} className="flex-1">
                <ShoppingCartIcon className="h-5 w-5" />
                {t('أضف إلى السلة', 'Add to Cart')}
              </Button>
            </div>
          )}

          {/* Description */}
          {description && (
            <div className="mb-6">
              <h3 className="font-bold text-gray-900 mb-2">{t('الوصف', 'Description')}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
            </div>
          )}

          {/* Specs table */}
          {product.specs?.length > 0 && (
            <div>
              <h3 className="font-bold text-gray-900 mb-3">{t('المواصفات الفنية', 'Technical Specifications')}</h3>
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-gray-100">
                    {product.specs.map((spec: { id: number; key_ar: string; key_en: string; value_ar: string; value_en: string }, i: number) => (
                      <tr key={spec.id} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                        <td className="px-4 py-3 font-medium text-gray-700 text-end w-1/2">
                          {lang === 'ar' ? spec.key_ar : spec.key_en}
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-start">
                          {lang === 'ar' ? spec.value_ar : spec.value_en}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
