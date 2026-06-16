'use client'
import { useEffect, useRef, useState } from 'react'

/** Returns true for a brief moment whenever `count` increases, so the cart icon can "bump". */
export function useCartBump(count: number) {
  const [bump, setBump] = useState(false)
  const prevCount = useRef(count)

  useEffect(() => {
    if (count > prevCount.current) {
      setBump(true)
      const timer = setTimeout(() => setBump(false), 500)
      prevCount.current = count
      return () => clearTimeout(timer)
    }
    prevCount.current = count
  }, [count])

  return bump
}
