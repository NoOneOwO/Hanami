import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cx } from '../lib/utils'

export function BarChart({
  data,
  height = 132,
  formatValue,
}: {
  data: Array<{ label: string; value: number; sub?: string }>
  height?: number
  formatValue?: (value: number) => string
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={`${d.label}-${i}`}
            className="group relative flex h-full flex-1 flex-col justify-end"
            title={`${d.sub ?? d.label}: ${formatValue ? formatValue(d.value) : d.value}`}
          >
            <motion.div
              className={cx(
                'w-full rounded-t-[3px]',
                d.value > 0
                  ? 'bg-[linear-gradient(180deg,var(--accent),rgba(var(--accent-rgb)/0.22))] shadow-[0_0_14px_-4px_rgba(var(--accent-rgb)/0.6)]'
                  : 'bg-white/[0.055]',
              )}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(3, (d.value / max) * 100)}%` }}
              transition={{ duration: 0.7, delay: i * 0.02, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px]">
        {data.map((d, i) => (
          <span key={`${d.label}-label-${i}`} className="flex-1 truncate text-center text-[8.5px] text-mist-600">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export interface DonutSegment {
  label: string
  value: number
  color: string
}

export function Donut({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[]
  centerValue: string | number
  centerLabel: string
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const radius = 40
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-[104px] w-[104px] shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(146,112,104,0.13)" strokeWidth="11" />
          {segments.map((segment) => {
            const length = total > 0 ? (segment.value / total) * circumference : 0
            const dash = `${Math.max(0, length - 2)} ${circumference}`
            const el = (
              <motion.circle
                key={segment.label}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={dash}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: -offset }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            )
            offset += length
            return el
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[21px] font-light leading-none text-white">{centerValue}</span>
          <span className="mt-1 text-[8.5px] uppercase tracking-[0.14em] text-mist-500">{centerLabel}</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-2 text-[11px]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
            <span className="min-w-0 flex-1 truncate capitalize text-mist-400">{segment.label}</span>
            <span className="text-mist-200">{segment.value}</span>
            <span className="w-8 text-right text-[10px] text-mist-600">
              {total > 0 ? Math.round((segment.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
        {total === 0 && <p className="text-[11px] font-light text-mist-600">No data yet.</p>}
      </div>
    </div>
  )
}

export function DistributionRow({
  label,
  value,
  total,
  color,
  icon,
}: {
  label: string
  value: number
  total: number
  color: string
  icon?: ReactNode
}) {
  const width = total > 0 ? (value / total) * 100 : 0
  return (
    <div className="mb-2 last:mb-0">
      <div className="mb-1 flex items-center gap-1.5 text-[11px]">
        {icon}
        <span className="capitalize text-mist-400">{label}</span>
        <span className="ml-auto text-mist-500">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/6">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}
