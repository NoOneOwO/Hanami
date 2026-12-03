/**
 * Motion tokens. Every hand-written curve and spring in the app comes from
 * here so the site keeps one motion language instead of drifting per feature.
 */
export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]
export const EASE_IN_OUT: [number, number, number, number] = [0.77, 0, 0.175, 1]
export const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1]

/** Springs: snappy for UI state, softer for surfaces that scale in. */
export const SPRING_SNAP = { type: 'spring' as const, stiffness: 420, damping: 34 }
export const SPRING_SOFT = { type: 'spring' as const, duration: 0.45, bounce: 0.16 }
export const SPRING_PANEL = { type: 'spring' as const, duration: 0.4, bounce: 0.12 }

/** Reveal a surface: never scale(0) — things appear from something. */
export const panelVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 14 },
  shown: { opacity: 1, scale: 1, y: 0 },
}

export const listVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } },
}

export const rowVariants = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT } },
}
