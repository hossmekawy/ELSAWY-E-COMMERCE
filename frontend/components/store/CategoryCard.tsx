'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'

interface Category {
  id: number
  name_ar: string
  name_en: string
  slug: string
  image: string | null
  product_count?: number
}

const CATEGORY_ICONS: Record<string, string> = {
  'sewing': '🧵',
  'embroidery': '🪡',
  'cutting': '✂️',
  'spare': '⚙️',
  'industrial': '🏭',
}

function getCategoryIcon(slug: string) {
  const key = Object.keys(CATEGORY_ICONS).find(k => slug.includes(k))
  return key ? CATEGORY_ICONS[key] : '📦'
}

export default function CategoryCard({ category }: { category: Category }) {
  const { lang } = useLanguage()
  const name = lang === 'ar' ? category.name_ar : (category.name_en || category.name_ar)

  return (
    <Link href={`/categories/${category.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
        {/* Image area */}
        <div className="relative h-40 bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
          {category.image ? (
            <Image
              src={category.image}
              alt={name}
              fill
              className="object-cover group-hover:scale-110 transition-transform duration-500"
              unoptimized
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-red-50 to-red-100">
              <span className="text-5xl">{getCategoryIcon(category.slug)}</span>
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          {/* Name on image */}
          <div className="absolute bottom-0 inset-x-0 p-4">
            <h3 className="font-bold text-white text-sm leading-tight drop-shadow">{name}</h3>
            {category.product_count !== undefined && (
              <p className="text-white/70 text-xs mt-0.5">{category.product_count} {lang === 'ar' ? 'منتج' : 'products'}</p>
            )}
          </div>
        </div>

        {/* Bottom action */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">{lang === 'ar' ? 'عرض المنتجات' : 'View products'}</span>
          <span className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors">
            <svg className="w-3.5 h-3.5 text-primary group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  )
}
