import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'

interface Category {
  id: number
  name_ar: string
  name_en: string
  slug: string
  image: string | null
}

export default function CategoryCard({ category }: { category: Category }) {
  const { lang } = useLanguage()
  const name = lang === 'ar' ? category.name_ar : category.name_en

  return (
    <Link href={`/categories/${category.slug}`}>
      <div className="group bg-white rounded-xl overflow-hidden border border-gray-100 hover:border-primary hover:shadow-md transition-all duration-200 text-center p-6">
        <div className="relative w-20 h-20 mx-auto mb-4 bg-primary-50 rounded-full overflow-hidden">
          {category.image ? (
            <Image src={category.image} alt={name} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-10 h-10 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
          )}
        </div>
        <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors">{name}</h3>
      </div>
    </Link>
  )
}
