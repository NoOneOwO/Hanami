import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Tree } from '../types'
import { TreeShape } from './TreeShape'
import { cx } from '../lib/utils'
import { speciesInfo } from '../lib/species'
import { useStore } from '../store/AppStore'

/**
 * The wood, seen from above and slightly to the side.
 *
 * The camera sits high on a diagonal: the ground is a plane receding to a low
 * horizon, trees are placed with a perspective projection (near rows spread
 * wider apart and grow), and everything is sorted back to front by its ground
 * line. Distance adds haze instead of a hard cut, so the wood fades instead of
 * stopping.
 */
export function Landscape({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        'relative w-full overflow-hidden rounded-3xl border border-[rgba(146,160,120,0.3)]',
        className,
      )}
      style={{
        background:
          'linear-gradient(180deg, #fdf8ef 0%, #fdf2ec 14%, #f9e9e6 24%, #eef0d6 31%, #dce9c6 48%, #c9dcab 74%, #b3cd97 100%)',
      }}
    >
      {/* sky warmth, kept low so the ground reads as the subject */}
      <div
        className="pointer-events-none absolute -right-[6%] -top-[30%] h-[52%] w-[54%] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,247,214,0.95), rgba(255,241,214,0.28) 52%, transparent 72%)',
          filter: 'blur(14px)',
        }}
      />
      <div
        className="sun-breathe pointer-events-none absolute right-[15%] top-[4%] h-16 w-16 rounded-full opacity-90 sm:h-20 sm:w-20"
        style={{
          background: 'radial-gradient(circle at 42% 40%, #fffdf4, #fff0cf 58%, rgba(255,236,198,0))',
        }}
      />
      <div
        className="cloud-drift pointer-events-none absolute left-[2%] top-[3%] h-12 w-[42%] rounded-full opacity-60"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.95), transparent 72%)',
          filter: 'blur(18px)',
        }}
      />

      {/* far ridge along a low horizon */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-[68%] w-full"
        viewBox="0 0 1200 160"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d="M0 112C170 74 300 96 440 84c150-13 240-38 390-28 150 10 260 38 410 20v88H0z" fill="#dcd6c2" opacity="0.45" />
        <path d="M0 136c190-30 320 4 470-10 160-16 260-24 400-6 120 16 220 16 330 2v38H0z" fill="#cfdbb6" opacity="0.8" />
      </svg>

      {/* the distant wood, a thin silhouette on the horizon */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-[66.5%] h-10 w-full opacity-40"
        viewBox="0 0 1200 70"
        preserveAspectRatio="none"
        aria-hidden
        style={{ filter: 'blur(0.7px)' }}
      >
        {Array.from({ length: 54 }, (_, i) => {
          const x = 6 + i * 22 + ((i * 37) % 9)
          const h = 16 + ((i * 53) % 28)
          const w = 6 + ((i * 17) % 4)
          return (
            <g key={i} fill={i % 3 === 0 ? '#aebfa0' : '#bccdad'}>
              <rect x={x - 0.7} y={70 - h * 0.18} width="1.4" height={h * 0.18} />
              <path d={`M${x} ${70 - h} L${x - w} ${70 - h * 0.16} H${x + w} Z`} />
            </g>
          )
        })}
      </svg>

      {/* haze where the wood meets the sky */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[62%] h-16"
        style={{ background: 'linear-gradient(180deg, rgba(255,250,244,0.7), transparent)' }}
      />

      {/* the floor, receding: bands get taller towards the viewer */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[30%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(222,235,200,0.95) 0%, #d5e4bd 18%, #c8dcab 55%, #b6cd97 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[30%] opacity-25"
        style={{
          background:
            'repeating-linear-gradient(180deg, transparent 0 18px, rgba(112,142,92,0.18) 18px 19px, transparent 19px 44px, rgba(112,142,92,0.14) 44px 45px, transparent 45px 80px)',
          maskImage: 'linear-gradient(180deg, transparent, black 30%)',
          WebkitMaskImage: 'linear-gradient(180deg, transparent, black 30%)',
        }}
      />

      {/* a pond tucked into the middle distance */}
      <div
        className="pointer-events-none absolute bottom-[34%] left-[12%] h-[7%] w-[21%] rounded-[50%]"
        style={{
          background:
            'radial-gradient(ellipse at 40% 26%, rgba(244,251,247,0.95), rgba(198,222,214,0.92) 62%, rgba(174,203,196,0.88))',
        }}
      />
      <div className="pointer-events-none absolute bottom-[38%] left-[17%] h-[2px] w-[8%] rounded-full bg-[#fdfbf6]/80 blur-[1px]" />

      {/* the trail: wide at your feet, thinning to a thread at the horizon */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[30%] h-[70%] w-full"
        viewBox="0 0 1200 420"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          d="M582 420c14-52 40-74 62-104 26-36 34-58 20-82 30 22 34 50 12 82-28 40-52 62-58 104z"
          fill="#f6efd8"
          opacity="0.55"
        />
        <path
          d="M596 420c10-48 34-68 54-96 22-32 30-52 18-74 24 20 26 44 8 72-24 36-44 56-50 98z"
          fill="#fffaf0"
          opacity="0.4"
        />
      </svg>

      {children}

      {/* a few tufts right at the viewer's feet */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[16%] w-full"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        aria-hidden
      >
        {[90, 250, 420, 600, 760, 930, 1090].map((x, i) => (
          <g
            key={x}
            stroke={i % 2 ? '#9db888' : '#b3cd9a'}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.65"
          >
            <path d={`M${x} 118c-2-10-6-15-9-19`} fill="none" />
            <path d={`M${x + 4} 118c1-12 5-17 9-21`} fill="none" />
            <path d={`M${x - 4} 118c-5-7-9-9-13-11`} fill="none" />
          </g>
        ))}
        <ellipse cx="160" cy="104" rx="34" ry="12" fill="#c9c8b6" opacity="0.4" />
        <ellipse cx="1050" cy="108" rx="26" ry="10" fill="#c4cdb4" opacity="0.35" />
      </svg>

      {/* one directional light across the whole wood */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(118deg, rgba(255,246,222,0.22) 0%, rgba(255,246,222,0.05) 34%, transparent 58%, rgba(86,108,74,0.16) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 26%, transparent 58%, rgba(120,140,105,0.2) 100%)',
        }}
      />
    </div>
  )
}

/**
 * Perspective projection from the stored (x, depth) pair.
 *
 * Stored x is 0–100 across the wood and y is the ground line: 50 at the far
 * trees, 94 at your feet. Near rows are spread further apart and drawn larger,
 * which is what sells the diagonal, high-angle camera.
 */
function project(tree: Tree) {
  const depth = Math.min(1, Math.max(0, (tree.y - 50) / 44))
  const spread = 0.62 + depth * 0.8
  return {
    depth,
    left: 50 + (tree.x - 50) * spread,
    top: 30 + Math.pow(depth, 1.06) * 68,
  }
}

export function ForestScene({
  trees,
  onSelect,
  selectedId,
  className,
  compact = false,
  emptyHint,
}: {
  trees: Tree[]
  onSelect?: (tree: Tree) => void
  selectedId?: string | null
  className?: string
  compact?: boolean
  emptyHint?: ReactNode
}) {
  const { state } = useStore()
  const calm = state.settings.reducedMotion
  const visible = useMemo(() => [...trees].sort((a, b) => a.y - b.y), [trees])

  return (
    <Landscape className={className}>
      <div className="absolute inset-0">
        {visible.map((tree, index) => {
          const info = speciesInfo(tree.variant)
          const { depth, left, top } = project(tree)
          const haze = 1 - depth
          const base = compact ? 82 : 126
          const height = base * (0.46 + depth * 1.02) * info.size * (0.8 + tree.scale * 0.38)
          const width = height * info.aspect
          const dead = tree.variant === 'dead'
          return (
            <motion.button
              key={tree.id}
              type="button"
              onClick={() => onSelect?.(tree)}
              disabled={!onSelect}
              initial={{ opacity: 0, scaleY: 0.5, y: 10 }}
              animate={{ opacity: 1, scaleY: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 130,
                damping: 16,
                delay: compact ? Math.min(index * 0.02, 0.5) : Math.min(index * 0.02, 1),
              }}
              className={cx(
                'absolute origin-bottom -translate-x-1/2 -translate-y-full rounded-lg transition focus:outline-none',
                onSelect && 'cursor-pointer hover:brightness-105',
                selectedId === tree.id && 'drop-shadow-[0_2px_10px_rgba(227,156,176,0.75)]',
              )}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                height,
                width,
                zIndex: Math.round(tree.y * 10),
                filter: [
                  `drop-shadow(0 ${2 + depth * 5}px ${3 + depth * 5}px rgba(96,80,58,${0.1 + depth * 0.12}))`,
                  `saturate(${1 - haze * 0.22})`,
                  `brightness(${1 + haze * 0.05})`,
                  dead ? '' : `hue-rotate(${(((tree.seed ?? 0.5) - 0.5) * 10).toFixed(1)}deg)`,
                  haze > 0.55 ? `blur(${((haze - 0.55) * 1.4).toFixed(2)}px)` : '',
                ]
                  .filter(Boolean)
                  .join(' '),
              }}
              aria-label={`${tree.title} — ${info.label} (worth ${info.points} points)`}
              title={`${tree.title} · ${info.label} · ${info.points > 0 ? `+${info.points}` : 'no points'}`}
            >
              <div
                className="h-full w-full"
                style={
                  calm
                    ? undefined
                    : {
                        animation: `sway ${9 + (tree.seed ?? 0.5) * 5}s ease-in-out infinite`,
                        animationDelay: `-${(tree.seed ?? 0.5) * 6}s`,
                        transformOrigin: '50% 100%',
                      }
                }
              >
                <TreeShape variant={tree.variant} seed={tree.seed} />
              </div>
            </motion.button>
          )
        })}
      </div>

      {/* petals drifting through the wood */}
      {!calm && (
        <div className="pointer-events-none absolute inset-0">
          {[
            [14, 40],
            [32, 56],
            [52, 36],
            [68, 60],
            [84, 44],
            [44, 70],
          ].map(([left, top], i) => (
            <span
              key={left}
              className="particle"
              style={
                {
                  left: `${left}%`,
                  top: `${top}%`,
                  width: 4,
                  height: 3,
                  opacity: 0.55,
                  borderRadius: '62% 22% 58% 28% / 58% 42% 62% 42%',
                  background: i % 3 === 0 ? 'rgba(238,170,186,0.9)' : 'rgba(250,214,222,0.95)',
                  '--drift-dur': `${16 + i * 4}s`,
                  '--drift-delay': `-${i * 3}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {trees.length === 0 && emptyHint && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          {emptyHint}
        </div>
      )}
    </Landscape>
  )
}
