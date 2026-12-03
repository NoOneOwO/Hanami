import { ArrowRight } from 'lucide-react'
import type { Tree } from '../types'
import { TreeShape } from './TreeShape'
import { speciesInfo } from '../lib/species'

/**
 * A tiny living preview of the garden: the rarest plants, laid out on a strip
 * of spring hills. Clicking anywhere opens the full forest.
 */
export function MiniForest({ trees, onOpen }: { trees: Tree[]; onOpen: () => void }) {
  const shown = [...trees].sort((a, b) => b.importance - a.importance).slice(0, 9)
  const hidden = trees.length - shown.length

  return (
    <button
      onClick={onOpen}
      className="group relative block w-full overflow-hidden rounded-2xl border border-[rgba(146,160,120,0.3)] text-left transition hover:border-[rgba(146,160,120,0.5)]"
      style={{
        background:
          'linear-gradient(180deg, #fdf8ef 0%, #fdf1ee 34%, #fbe9ea 54%, #eef1dc 76%, #dde9cd 100%)',
      }}
      aria-label="Open your forest"
    >
      <div
        className="pointer-events-none absolute -right-6 -top-10 h-28 w-28 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,247,214,0.9), transparent 70%)' }}
      />
      <div className="relative h-[132px] w-full">
        <svg
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
          viewBox="0 0 400 80"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d="M0 40c70-22 120 6 190-8 80-16 130-6 210 4v44H0z" fill="#d9e3c6" opacity="0.85" />
          <path d="M0 58c90-16 150 6 230-4 70-9 120-2 170 4v22H0z" fill="#c7d8b2" opacity="0.9" />
        </svg>
        {shown.length === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-[11.5px] font-light text-mist-500">
            Your first completed task will plant something here.
          </p>
        ) : (
          shown.map((tree, index) => {
            const info = speciesInfo(tree.variant)
            const height = Math.round(92 * info.size * (0.82 + tree.importance / 34))
            const left = 8 + (index * 84) / Math.max(shown.length - 1, 1)
            return (
              <span
                key={tree.id}
                className="absolute bottom-[6%] origin-bottom transition-transform duration-300 group-hover:-translate-y-0.5"
                style={{
                  left: `${left}%`,
                  height,
                  width: height * info.aspect,
                  transform: 'translateX(-50%)',
                  zIndex: Math.round(tree.y ?? index),
                }}
              >
                <TreeShape variant={tree.variant} seed={tree.seed} />
              </span>
            )
          })
        )}
        {hidden > 0 && (
          <span className="absolute right-2 top-2 rounded-full border border-[rgba(146,112,104,0.2)] bg-[rgba(255,253,250,0.78)] px-1.5 py-0.5 text-[9.5px] text-mist-500 backdrop-blur">
            +{hidden} more
          </span>
        )}
      </div>
      <div className="relative flex items-center justify-between gap-2 border-t border-[rgba(146,160,120,0.28)] bg-[rgba(255,253,248,0.55)] px-3 py-2 backdrop-blur-sm">
        <span className="text-[11px] text-mist-500">
          <span className="text-mist-200">{trees.length}</span> tree{trees.length === 1 ? '' : 's'} growing
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[rgb(var(--accent-rgb))]">
          Open forest
          <ArrowRight
            size={11}
            strokeWidth={2.2}
            aria-hidden
            className="transition-transform duration-200 ease-out group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </button>
  )
}
