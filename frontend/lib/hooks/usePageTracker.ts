'use client'
import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import api from '@/lib/api'

function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  const key = 'elsawy_sid'
  let sid = localStorage.getItem(key)
  if (!sid) {
    sid = crypto.randomUUID()
    localStorage.setItem(key, sid)
  }
  return sid
}

export function usePageTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const referrerRef = useRef<string>('')

  useEffect(() => {
    // Capture referrer only on first load
    if (!referrerRef.current) {
      referrerRef.current = document.referrer || ''
    }

    const session_id = getSessionId()
    const page_url = pathname + (searchParams.toString() ? '?' + searchParams.toString() : '')

    api.post('/analytics/track/', {
      session_id,
      event_type: 'pageview',
      page_url,
      referrer: referrerRef.current,
      user_agent: navigator.userAgent,
    }).catch(() => {/* silent — tracking should never break UX */})

    // Clear referrer after first hit so subsequent navigations show as internal
    referrerRef.current = ''
  }, [pathname, searchParams])
}

export function trackProductView(productId: number, productName: string) {
  if (typeof window === 'undefined') return
  const session_id = getSessionId()
  api.post('/analytics/track/', {
    session_id,
    event_type: 'product_view',
    product_id: productId,
    product_name: productName,
    user_agent: navigator.userAgent,
  }).catch(() => {})
}

export function trackCartEvent(
  cartEvent: 'add' | 'remove' | 'checkout_start' | 'checkout_complete',
  opts: { productId?: number; productName?: string; cartValue?: number } = {}
) {
  if (typeof window === 'undefined') return
  const session_id = getSessionId()
  api.post('/analytics/track/', {
    session_id,
    event_type: 'cart',
    cart_event: cartEvent,
    product_id: opts.productId,
    product_name: opts.productName,
    cart_value: opts.cartValue,
    user_agent: navigator.userAgent,
  }).catch(() => {})
}
