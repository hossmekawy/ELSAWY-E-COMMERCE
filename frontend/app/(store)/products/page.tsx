'use client'
import { useState, useEffect, Suspense, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import ProductCard from '@/components/store/ProductCard'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import {
  useCategories, useBestSellers, useFeaturedProducts,
  useNewArrivals, useCategoryProducts, useBrands,
} from '@/lib/hooks/useProducts'
import {
  AdjustmentsHorizontalIcon, XMarkIcon, MagnifyingGlassIcon,
  ChevronRightIcon, FireIcon, SparklesIcon, ClockIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline'

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = { id: number; slug: string; name_ar: string; name_en: string; image?: string }
type Brand    = { id: number; slug: string; name: string }
type Product  = Parameters<typeof ProductCard>[0]['product']

type Filters = {
  category: string
  brand: string
  min_price: string
  max_price: string
  is_featured: boolean
  is_new_arrival: boolean
  ordering: string
}

const EMPTY_FILTERS: Filters = {
  category: '', brand: '', min_price: '', max_price: '',
  is_featured: false, is_new_arrival: false, ordering: 'newest',
}

// ─── useDebounce ──────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

// ─── Skeleton card ────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-white border border-outline-variant rounded-lg overflow-hidden flex-shrink-0">
      <div className="aspect-[4/3] bg-surface-container animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-3 bg-surface-container animate-pulse rounded w-3/4" />
        <div className="h-5 bg-surface-container animate-pulse rounded w-1/2" />
      </div>
    </div>
  )
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHeader({
  icon, titleAr, titleEn, onViewAll, t,
}: {
  icon: React.ReactNode
  titleAr: string
  titleEn: string
  onViewAll?: () => void
  t: (ar: string, en: string) => string
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
          {icon}
        </div>
        <h2 className="text-lg font-bold text-on-surface">{t(titleAr, titleEn)}</h2>
      </div>
      {onViewAll && (
        <button
          onClick={onViewAll}
          className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
        >
          {t('عرض الكل', 'View All')}
          <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

// ─── Horizontal product row ───────────────────────────────────────────────────
function ProductRow({
  products, isLoading, skeletonCount = 4,
}: {
  products: Product[]
  isLoading: boolean
  skeletonCount?: number
}) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible">
      {isLoading
        ? [...Array(skeletonCount)].map((_, i) => (
            <div key={i} className="w-44 sm:w-auto flex-shrink-0 snap-start">
              <SkeletonCard />
            </div>
          ))
        : products.slice(0, 8).map(p => (
            <div key={p.id} className="w-44 sm:w-auto flex-shrink-0 snap-start">
              <ProductCard product={p} />
            </div>
          ))}
    </div>
  )
}

// ─── Category row ─────────────────────────────────────────────────────────────
function CategorySection({
  category, lang, onFilter,
}: {
  category: Category
  lang: string
  onFilter: (cat: string) => void
}) {
  const { data = [], isLoading } = useCategoryProducts(category.slug)
  if (!isLoading && data.length === 0) return null
  const name = lang === 'ar' ? category.name_ar : (category.name_en || category.name_ar)
  return (
    <div className="mt-10">
      <SectionHeader
        icon={<Squares2X2Icon className="w-4 h-4" />}
        titleAr={name}
        titleEn={name}
        onViewAll={() => onFilter(category.slug)}
        t={(ar) => ar}
      />
      <ProductRow products={data} isLoading={isLoading} />
    </div>
  )
}

// ─── Browse mode ──────────────────────────────────────────────────────────────
function BrowseMode({
  onFilter, t, lang,
}: {
  onFilter: (patch: Partial<Filters>) => void
  t: (ar: string, en: string) => string
  lang: string
}) {
  const { data: bestSellers = [], isLoading: bsLoading } = useBestSellers(6)
  const { data: featuredRaw, isLoading: ftLoading }      = useFeaturedProducts()
  const { data: newArrivalsRaw = [], isLoading: naLoading } = useNewArrivals()
  const { data: categoriesRaw } = useCategories()

  const featured: Product[] = Array.isArray(featuredRaw) ? featuredRaw : (featuredRaw?.results ?? [])
  const newArrivals: Product[] = Array.isArray(newArrivalsRaw) ? newArrivalsRaw : (newArrivalsRaw?.results ?? [])
  const categories: Category[] = Array.isArray(categoriesRaw) ? categoriesRaw : (categoriesRaw?.results ?? [])

  return (
    <div className="space-y-10">

      {/* Best Sellers */}
      <section>
        <SectionHeader
          icon={<FireIcon className="w-4 h-4" />}
          titleAr="الأكثر مبيعاً"
          titleEn="Best Sellers"
          t={t}
        />
        <ProductRow products={bestSellers} isLoading={bsLoading} skeletonCount={6} />
      </section>

      {/* Featured */}
      {(ftLoading || featured.length > 0) && (
        <section>
          <SectionHeader
            icon={<SparklesIcon className="w-4 h-4" />}
            titleAr="المنتجات المميزة"
            titleEn="Featured Products"
            onViewAll={() => onFilter({ is_featured: true })}
            t={t}
          />
          <ProductRow products={featured} isLoading={ftLoading} />
        </section>
      )}

      {/* New Arrivals */}
      {(naLoading || newArrivals.length > 0) && (
        <section>
          <SectionHeader
            icon={<ClockIcon className="w-4 h-4" />}
            titleAr="وصل حديثاً"
            titleEn="New Arrivals"
            onViewAll={() => onFilter({ is_new_arrival: true })}
            t={t}
          />
          <ProductRow products={newArrivals} isLoading={naLoading} />
        </section>
      )}

      {/* By Category */}
      {categories.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
              <Squares2X2Icon className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">{t('تصفح حسب الفئة', 'Browse by Category')}</h2>
          </div>

          {/* Category quick-filter pills */}
          <div className="flex flex-wrap gap-2 mb-6">
            {categories.map(cat => {
              const name = lang === 'ar' ? cat.name_ar : (cat.name_en || cat.name_ar)
              return (
                <button
                  key={cat.id}
                  onClick={() => onFilter({ category: cat.slug })}
                  className="px-4 py-1.5 rounded-full border border-outline-variant text-sm text-on-surface-variant hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors"
                >
                  {name}
                </button>
              )
            })}
          </div>

          {/* Each category row */}
          {categories.map(cat => (
            <CategorySection
              key={cat.id}
              category={cat}
              lang={lang}
              onFilter={slug => onFilter({ category: slug })}
            />
          ))}
        </section>
      )}
    </div>
  )
}

// ─── Filter panel ─────────────────────────────────────────────────────────────
const inputCls = 'w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors'
const labelCls = 'block text-xs font-semibold text-on-surface-variant mb-1.5'

function FilterCheckbox({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group" onClick={onToggle}>
      <div className={`w-5 h-5 border rounded flex items-center justify-center flex-shrink-0 transition-colors ${checked ? 'bg-primary border-primary' : 'border-outline-variant group-hover:border-primary'}`}>
        {checked && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
      </div>
      <span className="text-sm text-on-surface-variant group-hover:text-primary transition-colors">{label}</span>
    </label>
  )
}

function FilterPanel({
  filters, setFilters, setPage, categories, brands, lang, t, onClose,
}: {
  filters: Filters
  setFilters: React.Dispatch<React.SetStateAction<Filters>>
  setPage: (n: number) => void
  categories: Category[]
  brands: Brand[]
  lang: string
  t: (ar: string, en: string) => string
  onClose: () => void
}) {
  const patch = (p: Partial<Filters>) => { setFilters(f => ({ ...f, ...p })); setPage(1) }

  return (
    <div className="bg-white border border-outline-variant rounded-xl p-4 sm:p-5 mb-6 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Category */}
        <div>
          <label className={labelCls}>{t('الفئة', 'Category')}</label>
          <select value={filters.category} onChange={e => patch({ category: e.target.value })} className={inputCls}>
            <option value="">{t('جميع الفئات', 'All Categories')}</option>
            {categories.map(c => (
              <option key={c.id} value={c.slug}>
                {lang === 'ar' ? c.name_ar : (c.name_en || c.name_ar)}
              </option>
            ))}
          </select>
        </div>

        {/* Brand */}
        <div>
          <label className={labelCls}>{t('الماركة', 'Brand')}</label>
          <select value={filters.brand} onChange={e => patch({ brand: e.target.value })} className={inputCls}>
            <option value="">{t('جميع الماركات', 'All Brands')}</option>
            {brands.map(b => (
              <option key={b.id} value={b.slug}>{b.name}</option>
            ))}
          </select>
        </div>

        {/* Price range */}
        <div>
          <label className={labelCls}>{t('نطاق السعر (EGP)', 'Price Range (EGP)')}</label>
          <div className="flex gap-2">
            <input
              type="number" placeholder={t('من', 'Min')} value={filters.min_price}
              onChange={e => patch({ min_price: e.target.value })}
              className={inputCls + ' flex-1 min-w-0'}
            />
            <input
              type="number" placeholder={t('إلى', 'Max')} value={filters.max_price}
              onChange={e => patch({ max_price: e.target.value })}
              className={inputCls + ' flex-1 min-w-0'}
            />
          </div>
        </div>

        {/* Sort + toggles */}
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelCls}>{t('الترتيب', 'Sort By')}</label>
            <select value={filters.ordering} onChange={e => patch({ ordering: e.target.value })} className={inputCls}>
              <option value="newest">{t('الأحدث', 'Newest')}</option>
              <option value="price_asc">{t('السعر: الأقل أولاً', 'Price: Low to High')}</option>
              <option value="price_desc">{t('السعر: الأعلى أولاً', 'Price: High to Low')}</option>
              <option value="name">{t('الاسم أ–ي', 'Name A–Z')}</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <FilterCheckbox
              checked={filters.is_featured}
              onToggle={() => patch({ is_featured: !filters.is_featured })}
              label={t('المميزة فقط', 'Featured Only')}
            />
            <FilterCheckbox
              checked={filters.is_new_arrival}
              onToggle={() => patch({ is_new_arrival: !filters.is_new_arrival })}
              label={t('وصل حديثاً', 'New Arrivals')}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-outline-variant">
        <button
          onClick={() => { setFilters(EMPTY_FILTERS); setPage(1) }}
          className="flex items-center gap-1.5 text-xs text-secondary hover:text-secondary/80 transition-colors"
        >
          <XMarkIcon className="w-3.5 h-3.5" />
          {t('مسح جميع الفلاتر', 'Clear All Filters')}
        </button>
        <button
          onClick={onClose}
          className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
        >
          {t('إغلاق', 'Close')}
        </button>
      </div>
    </div>
  )
}

// ─── Main content ─────────────────────────────────────────────────────────────
function ProductsContent() {
  const { t, lang } = useLanguage()
  const searchParams = useSearchParams()

  const [searchInput, setSearchInput]   = useState(searchParams.get('q') || '')
  const [filtersOpen, setFiltersOpen]   = useState(false)
  const [page, setPage]                 = useState(1)
  const [filters, setFilters]           = useState<Filters>({
    ...EMPTY_FILTERS,
    category:      searchParams.get('category') || '',
    is_featured:   searchParams.get('featured') === 'true',
    is_new_arrival: searchParams.get('new_arrival') === 'true',
  })

  const debouncedSearch = useDebounce(searchInput.trim(), 350)

  // "exploring" = no search, no meaningful filter active
  const isExploring = !debouncedSearch && !filters.category && !filters.brand &&
    !filters.min_price && !filters.max_price && !filters.is_featured && !filters.is_new_arrival

  const { data: categoriesRaw } = useCategories()
  const { data: brandsRaw }     = useBrands()
  const categories: Category[] = Array.isArray(categoriesRaw) ? categoriesRaw : (categoriesRaw?.results ?? [])
  const brands: Brand[]        = Array.isArray(brandsRaw)     ? brandsRaw     : (brandsRaw?.results ?? [])

  // build query params for the main product list (filter mode)
  const queryParams: Record<string, string | number | boolean> = { page, ordering: filters.ordering }
  if (debouncedSearch)        queryParams.search = debouncedSearch
  if (filters.category)       queryParams.category_slug = filters.category
  if (filters.brand)          queryParams.brand_slug = filters.brand
  if (filters.min_price)      queryParams.min_price = filters.min_price
  if (filters.max_price)      queryParams.max_price = filters.max_price
  if (filters.is_featured)    queryParams.is_featured = true
  if (filters.is_new_arrival) queryParams.is_new_arrival = true

  const { data, isLoading: productsLoading } = useQuery({
    queryKey: ['products', queryParams],
    queryFn: () => api.get('/products/', { params: queryParams }).then(r => r.data),
    enabled: !isExploring,
  })

  const products   = data?.results || data || []
  const totalPages = data?.count ? Math.ceil(data.count / 20) : 1

  const hasFilterChips = !!(filters.category || filters.brand || filters.min_price ||
    filters.max_price || filters.is_featured || filters.is_new_arrival)

  const applyFilter = useCallback((patch: Partial<Filters>) => {
    setFilters(f => ({ ...f, ...patch }))
    setPage(1)
    setFiltersOpen(false)
  }, [])

  return (
    <div className="bg-surface min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">

        {/* ── Header ── */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-1 h-7 bg-primary rounded-full flex-shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface leading-none">
              {t('المنتجات', 'Products')}
            </h1>
          </div>

          {/* Search + filter toggle row */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={e => { setSearchInput(e.target.value); setPage(1) }}
                placeholder={t('ابحث عن منتج، ماركة، كود...', 'Search products, brand, SKU…')}
                className="w-full bg-white border border-outline-variant rounded-lg ps-9 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
              />
              {searchInput && (
                <button
                  onClick={() => { setSearchInput(''); setPage(1) }}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={() => setFiltersOpen(o => !o)}
              className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg font-medium text-sm transition-colors flex-shrink-0 ${
                hasFilterChips || filtersOpen
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
              }`}
            >
              <AdjustmentsHorizontalIcon className="h-4 w-4" />
              <span className="hidden sm:inline">{t('فلتر', 'Filter')}</span>
              {hasFilterChips && (
                <span className="w-5 h-5 bg-primary text-white font-bold text-xs flex items-center justify-center rounded-full">
                  {[filters.category, filters.brand, filters.min_price, filters.max_price, filters.is_featured, filters.is_new_arrival].filter(Boolean).length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Category quick pills (always visible) ── */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
            <button
              onClick={() => applyFilter({ category: '' })}
              className={`px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                !filters.category
                  ? 'bg-primary text-white border-primary'
                  : 'border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
              }`}
            >
              {t('الكل', 'All')}
            </button>
            {categories.map(cat => {
              const name = lang === 'ar' ? cat.name_ar : (cat.name_en || cat.name_ar)
              return (
                <button
                  key={cat.id}
                  onClick={() => applyFilter({ category: cat.slug })}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                    filters.category === cat.slug
                      ? 'bg-primary text-white border-primary'
                      : 'border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
                  }`}
                >
                  {name}
                </button>
              )
            })}
          </div>
        )}

        {/* ── Filter panel ── */}
        {filtersOpen && (
          <FilterPanel
            filters={filters}
            setFilters={setFilters}
            setPage={setPage}
            categories={categories}
            brands={brands}
            lang={lang}
            t={t}
            onClose={() => setFiltersOpen(false)}
          />
        )}

        {/* ── Active filter chips ── */}
        {hasFilterChips && (
          <div className="flex flex-wrap gap-2 mb-5">
            {filters.category && (() => {
              const c = categories.find(x => x.slug === filters.category)
              const name = c ? (lang === 'ar' ? c.name_ar : (c.name_en || c.name_ar)) : filters.category
              return (
                <span key="cat" className="flex items-center gap-1.5 text-xs bg-primary/10 border border-primary/30 text-primary px-3 py-1.5 rounded-full">
                  {name}
                  <button onClick={() => applyFilter({ category: '' })}><XMarkIcon className="w-3 h-3" /></button>
                </span>
              )
            })()}
            {filters.brand && (() => {
              const b = brands.find(x => x.slug === filters.brand)
              return (
                <span key="brand" className="flex items-center gap-1.5 text-xs bg-primary/10 border border-primary/30 text-primary px-3 py-1.5 rounded-full">
                  {b?.name || filters.brand}
                  <button onClick={() => applyFilter({ brand: '' })}><XMarkIcon className="w-3 h-3" /></button>
                </span>
              )
            })()}
            {filters.is_featured && (
              <span className="flex items-center gap-1.5 text-xs bg-primary/10 border border-primary/30 text-primary px-3 py-1.5 rounded-full">
                {t('مميز', 'Featured')}
                <button onClick={() => applyFilter({ is_featured: false })}><XMarkIcon className="w-3 h-3" /></button>
              </span>
            )}
            {filters.is_new_arrival && (
              <span className="flex items-center gap-1.5 text-xs bg-primary/10 border border-primary/30 text-primary px-3 py-1.5 rounded-full">
                {t('وصل حديثاً', 'New Arrival')}
                <button onClick={() => applyFilter({ is_new_arrival: false })}><XMarkIcon className="w-3 h-3" /></button>
              </span>
            )}
            {(filters.min_price || filters.max_price) && (
              <span className="flex items-center gap-1.5 text-xs bg-primary/10 border border-primary/30 text-primary px-3 py-1.5 rounded-full">
                {filters.min_price && `${t('من', 'From')} ${filters.min_price}`}
                {filters.min_price && filters.max_price && ' – '}
                {filters.max_price && `${t('إلى', 'To')} ${filters.max_price}`} EGP
                <button onClick={() => applyFilter({ min_price: '', max_price: '' })}><XMarkIcon className="w-3 h-3" /></button>
              </span>
            )}
          </div>
        )}

        {/* ── Content ── */}
        {isExploring ? (
          <BrowseMode onFilter={applyFilter} t={t} lang={lang} />
        ) : (
          <>
            {/* Result count */}
            {!productsLoading && data?.count != null && (
              <p className="text-sm text-on-surface-variant mb-4">
                {debouncedSearch
                  ? t(`${data.count} نتيجة لـ "${debouncedSearch}"`, `${data.count} results for "${debouncedSearch}"`)
                  : `${data.count} ${t('منتج', 'products')}`}
              </p>
            )}

            {productsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-24 bg-white border border-dashed border-outline-variant rounded-xl">
                <MagnifyingGlassIcon className="w-16 h-16 text-on-surface-variant/30 mx-auto mb-4" />
                <p className="text-xl font-semibold text-on-surface-variant mb-2">
                  {t('لا توجد نتائج', 'No Results Found')}
                </p>
                <p className="text-sm text-on-surface-variant/60 mb-5">
                  {t('جرب كلمات بحث أخرى أو غير الفلاتر', 'Try different search terms or adjust filters')}
                </p>
                <button
                  onClick={() => { setFilters(EMPTY_FILTERS); setSearchInput(''); setPage(1) }}
                  className="bg-primary text-white px-5 py-2.5 rounded-lg font-medium hover:bg-primary/90 transition-colors"
                >
                  {t('عرض كل المنتجات', 'Show All Products')}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {products.map((p: Product) => <ProductCard key={p.id} product={p} />)}
                </div>
                {totalPages > 1 && (
                  <div className="mt-8">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      onPageChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="bg-surface min-h-screen flex justify-center py-24"><LoadingSpinner size="lg" /></div>}>
      <ProductsContent />
    </Suspense>
  )
}
