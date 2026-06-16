import type { Metadata } from 'next'
import { Suspense } from 'react'
import './globals.css'
import { AuthProvider } from '@/lib/auth/AuthContext'
import { LanguageProvider } from '@/lib/i18n/LanguageContext'
import { QueryProvider } from '@/lib/QueryProvider'
import { Toaster } from 'react-hot-toast'
import MetaPixel from '@/components/MetaPixel'
import GoogleAnalytics from '@/components/GoogleAnalytics'

const INTERNAL_API = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8088/api/v1'

const DEFAULT_META: Metadata = {
  title: 'محمد الصاوي - ماكينات الخياطة والتطريز والقص',
  description: 'متخصصون في بيع وصيانة ماكينات الخياطة الصناعية والتطريز والقص وقطع الغيار',
  keywords: 'ماكينات خياطة، ماكينات تطريز، ماكينات قص، قطع غيار، محمد الصاوي',
  openGraph: {
    title: 'محمد الصاوي - ماكينات الخياطة والتطريز والقص',
    description: 'متخصصون في بيع وصيانة ماكينات الخياطة الصناعية والتطريز والقص وقطع الغيار',
    siteName: 'محمد الصاوي',
    locale: 'ar_EG',
    type: 'website',
  },
  icons: { icon: '/favicon.ico', shortcut: '/favicon.ico', apple: '/favicon.ico' },
}

export async function generateMetadata(): Promise<Metadata> {
  try {
    const res = await fetch(`${INTERNAL_API}/cms/settings/`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return DEFAULT_META
    const d = await res.json()

    const title = d.seo_title_ar || DEFAULT_META.title as string
    const description = d.seo_description_ar || DEFAULT_META.description as string
    const siteName = d.site_name_ar || 'محمد الصاوي'
    const ogImage = d.og_image || null
    // Served via /icon-dynamic so it's a real fetchable URL (required for Google
    // to index the favicon) instead of an inlined data: URI in every page's HTML.
    const favicon = d.favicon ? '/icon-dynamic' : '/favicon.ico'

    return {
      title,
      description,
      keywords: d.seo_keywords_ar || (DEFAULT_META.keywords as string),
      openGraph: {
        title,
        description,
        siteName,
        locale: 'ar_EG',
        type: 'website',
        ...(ogImage && { images: [{ url: ogImage, width: 1200, height: 630, alt: siteName }] }),
      },
      twitter: {
        card: ogImage ? 'summary_large_image' : 'summary',
        title,
        description,
        ...(ogImage && { images: [ogImage] }),
      },
      // Custom favicon uploaded by admin overrides the default /favicon.ico
      icons: { icon: favicon, shortcut: favicon, apple: favicon },
    }
  } catch {
    return DEFAULT_META
  }
}

interface TrackingConfig {
  pixelId: string
  pixelEnabled: boolean
  gaId: string
  gaEnabled: boolean
}

async function getTrackingConfig(): Promise<TrackingConfig> {
  try {
    const res = await fetch(`${INTERNAL_API}/cms/settings/`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) throw new Error('failed')
    const d = await res.json()
    return {
      pixelId: d.meta_pixel_id || process.env.NEXT_PUBLIC_META_PIXEL_ID || '',
      pixelEnabled: !!d.meta_pixel_enabled,
      gaId: d.google_analytics_id || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '',
      gaEnabled: !!d.google_analytics_enabled,
    }
  } catch {
    return {
      pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || '',
      pixelEnabled: false,
      gaId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '',
      gaEnabled: false,
    }
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { pixelId, pixelEnabled, gaId, gaEnabled } = await getTrackingConfig()

  return (
    <html dir="rtl" lang="ar" suppressHydrationWarning>
      <head>
        {/* Favicon is handled via generateMetadata's `icons` field (custom upload,
            falling back to /favicon.ico in public/) */}
        {/* API domain — open TCP/TLS connection before JS runs */}
        <link rel="dns-prefetch" href="https://mohamedelsawy.com" />
        <link rel="preconnect" href="https://mohamedelsawy.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-surface text-on-surface font-ibm antialiased">
        {pixelEnabled && pixelId && (
          <Suspense fallback={null}>
            <MetaPixel pixelId={pixelId} />
          </Suspense>
        )}
        {gaEnabled && gaId && (
          <Suspense fallback={null}>
            <GoogleAnalytics measurementId={gaId} />
          </Suspense>
        )}
        <QueryProvider>
          <AuthProvider>
            <LanguageProvider>
              {children}
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 3000,
                  style: {
                    fontFamily: 'Cairo, sans-serif',
                    fontSize: '14px',
                  },
                  success: { style: { background: '#1B5E20', color: '#fff' } },
                  error: { style: { background: '#B71C1C', color: '#fff' } },
                }}
              />
            </LanguageProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
