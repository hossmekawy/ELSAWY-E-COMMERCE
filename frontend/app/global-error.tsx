'use client'
import { useEffect } from 'react'
import './globals.css'

function isStaleChunkError(error: Error) {
  const msg = error?.message || ''
  const name = error?.name || ''
  return (
    msg.includes('clientModules') ||
    msg.includes('ChunkLoadError') ||
    msg.includes('Loading chunk') ||
    msg.includes('Failed to fetch dynamically imported module') ||
    name === 'ChunkLoadError'
  )
}

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }, reset: () => void }) {
  useEffect(() => {
    if (isStaleChunkError(error)) {
      window.location.reload()
    }
  }, [error])

  return (
    <html dir="rtl" lang="ar">
      <body className="bg-surface text-on-surface font-ibm antialiased">
        <div className="min-h-screen flex items-center justify-center px-4 py-16">
          <div className="max-w-lg w-full text-center">
            <div className="mx-auto mb-6 flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-secondary/10 border border-secondary/20">
              <svg className="w-10 h-10 sm:w-12 sm:h-12 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
              حدث خطأ غير متوقع
              <br />
              <span className="text-base sm:text-lg font-medium text-on-surface-variant">An unexpected error occurred</span>
            </h1>

            <p className="text-on-surface-variant text-sm sm:text-base leading-relaxed mb-8">
              نعتذر عن هذا الخلل. حاول إعادة تحميل الصفحة، وإذا استمرت المشكلة تواصل معنا.
              <br />
              We&apos;re sorry for the inconvenience. Please try again, and contact us if the problem continues.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={reset}
                className="w-full sm:w-auto inline-flex items-center justify-center bg-primary text-white px-6 py-3 rounded font-medium hover:bg-primary/90 transition-colors"
              >
                إعادة المحاولة / Try Again
              </button>
              <a
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center bg-white border border-outline-variant text-on-surface px-6 py-3 rounded font-medium hover:bg-surface-low transition-colors"
              >
                الرئيسية / Home
              </a>
            </div>
          </div>
        </div>
      </body>
    </html>
  )
}
