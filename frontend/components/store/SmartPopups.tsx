'use client'
/**
 * SmartPopups — نوافذ منبثقة ذكية للمتجر
 *
 * Features:
 *  • Multiple popups — shown one at a time, priority-ordered
 *  • Custom background: solid color / CSS gradient / image
 *  • Optional overlay image
 *  • Live countdown timer (days : hours : minutes : seconds)
 *  • 1–4 action buttons (primary / secondary / outline)
 *  • Trigger: immediate or delay (seconds)
 *  • Page targeting (show only on specific paths)
 *  • Session storage: skip already-dismissed popups
 *  • Fully bilingual: Arabic (RTL) and English (LTR)
 *  • Mobile-first design
 */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { usePopups } from '@/lib/hooks/useProducts'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// ─── Types ────────────────────────────────────────────────────────────────────
interface PopupButton {
  text_ar: string
  text_en: string
  url: string
  style: 'primary' | 'secondary' | 'outline'
}

interface Popup {
  id: number
  name: string
  title_ar: string; title_en: string
  subtitle_ar: string; subtitle_en: string
  image: string
  background_type: 'color' | 'gradient' | 'image'
  bg_color: string; bg_gradient: string; bg_image: string; text_color: string
  show_timer: boolean; timer_ends_at: string | null
  timer_label_ar: string; timer_label_en: string
  buttons: PopupButton[]
  trigger_type: 'immediate' | 'delay'
  trigger_delay: number
  show_on_pages: string[]
  show_once_per_session: boolean
  priority: number
  coupon_code?: string
}

// ─── Countdown hook ───────────────────────────────────────────────────────────
function useCountdown(target: string | null) {
  const calc = () => {
    if (!target) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
    const diff = new Date(target).getTime() - Date.now()
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
    return {
      days:    Math.floor(diff / 86400000),
      hours:   Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      expired: false,
    }
  }
  const [state, setState] = useState(calc)
  useEffect(() => {
    if (!target) return
    const id = setInterval(() => setState(calc()), 1000)
    return () => clearInterval(id)
  }, [target]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function SmartPopups() {
  const { data } = usePopups()
  const { lang } = useLanguage()
  const pathname = usePathname()

  const allPopups: Popup[] = useMemo(() => data || [], [data])

  // Filter: match current page
  const eligible = allPopups.filter(p => {
    if (!p.show_on_pages || p.show_on_pages.length === 0) return true
    return p.show_on_pages.some(pattern => {
      if (pattern === pathname) return true
      if (pattern.endsWith('/') && pathname.startsWith(pattern)) return true
      return false
    })
  })

  // Queue: popups not yet dismissed this session
  const [queue, setQueue] = useState<number[]>([])
  const initiated = useRef(false)

  useEffect(() => {
    if (!eligible.length || initiated.current) return
    initiated.current = true

    eligible.forEach(popup => {
      const key = `smart_popup_dismissed_${popup.id}`
      if (popup.show_once_per_session && sessionStorage.getItem(key)) return

      const delay = popup.trigger_type === 'delay' ? popup.trigger_delay * 1000 : 0
      setTimeout(() => {
        setQueue(q => {
          if (q.includes(popup.id)) return q
          return [...q, popup.id]
        })
      }, delay)
    })
  }, [eligible.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // Current popup: first in queue
  const currentId = queue[0] ?? null
  const current = currentId !== null ? (allPopups.find(p => p.id === currentId) ?? null) : null

  const dismiss = useCallback((id: number) => {
    const popup = allPopups.find(p => p.id === id)
    if (popup?.show_once_per_session) {
      sessionStorage.setItem(`smart_popup_dismissed_${id}`, '1')
    }
    setQueue(q => q.filter(x => x !== id))
  }, [allPopups]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return null

  return (
    <PopupOverlay
      popup={current}
      lang={lang}
      onDismiss={() => dismiss(current.id)}
    />
  )
}

// ─── Individual Popup ─────────────────────────────────────────────────────────
function PopupOverlay({ popup, lang, onDismiss }: {
  popup: Popup
  lang: 'ar' | 'en'
  onDismiss: () => void
}) {
  const [visible, setVisible] = useState(false)
  const [mounted, setMounted] = useState(true)

  useEffect(() => {
    // Slight micro-delay to allow CSS transition
    const t = setTimeout(() => setVisible(true), 30)
    return () => clearTimeout(t)
  }, [])

  const handleDismiss = () => {
    setVisible(false)
    setTimeout(() => { setMounted(false); onDismiss() }, 320)
  }

  if (!mounted) return null

  const isAr = lang === 'ar'
  const title    = isAr ? popup.title_ar    : (popup.title_en    || popup.title_ar)
  const subtitle = isAr ? popup.subtitle_ar : (popup.subtitle_en || popup.subtitle_ar)
  const timerLabel = isAr ? popup.timer_label_ar : popup.timer_label_en

  // Background style
  const bgStyle: React.CSSProperties =
    popup.background_type === 'color'
      ? { background: popup.bg_color }
      : popup.background_type === 'gradient'
        ? { background: popup.bg_gradient }
        : { backgroundColor: popup.bg_color }

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-6"
      style={{
        opacity: visible ? 1 : 0,
        transition: 'opacity 320ms ease',
      }}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={handleDismiss}
      />

      {/* Panel */}
      <div
        className="relative w-full max-w-sm sm:max-w-md overflow-hidden rounded-2xl shadow-2xl"
        dir={isAr ? 'rtl' : 'ltr'}
        style={{
          transform: visible ? 'scale(1) translateY(0)' : 'scale(0.94) translateY(18px)',
          transition: 'transform 320ms cubic-bezier(0.34,1.56,0.64,1)',
          ...bgStyle,
        }}
      >
        {/* Background image layer */}
        {popup.background_type === 'image' && popup.bg_image && (
          <Image src={popup.bg_image} alt="" fill className="object-cover" unoptimized priority />
        )}
        {popup.background_type === 'image' && (
          <div className="absolute inset-0 bg-black/45" />
        )}

        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-3 end-3 z-20 w-9 h-9 rounded-full bg-black/30 hover:bg-black/60 flex items-center justify-center transition-colors"
          aria-label={isAr ? 'إغلاق' : 'Close'}
        >
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Overlay image */}
        {popup.image && (
          <div className="relative w-full" style={{ aspectRatio: '16/7' }}>
            <Image src={popup.image} alt={title || ''} fill className="object-cover" unoptimized />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30" />
          </div>
        )}

        {/* Content */}
        <div className="relative z-10 p-5 sm:p-6">
          {/* Countdown Timer */}
          {popup.show_timer && popup.timer_ends_at && (
            <CountdownTimer
              target={popup.timer_ends_at}
              label={timerLabel}
              textColor={popup.text_color}
              isAr={isAr}
            />
          )}

          {/* Title */}
          {title && (
            <h2
              className="font-bold text-xl sm:text-2xl leading-tight mb-2"
              style={{ color: popup.text_color }}
            >
              {title}
            </h2>
          )}

          {/* Subtitle */}
          {subtitle && (
            <p
              className="text-sm sm:text-base leading-relaxed mb-4 opacity-85"
              style={{ color: popup.text_color }}
            >
              {subtitle}
            </p>
          )}

          {/* Coupon Code */}
          {popup.coupon_code && (
            <CouponCodeBlock code={popup.coupon_code} textColor={popup.text_color} isAr={isAr} />
          )}

          {/* Buttons */}
          {popup.buttons?.length > 0 && (
            <div className="flex flex-col gap-2.5 mt-4">
              {popup.buttons.map((btn, i) => {
                const btnText = isAr ? btn.text_ar : (btn.text_en || btn.text_ar)
                if (!btnText) return null
                const isExternal = btn.url.startsWith('http')
                const commonProps = {
                  className: buttonClass(btn.style),
                  onClick: handleDismiss,
                }
                return isExternal ? (
                  <a key={i} href={btn.url} target="_blank" rel="noopener noreferrer" {...commonProps}>
                    {btnText}
                  </a>
                ) : (
                  <Link key={i} href={btn.url || '#'} {...commonProps}>
                    {btnText}
                  </Link>
                )
              })}
            </div>
          )}

          {/* Later / dismiss text button */}
          <button
            onClick={handleDismiss}
            className="w-full text-center text-xs mt-4 opacity-50 hover:opacity-80 transition-opacity"
            style={{ color: popup.text_color }}
          >
            {isAr ? 'ربما لاحقاً' : 'Maybe later'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Coupon Code Block ────────────────────────────────────────────────────────
function CouponCodeBlock({ code, textColor, isAr }: {
  code: string
  textColor: string
  isAr: boolean
}) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }).catch(() => {
      // fallback for older browsers / Safari
      const el = document.createElement('textarea')
      el.value = code
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }

  return (
    <div className="my-4 rounded-2xl border border-white/25 bg-white/10 backdrop-blur-sm p-3.5">
      <p className="text-[11px] font-semibold mb-2.5 opacity-70 tracking-wide"
        style={{ color: textColor }}>
        {isAr ? '🏷️ كود الخصم' : '🏷️ Discount Code'}
      </p>
      <div className="flex items-center gap-2.5">
        <div
          className="flex-1 bg-white/20 rounded-xl px-3 py-2.5 font-mono font-bold text-lg sm:text-xl tracking-[0.15em] text-center select-all"
          style={{ color: textColor }}
        >
          {code}
        </div>
        <button
          type="button"
          onClick={copy}
          className={`shrink-0 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all active:scale-95 ${
            copied
              ? 'bg-green-500 text-white'
              : 'bg-white text-gray-900 hover:bg-gray-100'
          }`}
        >
          {copied
            ? (isAr ? '✓ تم النسخ!' : '✓ Copied!')
            : (isAr ? 'نسخ' : 'Copy')}
        </button>
      </div>
    </div>
  )
}

// ─── Countdown Timer ──────────────────────────────────────────────────────────
function CountdownTimer({ target, label, textColor, isAr }: {
  target: string
  label: string
  textColor: string
  isAr: boolean
}) {
  const { days, hours, minutes, seconds } = useCountdown(target)

  const units = isAr
    ? [
        { v: days, l: 'يوم' },
        { v: hours, l: 'ساعة' },
        { v: minutes, l: 'دقيقة' },
        { v: seconds, l: 'ثانية' },
      ]
    : [
        { v: days, l: 'Days' },
        { v: hours, l: 'Hrs' },
        { v: minutes, l: 'Min' },
        { v: seconds, l: 'Sec' },
      ]

  return (
    <div className="mb-5">
      {label && (
        <p className="text-xs font-medium mb-2.5 opacity-80" style={{ color: textColor }}>
          {label}
        </p>
      )}
      <div className="flex gap-2">
        {units.map(({ v, l }) => (
          <div key={l} className="flex-1 text-center">
            <div
              className="text-2xl sm:text-3xl font-bold font-mono rounded-xl px-1 py-2 bg-black/20 backdrop-blur-sm tabular-nums"
              style={{ color: textColor }}
            >
              {String(v).padStart(2, '0')}
            </div>
            <div className="text-[10px] sm:text-xs mt-1 opacity-70" style={{ color: textColor }}>
              {l}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Button styles ────────────────────────────────────────────────────────────
function buttonClass(style: PopupButton['style']) {
  const base = 'block w-full text-center py-3 px-5 rounded-xl text-sm font-bold transition-all active:scale-95'
  switch (style) {
    case 'primary':
      return `${base} bg-white text-gray-900 hover:bg-gray-100 shadow-sm`
    case 'secondary':
      return `${base} bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm`
    case 'outline':
      return `${base} border-2 border-white/70 text-white hover:bg-white/10`
  }
}
