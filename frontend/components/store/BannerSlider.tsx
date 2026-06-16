'use client'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Navigation, Pagination, EffectFade } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import 'swiper/css/effect-fade'
import Image from 'next/image'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { useBanners } from '@/lib/hooks/useProducts'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { cld } from '@/lib/utils/cloudinary'

interface Banner {
  id: number
  image: string
  mobile_image: string
  link_url: string
  title_ar: string; title_en: string
  subtitle_ar: string; subtitle_en: string
  cta_text_ar: string; cta_text_en: string
}

function FallbackHero({ lang }: { lang: string }) {
  const textVariants = {
    hidden: { opacity: 0, x: lang === 'ar' ? 30 : -30 },
    visible: { opacity: 1, x: 0 }
  }

  return (
    <>
      {/* Mobile — 1:1 or 4:5 */}
      <div className="block sm:hidden relative w-full bg-primary overflow-hidden"
        style={{ aspectRatio: '4/5' }}>
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-overlay pointer-events-none" />
        <div className="absolute inset-0 opacity-20 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:32px_32px]" />
        
        <motion.div 
          initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
          className="absolute inset-0 flex flex-col justify-end p-6 bg-gradient-to-t from-primary via-primary/80 to-transparent"
        >
          <motion.span variants={textVariants} className="font-bebas text-accent tracking-[0.2em] text-sm mb-2 uppercase">
            {lang === 'ar' ? 'منذ ١٩٩٠' : 'SINCE 1990'}
          </motion.span>
          <motion.h1 variants={textVariants} className="font-bebas text-4xl text-light-offwhite leading-none mb-3 uppercase">
            {lang === 'ar' ? 'محمد الصاوي' : 'ELSAWY GROUP'}<br/>
            <span className="text-accent">{lang === 'ar' ? 'للماكينات الصناعية' : 'INDUSTRIAL MACHINES'}</span>
          </motion.h1>
          <motion.p variants={textVariants} className="font-barlow-condensed text-light-gray text-base mb-6">
            {lang === 'ar' ? 'خياطة • تطريز • قص • قطع غيار' : 'SEWING • EMBROIDERY • CUTTING • SPARE PARTS'}
          </motion.p>
          <motion.div variants={textVariants} className="flex gap-3">
            <Link href="/products" className="flex-1 text-center bg-accent text-primary font-bebas text-lg px-6 py-3 uppercase hover:bg-white transition-colors">
              {lang === 'ar' ? 'تصفح الكتالوج' : 'CATALOG'}
            </Link>
            <Link href="/quote" className="flex-1 text-center border border-accent text-accent font-bebas text-lg px-6 py-3 uppercase hover:bg-accent hover:text-primary transition-colors">
              {lang === 'ar' ? 'طلب عرض سعر' : 'QUOTE'}
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* Desktop — 21:9 Slim Hero */}
      <div className="hidden sm:flex relative w-full items-center bg-primary overflow-hidden"
        style={{ height: '450px' }}>
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-overlay pointer-events-none" />
        <div className="absolute inset-0 opacity-20 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="absolute right-0 top-0 w-1/3 h-full bg-gradient-to-l from-accent/10 to-transparent pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-8 lg:px-16 w-full z-10 flex items-center">
          <motion.div 
            initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
            className="max-w-2xl"
          >
            <motion.div variants={textVariants} className="flex items-center gap-4 mb-4">
              <div className="w-12 h-0.5 bg-accent"></div>
              <span className="font-bebas text-accent tracking-[0.3em] text-lg uppercase">
                {lang === 'ar' ? 'خبرة وتاريخ' : 'LEGACY & EXPERTISE'}
              </span>
            </motion.div>
            <motion.h1 variants={textVariants} className="font-bebas text-6xl lg:text-7xl text-light-offwhite leading-[0.9] mb-6 uppercase">
              {lang === 'ar' ? 'محمد الصاوي' : 'ELSAWY GROUP'}<br/>
              <span className="text-accent">{lang === 'ar' ? 'للماكينات الصناعية' : 'INDUSTRIAL MACHINES'}</span>
            </motion.h1>
            <motion.p variants={textVariants} className="font-barlow-condensed text-xl text-light-gray mb-8 max-w-xl uppercase tracking-wide">
              {lang === 'ar' ? 'حلول متكاملة في ماكينات الخياطة والتطريز والقص الصناعي، مدعومة بقطع غيار أصلية وصيانة معتمدة.' : 'COMPLETE SOLUTIONS IN SEWING, EMBROIDERY, AND INDUSTRIAL CUTTING MACHINES.'}
            </motion.p>
            <motion.div variants={textVariants} className="flex gap-4">
              <Link href="/products" className="bg-accent text-primary font-bebas text-xl px-10 py-4 uppercase hover:bg-white transition-colors">
                {lang === 'ar' ? 'تصفح الكتالوج' : 'VIEW CATALOG'}
              </Link>
              <Link href="/quote" className="border-2 border-accent text-accent font-bebas text-xl px-10 py-4 uppercase hover:bg-accent hover:text-primary transition-colors">
                {lang === 'ar' ? 'طلب عرض سعر' : 'REQUEST QUOTE'}
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </>
  )
}

function BannerSlide({ banner, lang, isActive }: { banner: Banner; lang: string; isActive: boolean }) {
  const title = lang === 'ar' ? banner.title_ar : (banner.title_en || banner.title_ar)
  const subtitle = lang === 'ar' ? banner.subtitle_ar : (banner.subtitle_en || banner.subtitle_ar)
  const cta = lang === 'ar' ? banner.cta_text_ar : (banner.cta_text_en || banner.cta_text_ar)
  const desktopImg = banner.image
  const mobileImg = banner.mobile_image || banner.image

  const textVariants = {
    hidden: { opacity: 0, x: lang === 'ar' ? 30 : -30 },
    visible: { opacity: 1, x: 0 }
  }

  const textOverlay = (isMobile: boolean) => (title || subtitle || cta) ? (
    <div className={`absolute inset-0 flex flex-col justify-center ${isMobile ? 'p-6 bg-gradient-to-t from-primary/90 to-transparent items-center text-center justify-end' : 'px-12 lg:px-20 bg-gradient-to-r from-primary/90 via-primary/50 to-transparent rtl:from-primary/90 rtl:via-primary/50 rtl:to-transparent items-start rtl:bg-gradient-to-l'}`}>
      <motion.div 
        initial="hidden" animate={isActive ? "visible" : "hidden"} 
        variants={{ visible: { transition: { staggerChildren: 0.1, delayChildren: 0.2 } } }}
        className={`relative z-10 ${isMobile ? 'w-full' : 'max-w-2xl'}`}
      >
        {subtitle && !isMobile && (
          <motion.div variants={textVariants} className="flex items-center gap-4 mb-4">
            <div className="w-12 h-0.5 bg-accent"></div>
            <span className="font-bebas text-accent tracking-[0.2em] text-lg uppercase">{subtitle}</span>
          </motion.div>
        )}
        {title && (
          <motion.h2 variants={textVariants} className={`font-bebas text-light-offwhite uppercase leading-none drop-shadow-2xl ${isMobile ? 'text-4xl mb-2' : 'text-6xl lg:text-7xl mb-6'}`}>
            {title}
          </motion.h2>
        )}
        {subtitle && isMobile && (
          <motion.p variants={textVariants} className="font-barlow-condensed text-lg text-light-gray mb-6 uppercase">{subtitle}</motion.p>
        )}
        {cta && banner.link_url && (
          <motion.div variants={textVariants} className={`inline-flex justify-center items-center gap-2 bg-accent text-primary font-bebas uppercase hover:bg-white transition-colors ${isMobile ? 'w-full py-3 text-lg' : 'px-10 py-4 text-xl'}`}>
            {cta}
          </motion.div>
        )}
      </motion.div>
    </div>
  ) : null

  const wrapLink = (node: React.ReactNode) =>
    banner.link_url ? <Link href={banner.link_url} className="absolute inset-0">{node}</Link> : <>{node}</>

  return (
    <>
      <div className="block sm:hidden relative w-full bg-primary overflow-hidden" style={{ aspectRatio: '4/5' }}>
        {mobileImg && <Image src={cld(mobileImg, 'f_auto,q_auto,w_960')} alt={title || ''} fill sizes="100vw" className="object-cover object-center" priority unoptimized={mobileImg.startsWith('data:')} />}
        <div className="absolute inset-0 bg-primary/40 mix-blend-multiply" />
        {wrapLink(textOverlay(true))}
      </div>
      <div className="hidden sm:block relative w-full bg-primary overflow-hidden" style={{ height: '450px' }}>
        {desktopImg && <Image src={cld(desktopImg, 'f_auto,q_auto,w_1920')} alt={title || ''} fill sizes="100vw" className="object-cover object-center" priority unoptimized={desktopImg.startsWith('data:')} />}
        <div className="absolute inset-0 bg-primary/20 mix-blend-multiply" />
        {wrapLink(textOverlay(false))}
      </div>
    </>
  )
}

function BannerCarousel({ banners, lang }: { banners: Banner[]; lang: string }) {
  return (
    <div className="relative">
      <Swiper
        modules={[Autoplay, Navigation, Pagination, EffectFade]}
        effect="fade"
        autoplay={{ delay: 6000, disableOnInteraction: false }}
        navigation={{ nextEl: '.hero-btn-next', prevEl: '.hero-btn-prev' }}
        pagination={{ clickable: true, el: '.hero-dots' }}
        loop={banners.length > 1}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="w-full"
      >
        {banners.map(banner => (
          <SwiperSlide key={banner.id}>
            {({ isActive }) => <BannerSlide banner={banner} lang={lang} isActive={isActive} />}
          </SwiperSlide>
        ))}
      </Swiper>

      {banners.length > 1 && (
        <>
          <button className="hero-btn-prev hidden sm:flex absolute start-8 top-1/2 -translate-y-1/2 z-10 w-12 h-12 bg-charcoal/80 border border-white/10 hover:bg-accent items-center justify-center text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button className="hero-btn-next hidden sm:flex absolute end-8 top-1/2 -translate-y-1/2 z-10 w-12 h-12 bg-charcoal/80 border border-white/10 hover:bg-accent items-center justify-center text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </>
      )}

      <div className="hero-dots absolute bottom-4 left-0 right-0 z-10 flex justify-center gap-2 [&>.swiper-pagination-bullet]:w-3 [&>.swiper-pagination-bullet]:h-3 [&>.swiper-pagination-bullet]:bg-white/50 [&>.swiper-pagination-bullet]:rounded-none [&>.swiper-pagination-bullet-active]:bg-accent" />
    </div>
  )
}

export default function BannerSlider() {
  const { data, isLoading } = useBanners('hero')
  const { lang } = useLanguage()
  const banners: Banner[] = data?.results || data || []

  // The static fallback shows instantly for above-the-fold content with zero
  // perceived delay, and stays mounted as the base layer so it always defines
  // the hero height (⇒ no layout shift). Once the real banners arrive, the
  // carousel scales + fades in as an overlay on top, fully covering the
  // fallback — a smooth crossfade instead of a hard cut.
  const ready = !isLoading && banners.length > 0

  return (
    <div className="relative border-b-4 border-accent">
      <div
        className={ready ? 'pointer-events-none' : ''}
        aria-hidden={ready}
      >
        <FallbackHero lang={lang} />
      </div>

      <AnimatePresence>
        {ready && (
          <motion.div
            key="carousel"
            className="absolute inset-0 z-10"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <BannerCarousel banners={banners} lang={lang} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
