'use client'
import { useEffect } from 'react'
import ErrorState from '@/components/store/ErrorState'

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

export default function StoreError({ error, reset }: { error: Error & { digest?: string }, reset: () => void }) {
  useEffect(() => {
    if (isStaleChunkError(error)) {
      window.location.reload()
    } else {
      console.error(error)
    }
  }, [error])

  return (
    <ErrorState
      code="500"
      titleAr="حدث خطأ ما"
      titleEn="Something Went Wrong"
      messageAr="نعتذر عن هذا الخلل. حاول إعادة تحميل الصفحة، وإذا استمرت المشكلة تواصل معنا."
      messageEn="We're sorry, something went wrong on our end. Please try again, and contact us if the problem continues."
      onRetry={reset}
    />
  )
}
