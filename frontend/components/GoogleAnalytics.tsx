'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { trackGAPageView } from '@/lib/googleAnalytics'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

interface GoogleAnalyticsProps {
  measurementId: string
}

export default function GoogleAnalytics({ measurementId }: GoogleAnalyticsProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const isFirstLoad = useRef(true)

  // Fire page_view on client-side navigation (first load is handled by gtag init below)
  useEffect(() => {
    if (!measurementId || typeof window.gtag !== 'function') return
    if (isFirstLoad.current) {
      isFirstLoad.current = false
      return
    }
    const url = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : '')
    trackGAPageView(url)
  }, [pathname, searchParams, measurementId])

  if (!measurementId) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId}', {
            page_location: window.location.href,
            page_title: document.title,
            send_page_view: true,
            anonymize_ip: false
          });
        `}
      </Script>
    </>
  )
}
