import { useId } from 'react'
import type { TreeVariant } from '../types'

/** Hand-drawn SVG trees in a soft cherry-blossom garden palette. */
export function TreeShape({ variant, seed = 0.5 }: { variant: TreeVariant; seed?: number }) {
  const gid = useId().replace(/:/g, '')
  const canopy = `c-${gid}`
  const trunk = `t-${gid}`
  const sage = `s-${gid}`
  const deep = `d-${gid}`
  const pale = seed > 0.6

  const defs = (
    <defs>
      <linearGradient id={canopy} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0%" stopColor={pale ? '#fdeef2' : '#fbdde6'} />
        <stop offset="52%" stopColor={pale ? '#f8cdd8' : '#f4bccc'} />
        <stop offset="100%" stopColor={pale ? '#efb2c3' : '#e7a0b5'} />
      </linearGradient>
      <linearGradient id={sage} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0%" stopColor="#e2eed6" />
        <stop offset="55%" stopColor="#c2d7b2" />
        <stop offset="100%" stopColor="#9fbb8f" />
      </linearGradient>
      <linearGradient id={deep} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0%" stopColor="#b9cfaa" />
        <stop offset="55%" stopColor="#93b184" />
        <stop offset="100%" stopColor="#6f8d64" />
      </linearGradient>
      <linearGradient id={trunk} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#9a7a63" />
        <stop offset="48%" stopColor="#7a5b48" />
        <stop offset="100%" stopColor="#5a4235" />
      </linearGradient>
    </defs>
  )

  const viewBox = '0 0 100 150'

  if (variant === 'sapling') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        {defs}
        <path d="M50 148C49 124 50 104 50 90" stroke="#7a5b48" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M50 120c-16-3-24-13-23-24 13-1 22 8 23 24z" fill={`url(#${sage})`} opacity="0.95" />
        <path d="M50 110c15-4 22-14 20-25-12 0-20 10-20 25z" fill={`url(#${canopy})`} />
        <circle cx="50" cy="88" r="7.6" fill={`url(#${canopy})`} />
        <circle cx="43" cy="92" r="4.6" fill={`url(#${canopy})`} opacity="0.9" />
        <circle cx="57" cy="93" r="4.2" fill={`url(#${sage})`} opacity="0.85" />
        <circle cx="50" cy="83" r="1.7" fill="#fff7f9" opacity="0.95" />
        <circle cx="62" cy="86" r="1.4" fill="#fbe4e9" opacity="0.9" />
      </svg>
    )
  }

  if (variant === 'grass') {
    // Grass patches use a wide, low viewBox (see ForestScene sizing).
    return (
      <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
        {defs}
        {Array.from({ length: 14 }, (_, i) => {
          const x = 12 + i * 10 + ((seed * 7 + i * 3) % 4)
          const h = 34 + ((i * 13 + seed * 30) % 34)
          const lean = (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 3)
          return (
            <path
              key={i}
              d={`M${x} 90c-2-${h * 0.5}-${lean * 0.4}-${h * 0.8}-${lean} -${h}`}
              stroke={i % 3 === 0 ? '#8fae7a' : i % 3 === 1 ? '#a8c48f' : '#c3d9a9'}
              strokeWidth={2.4}
              strokeLinecap="round"
              fill="none"
              opacity={0.9}
            />
          )
        })}
        <ellipse cx="80" cy="88" rx="70" ry="6" fill="#b9d19d" opacity="0.5" />
        {[30, 96, 132].map((cx, i) => (
          <circle key={cx} cx={cx} cy={70 + i * 4} r={2.4} fill={i === 1 ? '#f7c9d6' : '#fdf1de'} opacity="0.9" />
        ))}
      </svg>
    )
  }

  if (variant === 'mythical') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`m-${gid}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#4d3b6b" />
            <stop offset="46%" stopColor="#33285a" />
            <stop offset="76%" stopColor="#22344f" />
            <stop offset="100%" stopColor="#1d3a3a" />
          </radialGradient>
          <linearGradient id={`mt-${gid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3a2d43" />
            <stop offset="50%" stopColor="#54406b" />
            <stop offset="100%" stopColor="#2b2338" />
          </linearGradient>
        </defs>
        {/* unusual, twisting trunk */}
        <path
          d="M52 150c4-18-6-26 2-40 7-12-4-20 2-30"
          stroke={`url(#mt-${gid})`}
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M56 108c-10-8-16-18-20-28M58 92c9-6 15-15 19-24M54 76c-6-6-8-12-9-20"
          stroke={`url(#mt-${gid})`}
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        {/* dark multicoloured canopy */}
        <circle cx="50" cy="52" r="30" fill={`url(#m-${gid})`} />
        <circle cx="27" cy="64" r="19" fill="#2b3f5e" opacity="0.95" />
        <circle cx="74" cy="60" r="20" fill="#263f42" opacity="0.95" />
        <circle cx="50" cy="30" r="17" fill="#54406b" opacity="0.92" />
        <circle cx="63" cy="42" r="11" fill="#7a4b7f" opacity="0.55" />
        <circle cx="38" cy="48" r="9" fill="#3d5a63" opacity="0.6" />
        {/* magical particles */}
        {Array.from({ length: 9 }, (_, i) => (
          <circle
            key={i}
            cx={22 + ((i * 19 + seed * 30) % 60)}
            cy={26 + ((i * 23 + seed * 40) % 62)}
            r={i % 3 === 0 ? 1.9 : 1.3}
            fill={i % 3 === 0 ? '#f2d6ff' : i % 3 === 1 ? '#bfe6ff' : '#ffd9f0'}
            opacity={0.75}
          />
        ))}
        <ellipse cx="50" cy="148" rx="26" ry="3.4" fill="#4a3d5e" opacity="0.22" />
      </svg>
    )
  }

  if (variant === 'pine') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        {defs}
        <rect x="46.5" y="112" width="7" height="36" rx="2.5" fill={`url(#${trunk})`} />
        <path d="M50 18 24 70h52L50 18z" fill={`url(#${deep})`} />
        <path d="M50 48 20 103h60L50 48z" fill={`url(#${sage})`} />
        <path d="M50 80 16 130h68L50 80z" fill={`url(#${deep})`} opacity="0.94" />
        <path d="M50 18 24 70h26V18z" fill="#e8f2dd" opacity="0.35" />
        <circle cx="60" cy="62" r="1.6" fill="#f8d3dd" opacity="0.9" />
        <circle cx="38" cy="94" r="1.4" fill="#fbe4e9" opacity="0.85" />
      </svg>
    )
  }

  if (variant === 'blossom') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        {defs}
        <path d="M47 148c2-24 1-40 3-58h5c2 20 1 34 3 58z" fill={`url(#${trunk})`} />
        <path
          d="M52 106c-9-6-16-8-22-8M52 98c8-5 13-8 18-10"
          stroke="#6b4e3d"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="50" cy="60" r="28" fill={`url(#${canopy})`} />
        <circle cx="29" cy="75" r="18" fill={`url(#${canopy})`} />
        <circle cx="71" cy="74" r="18" fill={`url(#${canopy})`} opacity="0.96" />
        <circle cx="43" cy="42" r="12" fill="#fff2f5" opacity="0.55" />
        {[0.15, 0.35, 0.55, 0.75, 0.9].map((_, i) => (
          <circle
            key={i}
            cx={26 + ((i * 17 + seed * 20) % 50)}
            cy={44 + ((i * 13 + seed * 30) % 42)}
            r="1.9"
            fill="#fff8fa"
            opacity="0.85"
          />
        ))}
        <ellipse cx="78" cy="56" rx="6" ry="2.6" fill="#b9cfa9" opacity="0.85" transform="rotate(-18 78 56)" />
      </svg>
    )
  }

  if (variant === 'willow') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        {defs}
        <path d="M46.5 148c1.5-22 1-38 2.5-52h6c1.5 16 1 32 3 52z" fill={`url(#${trunk})`} />
        <ellipse cx="50" cy="58" rx="31" ry="24" fill={`url(#${canopy})`} />
        {[20, 30, 40, 50, 60, 70, 80].map((x, i) => (
          <path
            key={x}
            d={`M${x} ${60 + (i % 2) * 4}c-3 16-4 26 ${i % 2 === 0 ? -1 : 1} 40`}
            stroke={i % 3 === 0 ? '#e7a0b5' : '#f3bccc'}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
        ))}
        <ellipse cx="40" cy="46" rx="9" ry="6" fill="#fff5f8" opacity="0.5" />
      </svg>
    )
  }

  if (variant === 'birch') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        {defs}
        <path d="M47.5 148c1-26 .5-42 2-62h6c1 20 1 38 2.5 62z" fill="#efe6da" />
        <path d="M48 128h7M51 112h5M47.5 96h6M50 82h5" stroke="#8a7462" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M53 92c-6-5-10-7-15-8M53 84c6-5 10-7 14-8" stroke="#cfc2b2" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="50" cy="52" rx="26" ry="24" fill={`url(#${sage})`} />
        <ellipse cx="32" cy="66" rx="14" ry="12" fill={`url(#${sage})`} opacity="0.93" />
        <ellipse cx="68" cy="64" rx="13" ry="12" fill={`url(#${sage})`} opacity="0.93" />
        <ellipse cx="44" cy="40" rx="8" ry="5" fill="#f3f9ea" opacity="0.55" />
        <circle cx="62" cy="56" r="1.8" fill="#f8d3dd" />
        <circle cx="38" cy="48" r="1.6" fill="#fbe4e9" />
      </svg>
    )
  }

  if (variant === 'redwood') {
    return (
      <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
        {defs}
        <path d="M45 150c2-20 2-34 5-52h2c3 18 2 32 4 52z" fill={`url(#${trunk})`} />
        <path d="M50 6 30 52h40L50 6z" fill={`url(#${deep})`} />
        <path d="M50 26 26 78h48L50 26z" fill={`url(#${sage})`} />
        <path d="M50 52 23 108h54L50 52z" fill={`url(#${deep})`} />
        <path d="M50 84 27 126h46L50 84z" fill={`url(#${sage})`} />
        <path d="M50 6 30 52h20V6z" fill="#eef5e3" opacity="0.3" />
        <circle cx="64" cy="70" r="1.8" fill="#f8d3dd" opacity="0.9" />
        <circle cx="36" cy="100" r="1.5" fill="#fbe4e9" opacity="0.85" />
      </svg>
    )
  }

  // round oak (default) — a young cherry
  return (
    <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
      {defs}
      <path d="M46 148c2-22 1-36 3-52h6c2 16 1 30 3 52z" fill={`url(#${trunk})`} />
      <path
        d="M52 104c-7-6-13-9-19-10M52 96c7-6 13-9 18-11"
        stroke="#6b4e3d"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="50" cy="62" r="25" fill={`url(#${canopy})`} />
      <circle cx="31" cy="75" r="17" fill={`url(#${canopy})`} />
      <circle cx="70" cy="73" r="18" fill={`url(#${canopy})`} opacity="0.97" />
      <circle cx="56" cy="46" r="14" fill="#fff4f7" opacity="0.42" />
      <ellipse cx="82" cy="66" rx="6" ry="2.4" fill="#b9cfa9" opacity="0.8" transform="rotate(20 82 66)" />
    </svg>
  )
}
