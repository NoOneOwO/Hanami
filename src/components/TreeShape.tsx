import { useId } from 'react'
import type { TreeVariant } from '../types'
import { SPECIES } from '../lib/species'

/**
 * The sprite engine.
 *
 * Every plant is drawn as a flat-shaded billboard seen from a shallow diagonal:
 * leaf planes are angular, seed-jittered facets rather than spheres, the light
 * always comes from the upper left, each crown turns darker towards the ground
 * and every plant casts a shadow onto the floor. No gradients, no blobs — that
 * is what keeps a wood of these readable at any size.
 */

interface Tones {
  light: string
  mid: string
  deep: string
  rim: string
  bark: string
  barkLit: string
}

const PALETTE: Record<TreeVariant, Tones> = {
  grass: { light: '#a6d077', mid: '#6f9f4c', deep: '#456e33', rim: '#2f5028', bark: '#6b8a4a', barkLit: '#8aa963' },
  sapling: { light: '#b2d685', mid: '#7cad55', deep: '#527f39', rim: '#3b5f2a', bark: '#8a6a4c', barkLit: '#a98662' },
  round: { light: '#a3d17c', mid: '#6ea84f', deep: '#46773a', rim: '#2f5530', bark: '#7d6047', barkLit: '#9c7c5d' },
  birch: { light: '#d5e39a', mid: '#a8c268', deep: '#789340', rim: '#56702f', bark: '#efeadf', barkLit: '#fffdf6' },
  maple: { light: '#f0b057', mid: '#cd7b32', deep: '#93491c', rim: '#6b3413', bark: '#6f4c3a', barkLit: '#8f6851' },
  oak: { light: '#98c273', mid: '#628f48', deep: '#3c6232', rim: '#284a28', bark: '#6b5340', barkLit: '#8a6f57' },
  blossom: { light: '#fbd0dc', mid: '#ec93ac', deep: '#bd5674', rim: '#8e3a58', bark: '#6d4a44', barkLit: '#8d655c' },
  willow: { light: '#cfe08e', mid: '#a3bf5f', deep: '#718c3a', rim: '#4f6929', bark: '#7a6247', barkLit: '#96795a' },
  bamboo: { light: '#c3dd85', mid: '#8fb457', deep: '#5d7d33', rim: '#41592a', bark: '#a3b86a', barkLit: '#c3d68b' },
  pine: { light: '#7cab72', mid: '#477a55', deep: '#2a5038', rim: '#1a382a', bark: '#5f4a3a', barkLit: '#7c6249' },
  cedar: { light: '#6c9c80', mid: '#3c6c5c', deep: '#22473f', rim: '#153029', bark: '#5a4436', barkLit: '#755a47' },
  redwood: { light: '#7fa885', mid: '#4a7759', deep: '#2c4f3d', rim: '#1b332a', bark: '#8a4f37', barkLit: '#a96a4a' },
  mythical: { light: '#c9b6f2', mid: '#9a7fd8', deep: '#6a4fa8', rim: '#46327a', bark: '#6a5a86', barkLit: '#8b7aa8' },
  dead: { light: '#9a8f84', mid: '#6b6159', deep: '#453e39', rim: '#2b2624', bark: '#5c5148', barkLit: '#7a6c60' },
}

/** Small deterministic generator: the same seed always draws the same tree. */
function rng(seed: number) {
  let s = Math.floor(seed * 99991) + 13
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** An angular, uneven leaf plane — the basic unit of every crown. */
function facet(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rand: () => number,
  sides = 7,
  jitter = 0.22,
) {
  const points: string[] = []
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2 + (rand() - 0.5) * 0.24
    const k = 1 - jitter / 2 + rand() * jitter
    points.push(`${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`)
  }
  return `M${points.join('L')}Z`
}

/**
 * One continuous crown outline with scalloped lobes, then flat light and shade
 * planes clipped inside it. A tree silhouette reads at any size; a pile of
 * circles never does.
 */
function Crown({
  id,
  cx,
  cy,
  rx,
  ry,
  pal,
  rand,
  lobes = 9,
  squash = 1,
  notch = 0.2,
  holes = 1,
  point = 0,
}: {
  id: string
  cx: number
  cy: number
  rx: number
  ry: number
  pal: Tones
  rand: () => number
  lobes?: number
  squash?: number
  /** How deeply the wedge between two leaf clusters cuts in. */
  notch?: number
  /** How many branch gaps are torn through the lower canopy. */
  holes?: number
  /** Lifts the top clusters into a point (birch, mythical). */
  point?: number
}) {
  const ry2 = ry * squash
  // Three vertices per lobe: two leaf clusters, then a deep inward notch.
  // The notch is what stops a crown reading as a soft oval; the clusters
  // keep it leafy. The top clusters can be lifted for pointed species.
  const vertices = lobes * 3
  let d = ''
  for (let i = 0; i < vertices; i += 1) {
    const a = (i / vertices) * Math.PI * 2 - Math.PI / 2
    const isNotch = i % 3 === 2
    const wobble = 0.82 + rand() * 0.3
    // Not every notch is the same depth — a few cut deep, the rest are chip.
    let k = (isNotch ? 1 - notch * (0.75 + rand() * 0.5) : 1) * wobble
    if (!isNotch && point > 0) k *= 1 + point * Math.max(0, -Math.sin(a))
    const x = cx + Math.cos(a) * rx * k
    const y = cy + Math.sin(a) * ry2 * k
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  d += 'Z'

  // Branch gaps: torn openings in the lower canopy where the limbs fork.
  // They are extra subpaths, punched clean through with the even-odd rule,
  // so the sky shows between the leaf clusters instead of a flat plate.
  for (let i = 0; i < holes; i += 1) {
    // Each gap straddles the canopy edge, so it bites an open bay out of
    // the silhouette instead of leaving a pale hole floating inside it.
    const a = Math.PI * (0.12 + ((i + 0.5) / Math.max(1, holes)) * 0.76)
    const r = 0.7 + (i % 2) * 0.1
    d += facet(
      cx + Math.cos(a) * rx * r,
      cy + Math.sin(a) * ry2 * r,
      rx * (0.14 + rand() * 0.05),
      ry2 * (0.12 + rand() * 0.04),
      rand,
      5,
      0.6,
    )
  }

  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={d} clipRule="evenodd" />
        </clipPath>
        <radialGradient
          id={`${id}-light`}
          gradientUnits="userSpaceOnUse"
          cx={cx - rx * 0.42}
          cy={cy - ry2 * 0.55}
          r={rx * 1.45}
        >
          <stop offset="0%" stopColor={pal.light} />
          <stop offset="48%" stopColor={pal.mid} />
          <stop offset="100%" stopColor={pal.deep} />
        </radialGradient>
      </defs>
      <path d={d} fill={`url(#${id}-light)`} fillRule="evenodd" />
      <g clipPath={`url(#${id})`}>
        {/* the crown's own shadow along its underside */}
        <ellipse cx={cx + rx * 0.08} cy={cy + ry2 * 1.02} rx={rx * 1.15} ry={ry2 * 0.46} fill={pal.rim} opacity={0.22} />
      </g>
      <path
        d={d}
        fill="none"
        stroke={pal.rim}
        strokeOpacity={0.32}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
    </g>
  )
}

interface CrownShape {
  rx: number
  ry: number
  crown: number
  trunk: number
}

const BROAD_SHAPES: Partial<Record<TreeVariant, CrownShape>> = {
  sapling: { rx: 28, ry: 23, crown: 0.44, trunk: 5 },
  round: { rx: 38, ry: 32, crown: 0.42, trunk: 8.6 },
  birch: { rx: 32, ry: 30, crown: 0.3, trunk: 5.6 },
  maple: { rx: 39, ry: 31, crown: 0.42, trunk: 9.4 },
  oak: { rx: 43, ry: 33, crown: 0.44, trunk: 10.4 },
  blossom: { rx: 38, ry: 30, crown: 0.44, trunk: 8.8 },
  willow: { rx: 37, ry: 25, crown: 0.42, trunk: 8 },
  mythical: { rx: 38, ry: 33, crown: 0.44, trunk: 8.4 },
}

const DEFAULT_SHAPE: CrownShape = { rx: 32, ry: 25, crown: 0.37, trunk: 7 }

interface CrownStyle {
  lobes: number
  notch: number
  holes: number
  point: number
  squash: number
}

/**
 * Every species carries its own crown silhouette: how many leaf clusters it
 * has, how deeply the branch gaps cut between them, and how the shape is
 * stretched. A birch is tall and pointed, a maple star-lobed and wide, an oak
 * broad and dense, a willow flattened into a weeping fan.
 */
const CROWN_STYLES: Partial<Record<TreeVariant, CrownStyle>> = {
  sapling: { lobes: 6, notch: 0.12, holes: 0, point: 0, squash: 1 },
  round: { lobes: 8, notch: 0.18, holes: 1, point: 0, squash: 0.98 },
  birch: { lobes: 5, notch: 0.32, holes: 1, point: 0.4, squash: 1.25 },
  maple: { lobes: 8, notch: 0.42, holes: 2, point: 0, squash: 0.75 },
  oak: { lobes: 12, notch: 0.18, holes: 3, point: 0, squash: 0.88 },
  blossom: { lobes: 14, notch: 0.24, holes: 2, point: 0, squash: 0.92 },
  willow: { lobes: 10, notch: 0.2, holes: 2, point: 0, squash: 0.6 },
  mythical: { lobes: 9, notch: 0.32, holes: 2, point: 0.22, squash: 1 },
}

const DEFAULT_CROWN: CrownStyle = { lobes: 9, notch: 0.2, holes: 1, point: 0, squash: 1 }

export function TreeShape({ variant, seed = 0.5 }: { variant: TreeVariant; seed?: number }) {
  const info = SPECIES[variant] ?? SPECIES.round
  const pal = PALETTE[variant] ?? PALETTE.round
  // Height of the drawing box: a tall tree gets a tall canvas, a bush a short one.
  const H = Math.max(42, Math.round(100 / info.aspect))
  const rand = rng(seed * 617 + variant.length * 41 + H)
  const cy = 50
  const ground = H - 3
  const uid = useId().replace(/[:]/g, '')
  const crownId = `crown-${uid}`

  return (
    <svg
      viewBox={`0 0 100 ${H}`}
      preserveAspectRatio="xMidYMax meet"
      className="h-full w-full overflow-visible"
      aria-hidden
    >
      {/* cast shadow — sun is up and to the left, so it falls down-right */}
      <ellipse cx={cy + 6} cy={ground} rx={28} ry={5.5} fill="#2b3524" opacity={0.16} />
      <ellipse cx={cy + 4} cy={ground - 0.5} rx={17} ry={3.4} fill="#231f18" opacity={0.14} />

      {variant === 'grass' && <Bush crownId={crownId} cy={cy} H={H} pal={pal} rand={rand} />}

      {variant === 'dead' && <Dead cx={cy} ground={ground} H={H} pal={pal} rand={rand} />}

      {['pine', 'cedar', 'redwood'].includes(variant) && (
        <Conifer
          crownId={crownId}
          cx={cy}
          ground={ground}
          H={H}
          pal={pal}
          rand={rand}
          variant={variant}
        />
      )}

      {variant === 'bamboo' && <Bamboo cx={cy} ground={ground} H={H} pal={pal} rand={rand} />}

      {['sapling', 'round', 'birch', 'maple', 'oak', 'blossom', 'willow', 'mythical'].includes(
        variant,
      ) && (
        <Broadleaf
          variant={variant}
          crownId={crownId}
          cx={cy}
          ground={ground}
          H={H}
          pal={pal}
          rand={rand}
        />
      )}
    </svg>
  )
}

/* ── broadleaf trees ──────────────────────────────────────────────────────── */

function Broadleaf({
  variant,
  crownId,
  cx,
  ground,
  H,
  pal,
  rand,
}: {
  variant: TreeVariant
  crownId: string
  cx: number
  ground: number
  H: number
  pal: Tones
  rand: () => number
}) {
  const shape = BROAD_SHAPES[variant] ?? DEFAULT_SHAPE
  const crown = CROWN_STYLES[variant] ?? DEFAULT_CROWN

  const crownY = H * shape.crown
  const trunkTop = crownY + shape.ry * 0.56
  const tw = shape.trunk

  return (
    <g>
      {variant === 'mythical' && (
        <ellipse cx={cx} cy={crownY} rx={shape.rx * 1.35} ry={shape.ry * 1.2} fill={pal.light} opacity={0.18} />
      )}

      {/* trunk, lit on the left face */}
      <path
        d={`M${cx - tw / 2} ${ground} L${cx - tw * 0.22} ${trunkTop} L${cx + tw * 0.22} ${trunkTop} L${cx + tw / 2} ${ground}Z`}
        fill={pal.bark}
      />
      <path
        d={`M${cx - tw / 2} ${ground} L${cx - tw * 0.22} ${trunkTop} L${cx - tw * 0.02} ${trunkTop} L${cx - tw * 0.14} ${ground}Z`}
        fill={pal.barkLit}
        opacity={variant === 'birch' ? 0.9 : 0.5}
      />

      {/* root flare */}
      <path d={`M${cx - tw / 2 - 2.4} ${ground} L${cx - tw / 2 + 0.4} ${ground - 4.5} L${cx - tw * 0.1} ${ground}Z`} fill={pal.bark} />
      <path d={`M${cx + tw / 2 + 2.2} ${ground} L${cx + tw / 2 - 0.4} ${ground - 4} L${cx + tw * 0.1} ${ground}Z`} fill={pal.bark} />

      {variant === 'birch' &&
        [0.28, 0.46, 0.64, 0.8].map((p) => (
          <rect
            key={p}
            x={cx - tw * 0.34}
            y={ground - (ground - trunkTop) * p}
            width={tw * 0.5}
            height={1.5}
            rx={0.7}
            fill={pal.deep}
            opacity={0.5}
          />
        ))}

      {/* two branches reaching into the crown */}
      <path
        d={`M${cx - 1} ${trunkTop + 4} L${cx - shape.rx * 0.5} ${crownY - 2}`}
        stroke={pal.bark}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <path
        d={`M${cx + 1} ${trunkTop + 7} L${cx + shape.rx * 0.46} ${crownY + 2}`}
        stroke={pal.bark}
        strokeWidth={2}
        strokeLinecap="round"
      />

      {/* the crown itself */}
      <Crown
        id={crownId}
        cx={cx}
        cy={crownY}
        rx={shape.rx}
        ry={shape.ry}
        pal={pal}
        rand={rand}
        {...crown}
      />

      {variant === 'willow' &&
        [0.16, 0.34, 0.62, 0.84].map((p, i) => {
          const x = cx - shape.rx * 0.8 + shape.rx * 1.6 * p
          const drop = shape.ry * (1.5 + rand() * 0.7)
          return (
            <path
              key={i}
              d={`M${x} ${crownY + shape.ry * 0.3} q${i % 2 ? 3 : -3} ${drop * 0.6} ${i % 2 ? -1 : 1} ${drop}`}
              stroke={pal.mid}
              strokeWidth={1.6}
              fill="none"
              strokeLinecap="round"
              opacity={0.85}
            />
          )
        })}

      {(variant === 'blossom' || variant === 'mythical') &&
        Array.from({ length: 9 }, (_, i) => {
          const a = rand() * Math.PI * 2
          const r = 0.45 + rand() * 0.55
          return (
            <circle
              key={i}
              cx={cx + Math.cos(a) * shape.rx * r}
              cy={crownY + Math.sin(a) * shape.ry * r}
              r={1.1 + rand() * 0.9}
              fill={variant === 'blossom' ? '#fff4f7' : '#f2e9ff'}
              opacity={0.7}
            />
          )
        })}
    </g>
  )
}

/* ── conifers ─────────────────────────────────────────────────────────────── */

function Conifer({
  cx,
  ground,
  H,
  pal,
  rand,
  variant,
}: {
  crownId: string
  cx: number
  ground: number
  H: number
  pal: Tones
  rand: () => number
  variant: TreeVariant
}) {
  const top = H * 0.1
  const base = ground - 2
  const span = base - top
  // A pine carries broad skirts, a cedar stands narrower and denser, and a
  // redwood is a thin column of many small tiers — three different spires.
  const profile =
    variant === 'redwood'
      ? { tiers: 7, first: 9, grow: 9, drop: 0.34, notch: 0.24 }
      : variant === 'cedar'
        ? { tiers: 6, first: 11, grow: 13, drop: 0.3, notch: 0.26 }
        : { tiers: 5, first: 13, grow: 18, drop: 0.3, notch: 0.2 }

  // Each tier is one closed kite-shaped branch skirt: a wide triangle whose
  // centre dips, the way a spruce reads from above. No self-intersections, so
  // the silhouette stays crisp at any size.
  return (
    <g>
      <rect x={cx - 2.6} y={top + span * 0.22} width={5.2} height={base - top - span * 0.16} rx={1.4} fill={pal.bark} />
      <path d={`M${cx - 5} ${base + 1.5} L${cx} ${base - 2} L${cx + 5} ${base + 1.5}Z`} fill={pal.bark} opacity={0.9} />
      {Array.from({ length: profile.tiers }, (_, i) => {
        const p = profile.tiers === 1 ? 1 : i / (profile.tiers - 1)
        const y = top + span * (0.14 + p * 0.62)
        const half = (profile.first + p * profile.grow) * (0.95 + rand() * 0.1)
        const drop = span * profile.drop
        // The lower edge is notched rather than a smooth triangle, so each
        // tier reads as a spray of needles with branch gaps in between.
        const edge: Array<[number, number]> = [
          [cx, y - drop * 0.62],
          [cx + half * 0.55, y - drop * 0.14],
          [cx + half, y + drop * 0.04],
          [cx + half * 0.62, y + drop * (0.18 + profile.notch * 0.5)],
          [cx + half * 0.3, y + drop * 0.27],
          [cx, y + drop * 0.5],
          [cx - half * 0.3, y + drop * 0.27],
          [cx - half * 0.62, y + drop * (0.18 + profile.notch * 0.5)],
          [cx - half, y + drop * 0.04],
          [cx - half * 0.55, y - drop * 0.14],
        ]
        const skirt = `M${edge.map(([x, yy]) => `${x.toFixed(1)} ${yy.toFixed(1)}`).join('L')}Z`
        return (
          <g key={i}>
            <path d={skirt} fill={pal.mid} />
            <path d={`M${cx} ${y - drop * 0.55}L${cx - half * 0.88} ${y}L${cx} ${y + drop * 0.42}Z`} fill={pal.light} opacity={0.8} />
            <path d={`M${cx} ${y - drop * 0.55}L${cx + half * 0.92} ${y}L${cx} ${y + drop * 0.46}Z`} fill={pal.deep} opacity={0.5} />
          </g>
        )
      })}
    </g>
  )
}

/* ── bamboo ───────────────────────────────────────────────────────────────── */

function Bamboo({
  cx,
  ground,
  H,
  pal,
  rand,
}: {
  cx: number
  ground: number
  H: number
  pal: Tones
  rand: () => number
}) {
  const stalks = [
    { x: cx - 11, h: 0.62, lean: -2.5 },
    { x: cx - 2, h: 0.78, lean: 1 },
    { x: cx + 7, h: 0.68, lean: 3 },
    { x: cx + 14, h: 0.5, lean: 4.5 },
  ]
  return (
    <g>
      {stalks.map((stalk, i) => {
        const topY = H - H * stalk.h - 2
        return (
          <g key={i}>
            <path
              d={`M${stalk.x} ${ground} Q${stalk.x + stalk.lean * 0.4} ${(ground + topY) / 2} ${stalk.x + stalk.lean} ${topY}`}
              stroke={i % 2 ? pal.mid : pal.light}
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
            {[0.3, 0.5, 0.7, 0.88].map((p) => {
              const y = ground - (ground - topY) * p
              const x = stalk.x + stalk.lean * p
              return (
                <path
                  key={p}
                  d={`M${x - 2.6} ${y} L${x + 2.6} ${y - 0.4}`}
                  stroke={pal.deep}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                  opacity={0.65}
                />
              )
            })}
            {[0, 1, 2].map((n) => {
              const side = n === 0 ? -1 : 1
              const y = topY + n * 6 + rand() * 4
              return (
                <path
                  key={n}
                  d={facet(stalk.x + stalk.lean + side * (7 + n * 2), y, 8 - n, 3.2, rand, 6, 0.2)}
                  fill={n === 0 ? pal.light : pal.mid}
                  opacity={0.9}
                />
              )
            })}
          </g>
        )
      })}
    </g>
  )
}

/* ── the green bush (ground cover) ────────────────────────────────────────── */

function Bush({
  crownId,
  cy,
  H,
  pal,
  rand,
}: {
  crownId: string
  cy: number
  H: number
  pal: Tones
  rand: () => number
}) {
  return (
    <g>
      {/* a short woody stem so it sits on the ground instead of floating */}
      <rect x={cy - 1.5} y={H * 0.62} width={3} height={H * 0.5} rx={1.2} fill={pal.bark} />
      <Crown
        id={crownId}
        cx={cy}
        cy={H * 0.5}
        rx={38}
        ry={22}
        pal={pal}
        rand={rand}
        lobes={12}
        notch={0.1}
        holes={1}
        point={0}
        squash={0.95}
      />
    </g>
  )
}

/* ── the dead tree ────────────────────────────────────────────────────────── */

function Dead({
  cx,
  ground,
  H,
  pal,
  rand,
}: {
  cx: number
  ground: number
  H: number
  pal: Tones
  rand: () => number
}) {
  const top = H * 0.16
  const mid = ground - (ground - top) * 0.45
  return (
    <g>
      {/* a cold hollow of mist at its feet */}
      <ellipse cx={cx} cy={ground - 2} rx={26} ry={7} fill={pal.rim} opacity={0.18} />

      {/* gnarled trunk */}
      <path
        d={`M${cx - 4.6} ${ground} C${cx - 5.4} ${ground - 6} ${cx - 1.6} ${mid + 8} ${cx - 2.2} ${mid} C${cx - 2.8} ${mid - 12} ${cx + 0.6} ${top + 10} ${cx - 0.4} ${top} L${cx + 3.2} ${top} C${cx + 3.6} ${top + 12} ${cx + 5.4} ${mid - 10} ${cx + 3.4} ${mid} C${cx + 2.6} ${mid + 9} ${cx + 4.2} ${ground - 8} ${cx + 4.8} ${ground}Z`}
        fill={pal.bark}
      />
      <path
        d={`M${cx - 4.6} ${ground} C${cx - 5.4} ${ground - 6} ${cx - 1.6} ${mid + 8} ${cx - 2.2} ${mid} C${cx - 2.8} ${mid - 12} ${cx + 0.6} ${top + 10} ${cx - 0.4} ${top} L${cx + 0.4} ${top} C${cx + 0.6} ${top + 14} ${cx - 0.6} ${mid - 8} ${cx + 0.2} ${mid} L${cx - 0.8} ${ground}Z`}
        fill={pal.barkLit}
        opacity={0.45}
      />

      {/* dead limbs, thin and dry */}
      {[
        `M${cx - 1} ${mid - 4} C${cx - 10} ${mid - 10} ${cx - 16} ${mid - 18} ${cx - 20} ${mid - 26}`,
        `M${cx + 2} ${mid + 2} C${cx + 11} ${mid - 2} ${cx + 17} ${mid - 8} ${cx + 21} ${mid - 16}`,
        `M${cx - 0.5} ${top + 14} C${cx - 7} ${top + 6} ${cx - 12} ${top + 4} ${cx - 15} ${top - 6}`,
        `M${cx - 16} ${mid - 20} C${cx - 20} ${mid - 24} ${cx - 22} ${mid - 30} ${cx - 23} ${mid - 34}`,
        `M${cx + 17} ${mid - 10} C${cx + 21} ${mid - 12} ${cx + 24} ${mid - 18} ${cx + 24} ${mid - 22}`,
      ].map((d, i) => (
        <path
          key={i}
          d={d}
          stroke={i % 2 ? pal.mid : pal.deep}
          strokeWidth={i < 2 ? 2.6 : 1.7}
          strokeLinecap="round"
          fill="none"
        />
      ))}

      {/* a hollow, and two pale sparks inside it */}
      <ellipse cx={cx + 0.8} cy={mid + 6} rx={2.6} ry={4} fill={pal.rim} opacity={0.8} />
      <circle cx={cx + 0.2} cy={mid + 5} r={0.7} fill="#dfe8d6" opacity={0.5} />
      <circle cx={cx + 1.8} cy={mid + 5.4} r={0.7} fill="#dfe8d6" opacity={0.42} />

      {/* dry roots */}
      <path d={`M${cx - 4} ${ground} l-5 1.6`} stroke={pal.deep} strokeWidth={1.8} strokeLinecap="round" />
      <path d={`M${cx + 4} ${ground} l5 1.4`} stroke={pal.deep} strokeWidth={1.8} strokeLinecap="round" />
      {rand() > 0.5 && (
        <path d={`M${cx + 21} ${mid - 16} l3 -3`} stroke={pal.deep} strokeWidth={1.2} strokeLinecap="round" />
      )}
    </g>
  )
}
