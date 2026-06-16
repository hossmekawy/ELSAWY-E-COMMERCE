import axios from 'axios'

const FIELD_LABELS: Record<string, [string, string]> = {
  sku: ['رمز المنتج (SKU)', 'SKU'],
  name_ar: ['الاسم بالعربية', 'Name (Arabic)'],
  name_en: ['الاسم بالإنجليزية', 'Name (English)'],
  slug: ['الرابط (Slug)', 'Slug'],
  category: ['الفئة', 'Category'],
  brand: ['البراند', 'Brand'],
  price: ['السعر', 'Price'],
}

// Translate well-known DRF validation messages into friendly Arabic/English text
function translateMessage(field: string, message: string, lang: 'ar' | 'en'): string {
  const label = FIELD_LABELS[field]?.[lang === 'ar' ? 0 : 1] || field

  if (/already exists/i.test(message)) {
    return lang === 'ar'
      ? `${label} مستخدم بالفعل من قبل منتج آخر، يرجى اختيار قيمة مختلفة`
      : `${label} is already used by another product, please choose a different value`
  }
  if (/this field is required|may not be blank|may not be null/i.test(message)) {
    return lang === 'ar' ? `${label} مطلوب` : `${label} is required`
  }
  return `${label}: ${message}`
}

/**
 * Extracts a human-readable error message from an Axios/DRF error response.
 * Falls back to a generic message if nothing useful is found.
 */
export function getApiErrorMessage(error: unknown, lang: 'ar' | 'en' = 'ar'): string | null {
  if (!axios.isAxiosError(error)) return null
  const data = error.response?.data
  if (!data) return null

  if (typeof data === 'string') return data
  if (typeof data.detail === 'string') return data.detail

  for (const [field, value] of Object.entries(data)) {
    const message = Array.isArray(value) ? String(value[0]) : String(value)
    if (!message) continue
    return translateMessage(field, message, lang)
  }

  return null
}
