'use client'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import Image from 'next/image'
import Link from 'next/link'
import { useBanners } from '@/lib/hooks/useProducts'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export default function BannerSlider() {
  const { data, isLoading } = useBanners('hero')
  const { lang } = useLanguage()
  const banners = data?.results || data || []

  if (isLoading) {
    return (
      <div className="aspect-[21/7] bg-gray-100 flex items-center justify-center rounded-xl">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!banners.length) {
    return (
      <div className="aspect-[21/7] bg-gradient-to-br from-primary to-primary-700 rounded-xl flex flex-col items-center justify-center text-white text-center p-8">
        <h1 className="text-3xl font-bold mb-3">
          {lang === 'ar' ? 'مجموعة الصاوي للماكينات الصناعية' : 'Elsawy Group Industrial Machines'}
        </h1>
        <p className="text-lg opacity-90 mb-6">
          {lang === 'ar' ? 'ماكينات خياطة • تطريز • قص • قطع غيار' : 'Sewing • Embroidery • Cutting • Spare Parts'}
        </p>
        <Link
          href="/products"
          className="bg-cta text-gray-900 font-bold px-8 py-3 rounded-xl hover:bg-cta-dark transition-colors"
        >
          {lang === 'ar' ? 'تصفح المنتجات' : 'Browse Products'}
        </Link>
      </div>
    )
  }

  return (
    <Swiper
      modules={[Autoplay, Navigation, Pagination]}
      autoplay={{ delay: 5000, disableOnInteraction: false }}
      navigation
      pagination={{ clickable: true }}
      loop={banners.length > 1}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="rounded-xl overflow-hidden shadow-md"
    >
      {banners.map((banner: { id: number; image: string; link_url: string; title: string }) => (
        <SwiperSlide key={banner.id}>
          {banner.link_url ? (
            <Link href={banner.link_url}>
              <div className="relative aspect-[21/7]">
                <Image src={banner.image} alt={banner.title} fill className="object-cover" priority />
              </div>
            </Link>
          ) : (
            <div className="relative aspect-[21/7]">
              <Image src={banner.image} alt={banner.title} fill className="object-cover" priority />
            </div>
          )}
        </SwiperSlide>
      ))}
    </Swiper>
  )
}
