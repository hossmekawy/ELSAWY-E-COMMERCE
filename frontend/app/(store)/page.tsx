'use client'
import Link from 'next/link'
import BannerSlider from '@/components/store/BannerSlider'
import ProductCard from '@/components/store/ProductCard'
import CategoryCard from '@/components/store/CategoryCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import { useFeaturedProducts, useCategories } from '@/lib/hooks/useProducts'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { useLanguage } from '@/lib/i18n/LanguageContext'

function useNewArrivals() {
  return useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: async () => {
      const res = await api.get('/products/new-arrivals/')
      return res.data
    },
  })
}

export default function HomePage() {
  const { data: featuredData, isLoading: loadingFeatured } = useFeaturedProducts()
  const { data: categoriesData, isLoading: loadingCats } = useCategories()
  const { data: newArrivalsData, isLoading: loadingNew } = useNewArrivals()
  const { t } = useLanguage()

  const featured = featuredData?.results || featuredData || []
  const categories = categoriesData?.results || categoriesData || []
  const newArrivals = newArrivalsData?.results || newArrivalsData || []

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-12">
      {/* Hero Banner */}
      <section>
        <BannerSlider />
      </section>

      {/* Categories */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{t('تصفح الفئات', 'Browse Categories')}</h2>
            <p className="text-gray-500 text-sm mt-1">{t('اختر من بين فئاتنا المتنوعة', 'Choose from our diverse categories')}</p>
          </div>
          <Link href="/categories" className="text-primary text-sm font-semibold hover:underline">
            {t('عرض الكل', 'View All')} ←
          </Link>
        </div>
        {loadingCats ? (
          <div className="flex justify-center py-8"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.slice(0, 4).map((cat: { id: number; name_ar: string; name_en: string; slug: string; image: string | null }) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{t('المنتجات المميزة', 'Featured Products')}</h2>
            <p className="text-gray-500 text-sm mt-1">{t('أبرز منتجاتنا الصناعية', 'Our top industrial machines')}</p>
          </div>
          <Link href="/products?featured=true" className="text-primary text-sm font-semibold hover:underline">
            {t('عرض الكل', 'View All')} ←
          </Link>
        </div>
        {loadingFeatured ? (
          <div className="flex justify-center py-8"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {featured.slice(0, 8).map((product: { id: number; name_ar: string; name_en: string; slug: string; price: string; sale_price: string | null; effective_price: string; main_image: string | null; is_featured: boolean; is_new_arrival: boolean; stock: number; category_name?: string }) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Why Us Banner */}
      <section className="bg-gradient-to-r from-primary to-primary-700 rounded-2xl p-8 text-white text-center">
        <h2 className="text-2xl font-bold mb-3">{t('لماذا مجموعة الصاوي؟', 'Why Elsawy Group?')}</h2>
        <p className="text-white/90 mb-6 max-w-2xl mx-auto">
          {t('أكثر من 30 عامًا من الخبرة في مجال الماكينات الصناعية', 'More than 30 years of experience in industrial machines')}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-6">
          {[
            { icon: '🏭', text: t('+30 سنة خبرة', '30+ Years') },
            { icon: '🔧', text: t('صيانة متخصصة', 'Expert Service') },
            { icon: '📦', text: t('قطع غيار أصلية', 'Genuine Parts') },
            { icon: '🚚', text: t('توصيل سريع', 'Fast Delivery') },
          ].map((item) => (
            <div key={item.text} className="text-center">
              <div className="text-3xl mb-2">{item.icon}</div>
              <p className="text-sm font-medium">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{t('وصل حديثاً', 'New Arrivals')}</h2>
              <p className="text-gray-500 text-sm mt-1">{t('أحدث الماكينات في مخزوننا', 'Latest additions to our inventory')}</p>
            </div>
            <Link href="/products?new_arrival=true" className="text-primary text-sm font-semibold hover:underline">
              {t('عرض الكل', 'View All')} ←
            </Link>
          </div>
          {loadingNew ? (
            <div className="flex justify-center py-8"><LoadingSpinner size="lg" /></div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {newArrivals.slice(0, 4).map((product: { id: number; name_ar: string; name_en: string; slug: string; price: string; sale_price: string | null; effective_price: string; main_image: string | null; is_featured: boolean; is_new_arrival: boolean; stock: number; category_name?: string }) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Quote CTA */}
      <section className="bg-accent-50 border border-accent-100 rounded-2xl p-8 text-center">
        <h2 className="text-xl font-bold text-accent-900 mb-2">
          {t('تحتاج عرض سعر لكمية كبيرة؟', 'Need a bulk price quote?')}
        </h2>
        <p className="text-accent-700 mb-6 text-sm">
          {t('نقدم أسعار خاصة لعملاء الجملة والشركات', 'We offer special prices for wholesale and business customers')}
        </p>
        <Link
          href="/quote"
          className="inline-flex items-center gap-2 bg-accent text-white font-bold px-8 py-3 rounded-xl hover:bg-accent-700 transition-colors"
        >
          {t('اطلب عرض سعر الآن', 'Request a Quote Now')}
        </Link>
      </section>
    </div>
  )
}
