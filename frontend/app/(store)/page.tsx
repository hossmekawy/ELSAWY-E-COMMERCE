'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import BannerSlider from '@/components/store/BannerSlider'
import ProductCard from '@/components/store/ProductCard'
import { useFeaturedProducts, useSpecialOffers, useCategories, useBrands } from '@/lib/hooks/useProducts'
import api from '@/lib/api'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { motion } from 'framer-motion'

function useProductionLines() {
  return useQuery({
    queryKey: ['production-lines'],
    queryFn: () => api.get('/production-lines/').then(r => r.data?.results || r.data || []),
    staleTime: 1000 * 60 * 10,
  })
}

interface SiteSettings {
  stat_years: number
  stat_clients: number
  stat_products: number
  stat_branches: number
}

function useSiteSettings() {
  return useQuery<SiteSettings>({
    queryKey: ['site-settings'],
    queryFn: () => api.get('/cms/settings/').then(r => r.data),
    staleTime: 1000 * 60 * 10,
  })
}

function useNewArrivals() {
  return useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: () => api.get('/products/new-arrivals/').then(r => r.data),
    staleTime: 1000 * 60 * 5,
  })
}

function useAboutPage() {
  return useQuery({
    queryKey: ['page', 'about'],
    queryFn: () => api.get('/cms/pages/about/').then(r => r.data),
    staleTime: 1000 * 60 * 30,
  })
}

function SectionTitle({ ar, en, subAr, subEn }: { ar: string; en: string; subAr?: string; subEn?: string }) {
  const { t } = useLanguage()
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-1 h-6 bg-primary rounded-full flex-shrink-0" />
        <h2 className="text-2xl sm:text-3xl font-bold text-on-surface leading-none">{t(ar, en)}</h2>
      </div>
      {(subAr || subEn) && (
        <p className="text-on-surface-variant text-sm sm:text-base ps-4">
          {t(subAr || '', subEn || '')}
        </p>
      )}
    </div>
  )
}

const WHY_US_ITEMS = [
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
    ar: 'جودة معتمدة', en: 'Certified Quality',
    subAr: 'جميع منتجاتنا بضمان الوكيل المعتمد', subEn: 'All products carry authorized dealer warranty',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    ar: 'صيانة متخصصة', en: 'Expert Maintenance',
    subAr: 'فريق فني معتمد لصيانة جميع الأجهزة', subEn: 'Certified technicians for all machines',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
    ar: 'قطع غيار أصلية', en: 'Genuine Spare Parts',
    subAr: 'مخزون ضخم من قطع الغيار الأصلية', subEn: 'Huge stock of original spare parts',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5h3.28l1.498 4.493-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257 4.493 1.498V19h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    ),
    ar: 'دعم فني ٢٤/٧', en: '24/7 Support',
    subAr: 'نحن هنا في أي وقت تحتاجنا', subEn: 'We are here whenever you need us',
  },
]

const fade = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
}
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
}

export default function HomePage() {
  const { data: featuredData, isLoading: loadingFeatured } = useFeaturedProducts()
  const { data: specialOffersData } = useSpecialOffers()
  const { data: categoriesData, isLoading: loadingCats } = useCategories()
  const { data: newArrivalsData } = useNewArrivals()
  const { data: brandsData, isLoading: loadingBrands } = useBrands()
  const { data: settings } = useSiteSettings()
  const { data: productionLines } = useProductionLines()
  const { data: aboutPage } = useAboutPage()
  const { t, lang } = useLanguage()

  const featured = featuredData?.results || featuredData || []
  const specialOffers = specialOffersData?.results || specialOffersData || []
  const categories = categoriesData?.results || categoriesData || []
  const newArrivals = newArrivalsData?.results || newArrivalsData || []
  const brands = brandsData?.results || brandsData || []

  const stats = [
    { value: `${settings?.stat_years || 30}+`, label: t('سنة خبرة', 'Years Exp.') },
    { value: `${(settings?.stat_clients || 1000).toLocaleString()}+`, label: t('عميل راضٍ', 'Clients') },
    { value: `${(settings?.stat_products || 5000).toLocaleString()}+`, label: t('قطعة غيار', 'Spare Parts') },
    { value: `${settings?.stat_branches || 4}`, label: t('فروع', 'Branches') },
  ]

  return (
    <div className="bg-surface min-h-screen">

      {/* ════ HERO ════ */}
      <BannerSlider />

      {/* ════ CATEGORIES ════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <SectionTitle ar="تسوق حسب الفئات" en="Shop by Category"
            subAr="تصفح معداتنا الصناعية" subEn="Browse our industrial equipment" />
          <Link href="/categories"
            className="flex-shrink-0 flex items-center gap-1.5 text-primary hover:text-primary/80 font-medium text-sm transition-colors">
            {t('الكل', 'All')}
            <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {loadingCats ? (
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-4 sm:gap-6">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-3">
                <div className="w-full aspect-square rounded-full bg-surface-container animate-pulse" />
                <div className="h-3 w-16 bg-surface-container animate-pulse rounded" />
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-4 sm:gap-6"
          >
            {categories.slice(0, 9).map((cat: { id: number; name_ar: string; name_en: string; slug: string; image: string | null }) => (
              <motion.div key={cat.id} variants={fade}>
                <Link href={`/categories/${cat.slug}`} className="flex flex-col items-center gap-3 group">
                  <div className="w-full aspect-square rounded-full bg-white overflow-hidden flex items-center justify-center border border-outline-variant group-hover:border-primary/40 group-hover:shadow-md group-hover:scale-105 transition-all duration-300 p-1 relative">
                    <div className="w-full h-full rounded-full overflow-hidden bg-surface flex items-center justify-center relative">
                      {cat.image ? (
                        <Image src={cat.image} alt={cat.name_ar} fill
                          className="object-cover transition-all duration-300" />
                      ) : (
                        <svg className="w-8 h-8 text-primary/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-medium text-on-surface-variant group-hover:text-primary transition-colors text-center leading-tight">
                    {t(cat.name_ar, cat.name_en)}
                  </span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* ════ BRANDS STRIP ════ */}
      {(loadingBrands || brands.length > 0) && (
        <section className="border-y border-outline-variant bg-white py-8 sm:py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <SectionTitle ar="علاماتنا التجارية" en="Our Brands"
                subAr="وكلاء معتمدون" subEn="Authorized dealers" />
              <Link href="/brands"
                className="flex-shrink-0 flex items-center gap-1.5 text-primary hover:text-primary/80 font-medium text-sm transition-colors">
                {t('الكل', 'All')}
                <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            {loadingBrands ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex flex-col items-center gap-3">
                    <div className="w-full aspect-square rounded-2xl bg-surface-container animate-pulse" />
                    <div className="h-3 w-14 bg-surface-container animate-pulse rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <motion.div
                initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
                variants={stagger}
                className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-8"
              >
                {brands.slice(0, 6).map((brand: { id: number; name: string; slug: string; logo: string | null }) => (
                  <motion.div key={brand.id} variants={fade}>
                    <Link href={`/brands/${brand.slug}`} className="flex flex-col items-center gap-3 group">
                      <div className="w-full aspect-square rounded-2xl bg-white overflow-hidden flex items-center justify-center border border-outline-variant group-hover:border-primary/40 group-hover:shadow-md group-hover:scale-105 transition-all duration-300 p-2 relative">
                        {brand.logo ? (
                          <Image src={brand.logo} alt={brand.name} fill className="object-contain p-2" />
                        ) : (
                          <span className="font-bold text-2xl text-primary">{brand.name.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                      <span className="text-sm font-medium text-on-surface-variant group-hover:text-primary transition-colors text-center leading-tight">
                        {brand.name}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </section>
      )}

      {/* ════ FEATURED PRODUCTS ════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex items-center justify-between mb-6 sm:mb-8 border-b border-outline-variant pb-4">
          <SectionTitle ar="المنتجات المميزة" en="Featured Products"
            subAr="أبرز الماكينات الصناعية" subEn="Top rated industrial machines" />
          <Link href="/products?featured=true"
            className="flex-shrink-0 hidden sm:flex items-center gap-1.5 text-primary hover:text-primary/80 font-medium text-sm transition-colors">
            {t('عرض الكل', 'View All')}
            <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
        {loadingFeatured ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-surface-container animate-pulse rounded-lg aspect-square" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {featured.slice(0, 8).map((p: Parameters<typeof ProductCard>[0]['product']) => (
              <motion.div variants={fade} key={p.id} className="h-full">
                <ProductCard product={p} />
              </motion.div>
            ))}
          </motion.div>
        ) : null}
        {featured.length > 0 && (
          <div className="sm:hidden mt-5 text-center">
            <Link href="/products?featured=true"
              className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded font-medium hover:bg-primary/90 transition-colors">
              {t('عرض كل المنتجات', 'View All Products')}
            </Link>
          </div>
        )}
      </section>

      {/* ════ WHY US ════ */}
      <motion.section
        initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
        variants={stagger}
        className="bg-surface-container py-14 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div variants={fade} className="text-center mb-10 sm:mb-14">
            <p className="text-sm font-medium text-primary uppercase tracking-widest mb-2">
              {t('لماذا نحن', 'Why Choose Us')}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-on-surface mb-3">
              {t('الخيار الأول للشركات', 'The Premier Choice')}
            </h2>
            <div className="w-10 h-1 bg-primary mx-auto rounded-full" />
          </motion.div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {WHY_US_ITEMS.map((item) => (
              <motion.div
                variants={fade} key={item.ar}
                className="bg-white border border-outline-variant rounded-lg p-5 sm:p-7 hover:border-primary/40 hover:shadow-card transition-all group"
              >
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4 group-hover:bg-primary group-hover:text-white transition-colors">
                  {item.icon}
                </div>
                <h3 className="font-semibold text-base sm:text-lg text-on-surface mb-1.5 leading-tight">{t(item.ar, item.en)}</h3>
                <p className="text-on-surface-variant text-xs sm:text-sm leading-relaxed">{t(item.subAr, item.subEn)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* ════ STATS BAR ════ */}
      <div className="bg-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-x-reverse divide-white/15">
            {stats.map((s) => (
              <div key={s.label} className="text-center py-8 sm:py-10 px-3">
                <div className="text-4xl sm:text-5xl font-bold text-white mb-1">{s.value}</div>
                <div className="text-sm text-white/70 font-medium">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ════ NEW ARRIVALS ════ */}
      {newArrivals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex items-center justify-between mb-6 sm:mb-8 border-b border-outline-variant pb-4">
            <SectionTitle ar="وصل حديثاً" en="New Arrivals"
              subAr="أحدث الماكينات في مخزوننا" subEn="Latest additions to our inventory" />
            <Link href="/products?new_arrival=true"
              className="flex-shrink-0 hidden sm:flex items-center gap-1.5 text-primary hover:text-primary/80 font-medium text-sm transition-colors">
              {t('عرض الكل', 'View All')}
              <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {newArrivals.slice(0, 4).map((p: Parameters<typeof ProductCard>[0]['product']) => (
              <motion.div variants={fade} key={p.id}>
                <ProductCard product={p} />
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      {/* ════ SPECIAL OFFERS ════ */}
      {specialOffers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex items-center justify-between mb-6 sm:mb-8 border-b border-outline-variant pb-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span className="text-xl">🏷️</span>
                <h2 className="text-xl sm:text-2xl font-bold text-on-surface leading-none">
                  {t('العروض الخاصة', 'Special Offers')}
                </h2>
              </div>
              <p className="text-on-surface-variant text-xs sm:text-sm ms-9">
                {t('أفضل الأسعار لفترة محدودة', 'Best prices for a limited time')}
              </p>
            </div>
            <Link href="/special-offers"
              className="flex-shrink-0 hidden sm:flex items-center gap-1.5 text-primary hover:text-primary/80 font-medium text-sm transition-colors">
              {t('عرض الكل', 'View All')}
              <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {specialOffers.slice(0, 8).map((p: Parameters<typeof ProductCard>[0]['product']) => (
              <motion.div variants={fade} key={p.id}>
                <ProductCard product={p} showOfferBadge />
              </motion.div>
            ))}
          </motion.div>
          <div className="sm:hidden mt-5 text-center">
            <Link href="/special-offers"
              className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded font-medium hover:bg-primary/90 transition-colors">
              {t('عرض كل العروض', 'View All Offers')}
            </Link>
          </div>
        </section>
      )}

      {/* ════ PRODUCTION LINES ════ */}
      {productionLines && productionLines.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex items-center justify-between mb-6 sm:mb-8 border-b border-outline-variant pb-4">
            <SectionTitle
              ar="دليل خطوط الإنتاج"
              en="Production Line Guide"
              subAr="اختر نوع المنتج وشاهد الماكينات التي تحتاجها"
              subEn="Choose your garment type and see all machines you need"
            />
            <Link href="/production-lines"
              className="flex-shrink-0 hidden sm:flex items-center gap-1.5 text-primary hover:text-primary/80 font-medium text-sm transition-colors">
              {t('عرض الكل', 'View All')}
              <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {(productionLines as Array<{ id: number; name_ar: string; name_en: string; slug: string; cover_image: string; description_ar: string; description_en: string; machine_count: number }>).slice(0, 8).map((line) => (
              <motion.div key={line.id} variants={fade}>
                <Link href={`/production-lines/${line.slug}`}
                  className="group relative bg-white border border-outline-variant rounded-lg overflow-hidden hover:border-primary/40 hover:shadow-card transition-all block h-full">
                  <div className="aspect-[4/3] bg-surface-container overflow-hidden relative">
                    {line.cover_image ? (
                      <Image src={line.cover_image} alt={line.name_ar} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-12 h-12 text-primary/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                      </div>
                    )}
                    {line.machine_count > 0 && (
                      <div className="absolute top-2 end-2 bg-primary text-white text-xs font-bold px-2 py-0.5 rounded">
                        {line.machine_count} {t('ماكينة', 'machines')}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-on-surface text-base leading-tight mb-1 group-hover:text-primary transition-colors">
                      {t(line.name_ar, line.name_en)}
                    </h3>
                    {(line.description_ar || line.description_en) && (
                      <p className="text-on-surface-variant text-xs leading-relaxed line-clamp-2">
                        {t(line.description_ar, line.description_en)}
                      </p>
                    )}
                    <div className="mt-3 inline-flex items-center gap-1.5 text-primary font-medium text-xs group-hover:gap-2.5 transition-all">
                      {t('عرض الخط', 'View Line')}
                      <svg className={`w-3.5 h-3.5 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
          <div className="sm:hidden mt-5 text-center">
            <Link href="/production-lines"
              className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded font-medium hover:bg-primary/90 transition-colors">
              {t('عرض كل خطوط الإنتاج', 'View All Production Lines')}
            </Link>
          </div>
        </section>
      )}

      {/* ════ SERVICES STRIP ════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
          variants={stagger}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {[
            { href: '/production-lines', number: '01', ar: 'دليل خطوط الإنتاج', en: 'Production Guide', subAr: 'اختر خط الإنتاج المناسب لمصنعك', subEn: 'Find the right machines for your line' },
            { href: '/services',         number: '02', ar: 'الصيانة والدعم',     en: 'Maintenance',       subAr: 'فريق فني معتمد',                subEn: 'Certified technical team' },
            { href: '/quote',            number: '03', ar: 'عروض الجملة',        en: 'Wholesale',         subAr: 'أسعار خاصة للمصانع',            subEn: 'Special prices for factories' },
          ].map((card) => (
            <motion.div variants={fade} key={card.href}>
              <Link href={card.href}
                className="group relative bg-white border border-outline-variant rounded-lg p-6 sm:p-8 block hover:border-primary/40 hover:shadow-card transition-all overflow-hidden">
                <div className="absolute top-4 start-5 text-7xl font-bold text-surface-container group-hover:text-primary/5 transition-colors leading-none select-none">{card.number}</div>
                <div className="absolute end-0 top-0 w-0.5 h-full bg-primary scale-y-0 group-hover:scale-y-100 transition-transform origin-top duration-300 rounded-full" />
                <div className="relative z-10 pt-8">
                  <h3 className="text-xl sm:text-2xl font-bold text-on-surface mb-1.5">{t(card.ar, card.en)}</h3>
                  <p className="text-on-surface-variant mb-6 sm:mb-8 text-sm">{t(card.subAr, card.subEn)}</p>
                  <div className="inline-flex items-center gap-2 text-primary font-medium text-sm group-hover:gap-3 transition-all">
                    {t('اكتشف المزيد', 'Discover More')}
                    <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ════ CTA ════ */}
      <section className="bg-primary py-14 sm:py-20 text-center text-white mx-4 sm:mx-6 lg:mx-8 mb-12 sm:mb-16 rounded-lg overflow-hidden">
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }}
          variants={fade}
          className="max-w-2xl mx-auto px-4"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 leading-tight">
            {t('تحتاج عرض سعر للجملة؟', 'Need a Bulk Price Quote?')}
          </h2>
          <div className="w-10 h-1 bg-white/40 mx-auto mb-4 rounded-full" />
          <p className="text-white/80 mb-8 text-base sm:text-lg">
            {t('أسعار خاصة للشركات والمصانع — فريقنا جاهز لك', 'Special prices for companies & factories — our team is ready')}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/quote"
              className="bg-white text-primary font-semibold px-8 py-3 rounded hover:bg-primary-container hover:text-white transition-colors">
              {t('اطلب عرض سعر الآن', 'Request a Quote Now')}
            </Link>
            <Link href="/contact"
              className="border-2 border-white text-white font-semibold px-8 py-3 rounded hover:bg-white hover:text-primary transition-colors">
              {t('تواصل معنا', 'Contact Us')}
            </Link>
          </div>
        </motion.div>
      </section>

      {/* ════ ABOUT US ════ */}
      <motion.section
        initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
        variants={stagger}
        className="bg-white border-t border-outline-variant py-14 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16 items-center">

            {/* Text side */}
            <motion.div variants={fade} className="order-2 lg:order-1">
              <p className="text-sm font-medium text-primary uppercase tracking-widest mb-3">
                {t('تعرف علينا', 'Get To Know Us')}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-on-surface mb-4 leading-tight">
                {aboutPage?.title_ar
                  ? t(aboutPage.title_ar, aboutPage.title_en || aboutPage.title_ar)
                  : t('مجموعة محمد الصاوي', 'Mohamed Elsawy Group')}
              </h2>
              <div className="w-10 h-1 bg-primary rounded-full mb-5" />
              {aboutPage?.content_ar ? (
                <p className="text-on-surface-variant text-sm sm:text-base leading-relaxed mb-6 line-clamp-4">
                  {(lang === 'ar' ? aboutPage.content_ar : (aboutPage.content_en || aboutPage.content_ar))
                    .replace(/<[^>]+>/g, ' ')
                    .slice(0, 300)}...
                </p>
              ) : (
                <p className="text-on-surface-variant text-sm sm:text-base leading-relaxed mb-6">
                  {t(
                    'نحن وكلاء معتمدون لكبرى العلامات التجارية في مجال ماكينات الخياطة والتطريز الصناعية. نقدم منتجات عالية الجودة مع خدمة صيانة متخصصة وقطع غيار أصلية، لنكون الشريك الأول لمصانع الملابس في مصر والوطن العربي.',
                    "We are authorized dealers for the world's leading industrial sewing and embroidery machine brands, providing high-quality products with specialized maintenance and original spare parts."
                  )}
                </p>
              )}

              {/* Mini stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                {[
                  { value: `${settings?.stat_years || 30}+`, label: t('سنة خبرة', 'Years Exp.') },
                  { value: `${(settings?.stat_clients || 5000).toLocaleString()}+`, label: t('عميل راضٍ', 'Satisfied Clients') },
                  { value: `${(settings?.stat_products || 5000).toLocaleString()}+`, label: t('قطعة غيار', 'Spare Parts') },
                  { value: `${settings?.stat_branches || 4}`, label: t('فروع', 'Branches') },
                ].map((s) => (
                  <div key={s.label} className="bg-surface-container rounded-xl p-3 sm:p-4 text-center border border-outline-variant">
                    <p className="text-xl sm:text-2xl font-bold text-primary leading-tight">{s.value}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5 leading-tight">{s.label}</p>
                  </div>
                ))}
              </div>

              <Link href="/about"
                className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-7 py-3 rounded hover:bg-primary/90 transition-colors">
                {t('اعرف المزيد عنا', 'Learn More About Us')}
                <svg className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </motion.div>

            {/* Visual side */}
            <motion.div variants={fade} className="order-1 lg:order-2">
              <div className="relative">
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {[
                    {
                      icon: '🏭',
                      title: t('مصنعون محترفون', 'Professional Manufacturers'),
                      sub: t('نخدم أكبر مصانع الملابس', "Serving Egypt's largest factories"),
                    },
                    {
                      icon: '🔧',
                      title: t('صيانة معتمدة', 'Certified Maintenance'),
                      sub: t('فنيون مدربون على أعلى مستوى', 'Top-trained technicians'),
                    },
                    {
                      icon: '📦',
                      title: t('مخزن ضخم', 'Large Warehouse'),
                      sub: t('قطع غيار جاهزة فوراً', 'Spare parts ready immediately'),
                    },
                    {
                      icon: '🤝',
                      title: t('شراكات دولية', 'Global Partnerships'),
                      sub: t('وكلاء JACK وكبرى العلامات', 'JACK & top brand agents'),
                    },
                  ].map((card) => (
                    <div key={card.title}
                      className="bg-surface-container border border-outline-variant rounded-xl p-4 sm:p-5 hover:border-primary/30 hover:shadow-card transition-all">
                      <div className="text-3xl mb-3">{card.icon}</div>
                      <h4 className="font-bold text-on-surface text-sm sm:text-base mb-1 leading-tight">{card.title}</h4>
                      <p className="text-on-surface-variant text-xs leading-relaxed">{card.sub}</p>
                    </div>
                  ))}
                </div>
                <div className="absolute -top-4 -start-4 w-16 h-16 bg-primary/10 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute -bottom-4 -end-4 w-24 h-24 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
              </div>
            </motion.div>

          </div>
        </div>
      </motion.section>

    </div>
  )
}
