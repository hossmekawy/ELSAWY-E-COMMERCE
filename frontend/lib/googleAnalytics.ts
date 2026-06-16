/**
 * Google Analytics 4 (gtag.js) helper
 * Fires standard GA4 events from client components after successful backend
 * responses — never on render, to avoid duplicate counts.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

function gtag(...args: unknown[]) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag(...args)
}

/** Fire a GA4 page_view (called automatically by GoogleAnalytics component on route change). */
export function trackGAPageView(url: string, title?: string) {
  gtag('event', 'page_view', {
    page_location: url,
    page_title: title || document.title,
  })
}

/** Product detail page opened */
export function trackGAViewItem(product: {
  id: number | string
  name: string
  price: number | string
  category?: string
}) {
  gtag('event', 'view_item', {
    currency: 'EGP',
    value: Number(product.price),
    items: [{
      item_id: String(product.id),
      item_name: product.name,
      item_category: product.category || '',
      price: Number(product.price),
      quantity: 1,
    }],
  })
}

/** Product added to cart */
export function trackGAAddToCart(product: {
  id: number | string
  name: string
  price: number | string
  quantity?: number
  category?: string
}) {
  const qty = product.quantity || 1
  gtag('event', 'add_to_cart', {
    currency: 'EGP',
    value: Number(product.price) * qty,
    items: [{
      item_id: String(product.id),
      item_name: product.name,
      item_category: product.category || '',
      price: Number(product.price),
      quantity: qty,
    }],
  })
}

/** Checkout page opened */
export function trackGABeginCheckout(value: number, itemCount: number) {
  gtag('event', 'begin_checkout', {
    currency: 'EGP',
    value,
    num_items: itemCount,
  })
}

/** Order placed successfully */
export function trackGAPurchase(opts: {
  orderId: number | string
  value: number
  items: { id: number | string; name: string; price: number; quantity: number }[]
}) {
  gtag('event', 'purchase', {
    transaction_id: String(opts.orderId),
    currency: 'EGP',
    value: opts.value,
    items: opts.items.map(i => ({
      item_id: String(i.id),
      item_name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
  })
}

/** Generic custom event */
export function trackGAEvent(eventName: string, params?: Record<string, unknown>) {
  gtag('event', eventName, params)
}
