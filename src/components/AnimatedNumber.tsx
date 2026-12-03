import { useEffect } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { EASE_OUT } from '../lib/motion'
import { useStore } from '../store/AppStore'

/**
 * Score numbers tick up to their value instead of snapping. This is feedback,
 * not decoration: it shows the number changing rather than swapping.
 */
export function AnimatedNumber({
  value,
  className,
  prefix = '',
  suffix = '',
}: {
  value: number
  className?: string
  prefix?: string
  suffix?: string
}) {
  const { state } = useStore()
  const reduce = useReducedMotion() || state.settings.reducedMotion
  const motionValue = useMotionValue(reduce ? value : 0)
  const text = useTransform(motionValue, (current) => `${prefix}${Math.round(current).toLocaleString()}${suffix}`)

  useEffect(() => {
    if (reduce) {
      motionValue.set(value)
      return
    }
    const controls = animate(motionValue, value, { duration: 0.85, ease: EASE_OUT })
    return () => controls.stop()
  }, [value, reduce, motionValue])

  return <motion.span className={className}>{text}</motion.span>
}
