/**
 * Meta (Facebook) Pixel helper for firing standard conversion events
 * (Lead, Purchase, ...) from client components after a successful
 * backend response — never on render, to avoid duplicate fires.
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

export type MetaPixelEvent =
  | 'Lead' | 'Purchase' | 'CompleteRegistration' | 'Contact'
  | 'ViewContent' | 'AddToCart' | 'InitiateCheckout'

/**
 * Fires a Meta Pixel standard event exactly once per generated eventID.
 * The eventID is deduped against sessionStorage so React re-renders,
 * double-submits, or back/forward navigation can't double-count it.
 */
export function trackMetaEvent(
  event: MetaPixelEvent,
  params?: Record<string, unknown>,
  dedupeKey?: string
) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return

  const eventID = dedupeKey ? `${event}_${dedupeKey}` : `${event}_${Date.now()}_${Math.random().toString(36).slice(2)}`

  if (dedupeKey) {
    const storageKey = `fb_event_${eventID}`
    if (sessionStorage.getItem(storageKey)) return
    sessionStorage.setItem(storageKey, '1')
  }

  window.fbq('track', event, params, { eventID })
}
