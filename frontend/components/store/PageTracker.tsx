'use client'
import { Suspense } from 'react'
import { usePageTracker } from '@/lib/hooks/usePageTracker'

function TrackerInner() {
  usePageTracker()
  return null
}

export default function PageTracker() {
  return (
    <Suspense fallback={null}>
      <TrackerInner />
    </Suspense>
  )
}
