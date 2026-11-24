import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Tree } from '../types'
import { TreeShape } from './TreeShape'
import { cx } from '../lib/utils'
import { PLANT_LABEL } from '../lib/importance'
import { useStore } from '../store/AppStore'

export function Landscape({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        'relative w-full overflow-hidden rounded-3xl border border-[rgba(146,160,120,0.28)]',
        className,
      )}
      style={{
        background:
          'linear-gradient(180deg, #fdf8ef 0%, #fdf1ee 30%, #fbe9ea 48%, #eef1dc 74%, #dde9cd 100%)',
      }}
    >
      {/* soft sun */}
      <div
        className="pointer-events-none absolute -right-[6%] -top-[24%] h-[60%] w-[46%] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,247,214,0.9), rgba(255,241,214,0.25) 55%, transparent 72%)',
          filter: 'blur(12px)',
        }}
      />

      {/* slow clouds */}
      <div
        className="cloud-drift pointer-events-none absolute left-[6%] top-[12%] h-16 w-[42%] rounded-full opacity-70"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.95), transparent 72%)',
          filter: 'blur(20px)',
        }}
      />
      <div
        className="cloud-drift pointer-events-none absolute left-[44%] top-[26%] h-14 w-[34%] rounded-full opacity-60"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.9), transparent 74%)',
          filter: 'blur(24px)',
          animationDuration: '82s',
          animationDirection: 'reverse',
        }}
      />

      {/* pale morning sun */}
      <div
        className="pointer-events-none absolute left-[58%] top-[13%] h-16 w-16 rounded-full opacity-80 sm:h-20 sm:w-20"
        style={{
          background: 'radial-gradient(circle at 42% 40%, #fffdf2, #fff0cf 62%, rgba(255,236,198,0))',
          filter: 'blur(1px)',
        }}
      />

      {/* distant blossom hills */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-[28%] w-full"
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d="M0 160C170 96 300 128 440 110c150-19 240-56 390-42 150 14 260 54 410 30v122H0z" fill="#e7ddc9" opacity="0.55" />
        <path d="M0 184c190-44 320 4 470-18 160-23 260-34 400-8 120 23 220 24 330 6v56H0z" fill="#d9e3c6" opacity="0.85" />
      </svg>

      {/* distant blossom canopies */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[33%] flex items-end justify-between px-[5%] opacity-45">
        {[58, 40, 70, 36, 52, 44].map((size, i) => (
          <span
            key={i}
            className="rounded-full"
            style={{
              width: size,
              height: size * 0.72,
              background: 'radial-gradient(circle at 38% 30%, #fde7ec, #f3c3d0 70%, #e9aebf)',
              filter: 'blur(0.6px)',
            }}
          />
        ))}
      </div>

      {/* ground */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(214,229,196,0.9), transparent 66%), linear-gradient(180deg, rgba(230,240,214,0) 0%, rgba(226,238,209,0.85) 22%, #d5e3c0 58%, #c6d8ae 100%)',
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] opacity-40 [background-image:radial-gradient(rgba(120,150,100,0.4)_1px,transparent_1px)] [background-size:24px_24px]" />

      {/* a quiet pond */}
      <div
        className="pointer-events-none absolute bottom-[5%] left-[44%] h-[15%] w-[38%] rounded-[50%]"
        style={{
          background:
            'radial-gradient(ellipse at 42% 30%, rgba(232,243,238,0.95), rgba(193,217,208,0.9) 62%, rgba(173,201,194,0.8))',
          filter: 'blur(0.6px)',
        }}
      />
      <div className="pointer-events-none absolute bottom-[14%] left-[52%] h-[3px] w-[12%] rounded-full bg-[#fdfbf6]/70 blur-[1px]" />

      {/* grass tufts and stones */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] w-full"
        viewBox="0 0 1200 160"
        preserveAspectRatio="none"
        aria-hidden
      >
        {[90, 300, 520, 760, 980, 1120].map((x, i) => (
          <g key={x} stroke={i % 2 ? '#a9c191' : '#b7cfa0'} strokeWidth="2" strokeLinecap="round" opacity="0.7">
            <path d={`M${x} 150c-2-10-6-16-9-20`} fill="none" />
            <path d={`M${x + 3} 150c1-12 5-18 9-22`} fill="none" />
            <path d={`M${x - 3} 150c-5-7-9-9-13-11`} fill="none" />
          </g>
        ))}
        <ellipse cx="180" cy="140" rx="34" ry="16" fill="#cfcabc" opacity="0.55" />
        <ellipse cx="215" cy="148" rx="22" ry="11" fill="#ded9ca" opacity="0.6" />
        <ellipse cx="1000" cy="146" rx="28" ry="13" fill="#cdd5c2" opacity="0.5" />
      </svg>

      {children}

      {/* garden mist */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[24%] h-16 opacity-60"
        style={{ background: 'linear-gradient(180deg, transparent, rgba(255,250,244,0.6), transparent)' }}
      />
    </div>
  )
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
          const grass = (tree.kind ?? 'blossom') === 'grass'
          const height = (grass ? (compact ? 26 : 42) : compact ? 64 : 104) * tree.scale
          const width = height * (grass ? 1.75 : 0.68)
          return (
            <motion.button
              key={tree.id}
              type="button"
              onClick={() => onSelect?.(tree)}
              disabled={!onSelect}
              initial={{ opacity: 0, scaleY: 0.15, y: 10 }}
              animate={{ opacity: 1, scaleY: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 120,
                damping: 14,
                delay: compact ? Math.min(index * 0.03, 0.6) : Math.min(index * 0.05, 1.6),
              }}
              className={cx(
                'absolute origin-bottom -translate-x-1/2 -translate-y-full transition focus:outline-none',
                grass && 'pointer-events-auto',
                onSelect && 'cursor-pointer hover:brightness-105',
                selectedId === tree.id && 'drop-shadow-[0_2px_8px_rgba(227,156,176,0.7)]',
              )}
              style={{
                left: `${tree.x}%`,
                top: `${tree.y}%`,
                height,
                width,
                zIndex: Math.round(tree.y),
                filter: `drop-shadow(0 4px 5px rgba(104,84,60,0.18)) brightness(${0.95 + (100 - tree.y) / 900})`,
              }}
              aria-label={`${tree.title} — ${PLANT_LABEL[tree.kind ?? 'blossom']} (importance ${tree.importance ?? 5}/10)`}
              title={tree.title}
            >
              <div
                className="h-full w-full"
                style={
                  calm
                    ? undefined
                    : {
                        animation: `sway ${8 + (tree.seed ?? 0.5) * 5}s ease-in-out infinite`,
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

      {/* drifting petals inside the garden */}
      {!calm && (
        <div className="pointer-events-none absolute inset-0">
          {[
            [14, 30],
            [32, 46],
            [52, 26],
            [68, 52],
            [84, 36],
            [44, 62],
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
                  opacity: 0.6,
                  borderRadius: '62% 22% 58% 28% / 58% 42% 62% 42%',
                  background:
                    i % 3 === 0 ? 'rgba(238,170,186,0.9)' : 'rgba(250,214,222,0.95)',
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
