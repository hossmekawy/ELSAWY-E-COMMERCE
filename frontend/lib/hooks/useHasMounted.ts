'use client'
import { useEffect, useState } from 'react'

/**
 * Returns `false` on the server and during the first client render, then `true`
 * after the component mounts. Use this to gate any value that comes from
 * client-only persisted state (e.g. the localStorage-backed cart store) so the
 * server HTML matches the first client render and React doesn't throw a
 * hydration mismatch (#418/#423). The real value is shown right after mount.
 */
export function useHasMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}
