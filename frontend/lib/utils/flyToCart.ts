/**
 * Animates a small clone of the product image (or a plain dot, if no image)
 * flying from `sourceEl` toward the visible cart icon — gives instant visual
 * feedback that "add to cart" worked.
 */
export function flyToCart(sourceEl: HTMLElement | null, imageSrc?: string | null) {
  if (typeof window === 'undefined' || !sourceEl) return

  const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-icon-target]'))
  const target = targets.find((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  })
  if (!target) return

  const targetRect = target.getBoundingClientRect()
  const targetX = targetRect.left + targetRect.width / 2
  const targetY = targetRect.top + targetRect.height / 2

  const startRect = sourceEl.getBoundingClientRect()
  const size = 56
  const startX = startRect.left + startRect.width / 2 - size / 2
  const startY = startRect.top + startRect.height / 2 - size / 2

  const flier = document.createElement('div')
  flier.style.position = 'fixed'
  flier.style.zIndex = '9999'
  flier.style.left = `${startX}px`
  flier.style.top = `${startY}px`
  flier.style.width = `${size}px`
  flier.style.height = `${size}px`
  flier.style.borderRadius = '8px'
  flier.style.overflow = 'hidden'
  flier.style.pointerEvents = 'none'
  flier.style.background = '#fff'
  flier.style.boxShadow = '0 8px 24px rgba(0,0,0,0.25)'
  flier.style.transition = 'transform 0.7s cubic-bezier(0.45, -0.2, 0.6, 1.1), opacity 0.7s ease-in'
  flier.style.willChange = 'transform, opacity'

  if (imageSrc) {
    const img = document.createElement('img')
    img.src = imageSrc
    img.style.width = '100%'
    img.style.height = '100%'
    img.style.objectFit = 'contain'
    img.style.padding = '4px'
    flier.appendChild(img)
  } else {
    flier.style.background = '#00658d'
  }

  document.body.appendChild(flier)

  // Force a layout pass so the transition picks up afterward.
  void flier.getBoundingClientRect()

  const dx = targetX - (startX + size / 2)
  const dy = targetY - (startY + size / 2)

  requestAnimationFrame(() => {
    flier.style.transform = `translate(${dx}px, ${dy}px) scale(0.15)`
    flier.style.opacity = '0.3'
  })

  const cleanup = () => flier.remove()
  flier.addEventListener('transitionend', cleanup)
  setTimeout(cleanup, 900)
}
