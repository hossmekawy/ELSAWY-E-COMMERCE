'use client'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useBanners } from '@/lib/hooks/useProducts'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export default function PopupBanner() {
  const { data } = useBanners('popup')
  const { lang } = useLanguage()
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(true) // start dismissed to avoid flash

  const banners = data?.results || data || []
  const banner = banners[0] // show first active popup banner

  useEffect(() => {
    if (!banner) return
    // Only show once per session
    const key = `popup_dismissed_${banner.id}`
    if (sessionStorage.getItem(key)) return
    // Delay show by 2.5s
    const timer = setTimeout(() => {
      setDismissed(false)
      setVisible(true)
    }, 2500)
    return () => clearTimeout(timer)
  }, [banner])

  const dismiss = () => {
    setVisible(false)
    if (banner) sessionStorage.setItem(`popup_dismissed_${banner.id}`, '1')
    // Remove from DOM after animation
    setTimeout(() => setDismissed(true), 350)
  }

  if (!banner || dismissed) return null

  const title = lang === 'ar' ? banner.title_ar : (banner.title_en || banner.title_ar)
  const subtitle = lang === 'ar' ? banner.subtitle_ar : (banner.subtitle_en || banner.subtitle_ar)
  const cta = lang === 'ar' ? banner.cta_text_ar : (banner.cta_text_en || banner.cta_text_ar)
  const img = banner.image

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ transition: 'opacity 300ms', opacity: visible ? 1 : 0 }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={dismiss} />

      {/* Panel */}
      <div
        className="relative bg-[#0A2240] border border-white/10 shadow-2xl max-w-md w-full overflow-hidden"
        style={{ transform: visible ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(16px)', transition: 'transform 300ms' }}
      >
        {/* Close */}
        <button
          onClick={dismiss}
          className="absolute top-3 end-3 z-10 w-8 h-8 bg-black/50 hover:bg-black/80 flex items-center justify-center text-white transition-colors"
          aria-label="إغلاق"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Image */}
        {img && (
          <div className="relative w-full" style={{ aspectRatio: '16/9' }}>
            <Image src={img} alt={title || ''} fill className="object-cover" unoptimized />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A2240] via-[#0A2240]/30 to-transparent" />
          </div>
        )}

        {/* Content */}
        <div className="p-6">
          {title && (
            <h2 className="font-bebas text-3xl text-light-offwhite uppercase tracking-wider mb-2">{title}</h2>
          )}
          {subtitle && (
            <p className="font-barlow-condensed text-light-gray uppercase tracking-wide text-sm mb-5">{subtitle}</p>
          )}

          <div className="flex gap-3">
            {cta && banner.link_url && (
              <Link
                href={banner.link_url}
                onClick={dismiss}
                className="flex-1 text-center font-bebas tracking-widest uppercase text-lg bg-accent hover:bg-white text-primary py-3 transition-colors"
              >
                {cta}
              </Link>
            )}
            <button
              onClick={dismiss}
              className="font-barlow-condensed text-sm text-light-gray/60 hover:text-light-gray uppercase tracking-wider px-4 py-3 border border-white/10 hover:border-white/20 transition-colors"
            >
              {lang === 'ar' ? 'لاحقاً' : 'Later'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
