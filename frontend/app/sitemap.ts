import { MetadataRoute } from 'next'

const SITE_URL = 'https://mohamedelsawy.com'
const INTERNAL_API = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8088/api/v1'

async function fetchPage(url: string): Promise<{ results: Array<{ slug?: string }>; next: string | null } | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

async function fetchAllSlugs(path: string): Promise<string[]> {
  const slugs: string[] = []
  let nextUrl: string | null = `${INTERNAL_API}/${path}`
  while (nextUrl) {
    const page = await fetchPage(nextUrl)
    if (!page) break
    for (const item of page.results || []) {
      if (item.slug) slugs.push(item.slug)
    }
    nextUrl = page.next
  }
  return slugs
}

const STATIC_ROUTES = [
  '', '/products', '/categories', '/brands', '/special-offers',
  '/production-lines', '/services', '/spare-parts', '/quote',
  '/about', '/contact', '/terms', '/privacy',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [productSlugs, categorySlugs, brandSlugs, productionLineSlugs] = await Promise.all([
    fetchAllSlugs('products/'),
    fetchAllSlugs('categories/'),
    fetchAllSlugs('brands/'),
    fetchAllSlugs('production-lines/'),
  ])

  const now = new Date()

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.7,
  }))

  const productEntries: MetadataRoute.Sitemap = productSlugs.map((slug) => ({
    url: `${SITE_URL}/products/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const categoryEntries: MetadataRoute.Sitemap = categorySlugs.map((slug) => ({
    url: `${SITE_URL}/categories/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const brandEntries: MetadataRoute.Sitemap = brandSlugs.map((slug) => ({
    url: `${SITE_URL}/brands/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const productionLineEntries: MetadataRoute.Sitemap = productionLineSlugs.map((slug) => ({
    url: `${SITE_URL}/production-lines/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  return [...staticEntries, ...productEntries, ...categoryEntries, ...brandEntries, ...productionLineEntries]
}
