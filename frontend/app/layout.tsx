import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth/AuthContext'
import { LanguageProvider } from '@/lib/i18n/LanguageContext'
import { QueryProvider } from '@/lib/QueryProvider'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: 'مجموعة الصاوي - ماكينات الخياطة والتطريز والقص',
  description: 'متخصصون في بيع وصيانة ماكينات الخياطة الصناعية والتطريز والقص وقطع الغيار',
  keywords: 'ماكينات خياطة، ماكينات تطريز، ماكينات قص، قطع غيار، مجموعة الصاوي',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html dir="rtl" lang="ar" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-background font-cairo antialiased">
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
