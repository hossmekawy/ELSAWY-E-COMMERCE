import type { Metadata } from 'next'
import ProductDetailClient from './ProductDetailClient'

const API_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mohamedelsawy.com'

async function fetchProduct(slug: string) {
  try {
    const res = await fetch(`${API_URL}/products/${slug}/`, {
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const product = await fetchProduct(params.slug)
  if (!product) {
    return { title: 'المنتج غير موجود | ELSAWY' }
  }

  const title = product.name_ar || product.name_en || 'منتج'
  const description = (product.description_ar || product.description_en || '').slice(0, 160)
  const image: string = product.main_image || product.images?.[0]?.image || ''
  const url = `${SITE_URL}/products/${params.slug}`

  return {
    title,
    description: description || undefined,
    openGraph: {
      title,
      description: description || undefined,
      url,
      siteName: 'ELSAWY',
      images: image ? [{ url: image, width: 1200, height: 630, alt: title }] : [],
      type: 'website',
      locale: 'ar_EG',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: description || undefined,
      images: image ? [image] : [],
    },
  }
}

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  return <ProductDetailClient slug={params.slug} />
}
