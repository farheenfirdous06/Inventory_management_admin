import { useEffect, useState } from 'react'

export function useCountUp(target, duration = 520) {
  const [displayValue, setDisplayValue] = useState(target)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced || !Number.isFinite(target)) {
      const id = requestAnimationFrame(() => setDisplayValue(target))
      return () => cancelAnimationFrame(id)
    }

    let rafId = null
    let startTime = null
    const startValue = 0

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp
      const elapsed = timestamp - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(startValue + (target - startValue) * eased)
      setDisplayValue(current)
      if (progress < 1) {
        rafId = requestAnimationFrame(step)
      }
    }

    rafId = requestAnimationFrame(step)
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [target, duration])

  return displayValue
}
