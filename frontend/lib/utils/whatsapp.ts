// Normalize a phone number into a WhatsApp-ready international number (Egypt default).
// '01234567890' -> '201234567890', '1234567890' -> '201234567890', '201234567890' -> '201234567890'
export function toWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.startsWith('20')) return digits          // already has country code
  if (digits.startsWith('0'))  return '20' + digits.slice(1) // 01XXXXXXXXX -> 201XXXXXXXXX
  return '20' + digits                                // 1XXXXXXXXX -> 201XXXXXXXXX
}

export function toWhatsAppLink(raw: string, text?: string): string {
  const number = toWhatsAppNumber(raw)
  if (!number) return ''
  return text ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : `https://wa.me/${number}`
}
