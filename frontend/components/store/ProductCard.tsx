'use client'
import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCartIcon } from '@heroicons/react/24/outline'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useCart } from '@/lib/hooks/useCart'
import { formatPrice } from '@/lib/utils/formatPrice'
import Badge from '@/components/shared/Badge'
import toast from 'react-hot-toast'

interface Product {
  id: number
  name_ar: string
  name_en: string
  slug: string
  price: string
  sale_price: string | null
  effective_price: string
  main_image: string | null
  is_featured: boolean
  is_new_arrival: boolean
  stock: number
  category_name?: string
}

interface ProductCardProps {
  product: Product
}

export default function ProductCard({ product }: ProductCardProps) {
  const { lang, t } = useLanguage()
  const { addItem } = useCart()
  const isAr = lang === 'ar'

  const name = isAr ? product.name_ar : product.name_en
  const hasDiscount = product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price)
  const discountPct = hasDiscount
    ? Math.round((1 - parseFloat(product.sale_price!) / parseFloat(product.price)) * 100)
    : 0

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    addItem({
      id: product.id,
      name_ar: product.name_ar,
      name_en: product.name_en,
      slug: product.slug,
      price: product.price,
      sale_price: product.sale_price,
      main_image: product.main_image,
      effective_price: product.effective_price,
    })
    toast.success(t('تمت الإضافة إلى السلة', 'Added to cart'))
  }

  return (
    <Link href={`/products/${product.slug}`} className="group">
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 border border-gray-100 hover:border-primary-100">
        {/* Image */}
        <div className="relative aspect-square bg-gray-50 overflow-hidden">
          {product.main_image ? (
            <Image
              src={product.main_image}
              alt={name}
              fill
              className="object-contain p-4 group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-gray-300">
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-2 start-2 flex flex-col gap-1">
            {product.is_new_arrival && <Badge variant="accent" size="sm">{t('جديد', 'New')}</Badge>}
            {hasDiscount && (
              <Badge variant="danger" size="sm">-{discountPct}%</Badge>
            )}
            {product.stock === 0 && (
              <Badge variant="gray" size="sm">{t('نفذ المخزون', 'Out of Stock')}</Badge>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          {product.category_name && (
            <p className="text-xs text-gray-400 mb-1">{product.category_name}</p>
          )}
          <h3 className="text-sm font-bold text-gray-900 line-clamp-2 mb-3 leading-snug group-hover:text-primary transition-colors">
            {name}
          </h3>

          {/* Price */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-bold text-primary">
                {formatPrice(product.effective_price, lang)}
              </p>
              {hasDiscount && (
                <p className="text-xs text-gray-400 line-through">
                  {formatPrice(product.price, lang)}
                </p>
              )}
            </div>

            {product.stock > 0 && (
              <button
                onClick={handleAddToCart}
                className="p-2.5 bg-primary text-white rounded-lg hover:bg-primary-700 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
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
