import { useId, useMemo, type CSSProperties } from 'react'
import { useStore } from '../store/AppStore'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const PETAL_TINTS = ['#f9d4dd', '#f4bfcc', '#fce6e9', '#f6cbd2', '#f2b3c2']

interface Petal {
  left: number
  size: number
  duration: number
  delay: number
  drift: number
  opacity: number
  tint: string
}

interface Mote {
  top: number
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
}

/** A hand-drawn cherry branch, cropped into a corner. */
function BlossomBranch({ dense = false }: { dense?: boolean }) {
  const id = useId().replace(/:/g, '')
  const bloom = `bloom-${id}`
  const wood = `wood-${id}`

  const clusters = [
    [96, 44, 15],
    [150, 62, 12],
    [206, 88, 16],
    [128, 96, 11],
    [176, 120, 13],
    [232, 132, 10],
    [64, 22, 11],
    [258, 104, 9],
    [112, 72, 8],
    [200, 56, 8],
    [268, 148, 8],
    [148, 148, 8],
  ]

  return (
    <svg viewBox="0 0 420 320" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={wood} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8a6a58" />
          <stop offset="60%" stopColor="#6f5142" />
          <stop offset="100%" stopColor="#563d33" />
        </linearGradient>
        <radialGradient id={bloom} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#fff4f6" />
          <stop offset="48%" stopColor="#fbdde5" />
          <stop offset="100%" stopColor="#f0b8c7" />
        </radialGradient>
      </defs>

      <g fill="none" stroke={`url(#${wood})`} strokeLinecap="round">
        <path d="M-20 10C60 30 118 48 176 82c44 26 72 58 118 72" strokeWidth="10" />
        <path d="M116 48c6 34 2 58 22 92" strokeWidth="4.2" />
        <path d="M180 84c-12 32-6 58 8 88" strokeWidth="3.6" />
        <path d="M236 122c14 16 26 30 38 52" strokeWidth="3" />
        <path d="M64 28c-4 24-2 40 8 58" strokeWidth="3" />
      </g>

      <g>
        {clusters.map(([cx, cy, r], i) => (
          <g key={i} style={{ transformOrigin: `${cx}px ${cy}px` }} className="leaf-shiver">
            <circle cx={cx} cy={cy} r={r} fill={`url(#${bloom})`} opacity="0.95" />
            {dense && (
              <circle cx={cx + r * 0.7} cy={cy + r * 0.4} r={r * 0.72} fill={`url(#${bloom})`} opacity="0.85" />
            )}
            <circle cx={cx - r * 0.45} cy={cy - r * 0.35} r={r * 0.28} fill="#fff7f8" opacity="0.8" />
          </g>
        ))}
        {[
          [126, 100, 18],
          [196, 108, 24],
          [86, 62, -20],
          [242, 78, 12],
          [158, 74, 40],
        ].map(([x, y, rot], i) => (
          <ellipse
            key={`leaf-${i}`}
            cx={x}
            cy={y}
            rx="9"
            ry="4.2"
            fill={i % 2 === 0 ? '#b9cfa9' : '#a8c39a'}
            opacity="0.9"
            transform={`rotate(${rot} ${x} ${y})`}
          />
        ))}
      </g>
    </svg>
  )
}

function Butterfly({ alt = false }: { alt?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute left-0 ${
        alt ? 'butterfly butterfly-alt top-[54%]' : 'butterfly top-[26%]'
      }`}
    >
      <svg viewBox="0 0 34 26" width="26" height="20" aria-hidden>
        <g className="butterfly-wing">
          <path d="M17 13C10 3 2 2 3 9c.8 5 8 6 14 4z" fill="#f4c3ce" opacity="0.9" />
          <path d="M17 13c7-10 15-11 14-4-.8 5-8 6-14 4z" fill="#f6cfd7" opacity="0.85" />
          <path d="M16.6 14c-5 2-9 6-7 9 2 2.4 6-1 7-9z" fill="#f0b6c4" opacity="0.8" />
          <path d="M17.4 14c5 2 9 6 7 9-2 2.4-6-1-7-9z" fill="#f3c2cd" opacity="0.75" />
        </g>
        <rect x="16.7" y="9" width="1.2" height="9" rx="0.6" fill="#8a6a58" />
      </svg>
    </div>
  )
}

function SleepingRabbit() {
  return (
    <svg viewBox="0 0 90 64" width="84" height="60" aria-hidden className="breathe">
      <ellipse cx="45" cy="55" rx="30" ry="6" fill="#cdb8a4" opacity="0.25" />
      <ellipse cx="46" cy="40" rx="24" ry="17" fill="#fdf6f0" />
      <ellipse cx="30" cy="44" rx="9" ry="9" fill="#fbf1ea" />
      <ellipse cx="28" cy="22" rx="5.5" ry="15" fill="#f8eee7" transform="rotate(-14 28 22)" />
      <ellipse cx="28" cy="23" rx="2.8" ry="10" fill="#f3cfd4" transform="rotate(-14 28 23)" />
      <ellipse cx="43" cy="20" rx="5" ry="14" fill="#f8eee7" transform="rotate(8 43 20)" />
      <ellipse cx="43" cy="21" rx="2.4" ry="9" fill="#f3cfd4" transform="rotate(8 43 21)" />
      <path d="M22 38c2 3 5 3 7 0" stroke="#8a6a58" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.7" />
      <circle cx="35" cy="37" r="1.1" fill="#7d5d49" opacity="0.5" />
      <path d="M60 30c8 2 15 6 20 4" stroke="#f4d3a8" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5" />
      <ellipse cx="60" cy="42" rx="9" ry="7" fill="#fbf1ea" />
    </svg>
  )
}

export function SpringGarden() {
  const { state } = useStore()
  const calm = state.settings.reducedMotion
  const ambient = state.settings.particles && !calm

  const petals = useMemo<Petal[]>(() => {
    const rand = seeded(20261121)
    return Array.from({ length: 22 }, () => ({
      left: rand() * 100,
      size: 6 + rand() * 8,
      duration: 24 + rand() * 26,
      delay: -rand() * 44,
      drift: -70 + rand() * 170,
      opacity: 0.3 + rand() * 0.38,
      tint: PETAL_TINTS[Math.floor(rand() * PETAL_TINTS.length)],
    }))
  }, [])

  const pollen = useMemo<Mote[]>(() => {
    const rand = seeded(77123)
    return Array.from({ length: 14 }, () => ({
      top: 14 + rand() * 78,
      left: rand() * 100,
      size: 2 + rand() * 3,
      duration: 24 + rand() * 30,
      delay: -rand() * 24,
      opacity: 0.14 + rand() * 0.26,
    }))
  }, [])

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#fbf4ec]"
    >
      {/* Warm base wash: ivory, with soft blush and sage glows */}
      <div className="absolute inset-0 bg-[#fdf7ee]" />
      <div className="absolute inset-0 bg-[radial-gradient(90%_72%_at_16%_4%,rgba(250,226,231,0.85),transparent_64%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(85%_65%_at_86%_28%,rgba(255,243,219,0.8),transparent_62%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(75%_60%_at_52%_64%,rgba(251,235,231,0.75),transparent_68%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[46vh] bg-[radial-gradient(ellipse_at_bottom,rgba(212,227,199,0.62),transparent_74%)]" />

      {/* Sunlight filtering from above */}
      <div
        className="sun-breathe absolute -right-24 -top-32 h-[70vh] w-[70vh] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,246,216,0.75) 0%, rgba(255,238,214,0.35) 42%, transparent 70%)',
          filter: 'blur(18px)',
        }}
      />
      <div className="absolute right-0 top-0 hidden h-[62vh] w-[52vw] opacity-[0.35] sm:block">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="sun-breathe absolute top-0 h-full w-[72px] origin-top"
            style={{
              right: `${8 + i * 13}%`,
              background: 'linear-gradient(180deg, rgba(255,241,205,0.7), transparent 82%)',
              transform: `rotate(${14 + i * 4}deg)`,
              filter: 'blur(22px)',
              animationDelay: `-${i * 7}s`,
              opacity: 0.7 - i * 0.14,
            }}
          />
        ))}
      </div>

      {/* Slow clouds */}
      <div
        className="cloud-drift absolute -left-[12%] top-[16%] h-[220px] w-[58vw] rounded-full opacity-60"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.85), transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
      <div
        className="cloud-drift absolute right-[-16%] top-[38%] h-[260px] w-[48vw] rounded-full opacity-45"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,252,246,0.9), transparent 72%)',
          filter: 'blur(52px)',
          animationDuration: '86s',
          animationDirection: 'reverse',
        }}
      />

      {/* Branch, top-left */}
      <div className="spring-branch absolute -left-16 -top-12 w-[280px] opacity-80 sm:-left-14 sm:w-[330px] lg:left-[120px] lg:-top-24 lg:w-[340px] lg:opacity-45">
        <BlossomBranch dense />
      </div>

      {/* Branch, bottom-right */}
      <div className="spring-branch spring-branch--right absolute -bottom-10 -right-10 w-[300px] rotate-180 opacity-85 sm:w-[380px] lg:w-[460px]">
        <BlossomBranch />
      </div>

      {/* A small rabbit resting in the garden corner */}
      <div className="absolute bottom-3 right-6 hidden opacity-70 lg:block">
        <SleepingRabbit />
      </div>

      {/* Butterflies — rare, low opacity, never interactive */}
      {ambient && (
        <>
          <Butterfly />
          <Butterfly alt />
        </>
      )}

      {/* Falling petals */}
      {ambient && (
        <div className="absolute inset-0">
          {petals.map((p, i) => (
            <span
              key={i}
              className="petal"
              style={
                {
                  left: `${p.left}%`,
                  width: p.size,
                  height: p.size * 0.78,
                  opacity: p.opacity,
                  background: `linear-gradient(160deg, #fff5f7, ${p.tint})`,
                  '--fall-dur': `${p.duration}s`,
                  '--fall-delay': `${p.delay}s`,
                  '--petal-drift': `${p.drift}px`,
                  '--petal-opacity': p.opacity,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Floating pollen */}
      {ambient && (
        <div className="absolute inset-0">
          {pollen.map((m, i) => (
            <span
              key={i}
              className="pollen"
              style={
                {
                  top: `${m.top}%`,
                  left: `${m.left}%`,
                  width: m.size,
                  height: m.size,
                  opacity: m.opacity,
                  '--drift-dur': `${m.duration}s`,
                  '--drift-delay': `${m.delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Paper grain */}
      <div className="absolute inset-0 opacity-[0.5] [background-image:radial-gradient(rgba(146,112,104,0.07)_1px,transparent_1px)] [background-size:34px_34px]" />
    </div>
  )
}
