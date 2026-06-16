'use client'
import Link from 'next/link'
import { useLanguage } from '@/lib/i18n/LanguageContext'

interface ErrorStateProps {
  code?: string
  titleAr: string
  titleEn: string
  messageAr: string
  messageEn: string
  /** Optional secondary action, e.g. "Try again" for runtime errors */
  onRetry?: () => void
}

export default function ErrorState({ code, titleAr, titleEn, messageAr, messageEn, onRetry }: ErrorStateProps) {
  const { t } = useLanguage()

  return (
    <div className="bg-surface min-h-[70vh] flex items-center justify-center px-4 py-16 sm:py-24">
      <div className="max-w-lg w-full text-center">
        {/* Icon */}
        <div className="mx-auto mb-6 flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-primary/10 border border-primary/20">
          <svg className="w-10 h-10 sm:w-12 sm:h-12 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 9.75c0-1.5 1.12-2.75 2.25-2.75s2.25 1.25 2.25 2.75c0 1.25-.75 1.875-1.5 2.5-.6.5-1.05 1-1.05 1.75M12 17.25h.008v.008H12v-.008z" />
            <circle cx="12" cy="12" r="9" strokeWidth={1.5} />
          </svg>
        </div>

        {/* Code */}
        {code && (
          <p className="text-5xl sm:text-6xl font-bold text-primary leading-none mb-3">
            {code}
          </p>
        )}

        {/* Title */}
        <h1 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
          {t(titleAr, titleEn)}
        </h1>

        {/* Message */}
        <p className="text-on-surface-variant text-sm sm:text-base leading-relaxed mb-8">
          {t(messageAr, messageEn)}
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center bg-primary text-white px-6 py-3 rounded font-medium hover:bg-primary/90 transition-colors"
          >
            {t('العودة إلى الرئيسية', 'Back to Home')}
          </Link>
          {onRetry ? (
            <button
              onClick={onRetry}
              className="w-full sm:w-auto inline-flex items-center justify-center bg-white border border-outline-variant text-on-surface px-6 py-3 rounded font-medium hover:bg-surface-low transition-colors"
            >
              {t('إعادة المحاولة', 'Try Again')}
            </button>
          ) : (
            <Link
              href="/products"
              className="w-full sm:w-auto inline-flex items-center justify-center bg-white border border-outline-variant text-on-surface px-6 py-3 rounded font-medium hover:bg-surface-low transition-colors"
            >
              {t('تصفح المنتجات', 'Browse Products')}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
