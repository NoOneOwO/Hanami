import { useMemo, useState } from 'react'
import { format, isSameDay, parseISO, subDays } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Leaf, Sparkles, Sprout, TreePine, Trees, TrendingUp, TriangleAlert, X } from 'lucide-react'
import type { Tree } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { ForestScene } from '../components/ForestScene'
import { TreeShape } from '../components/TreeShape'
import { Button, Modal, ProgressBar } from '../components/ui'
import { TREE_LABEL, earnedMilestones, forestCounts, MILESTONES, nextMilestone } from '../lib/forest'
import { DEMO_FOREST } from '../lib/demoForest'
import { SPECIES, SPECIES_ORDER } from '../lib/species'
import { pointsForTree, scoreFor } from '../lib/score'
import { cx, percent } from '../lib/utils'

function streakDays(dates: string[]): number {
  if (dates.length === 0) return 0
  const days = new Set(dates.map((d) => format(parseISO(d), 'yyyy-MM-dd')))
  let streak = 0
  let cursor = new Date()
  // allow the streak to count from yesterday if nothing today yet
  if (!days.has(format(cursor, 'yyyy-MM-dd'))) cursor = subDays(cursor, 1)
  while (days.has(format(cursor, 'yyyy-MM-dd'))) {
    streak += 1
    cursor = subDays(cursor, 1)
  }
  return streak
}

export function ForestPage() {
  const { state, seedExamples } = useStore()
  const { navigate, openTask, openComposer } = useUi()
  const [selected, setSelected] = useState<Tree | null>(null)
  const [preview, setPreview] = useState(false)
  // 0 walks the whole year; 1–12 isolates one month of the record.
  const [month, setMonth] = useState(0)

  const completedTasks = state.tasks.filter((t) => t.completed)
  const trees = state.trees
  const visibleTrees = useMemo(
    () =>
      month === 0
        ? trees
        : trees.filter((tree) => {
            const d = parseISO(tree.completedAt)
            return !Number.isNaN(d.getTime()) && d.getMonth() === month - 1
          }),
    [month, trees],
  )
  const monthPoints = visibleTrees.reduce((sum, tree) => sum + pointsForTree(tree), 0)
  // Only living plants count towards milestones and the "grown" number.
  const living = trees.filter((tree) => tree.variant !== 'dead')
  const deadTrees = trees.length - living.length
  const monthLabel = month === 0 ? 'Whole year' : format(new Date(2024, month - 1, 1), 'MMMM')
  const streak = useMemo(
    () => streakDays(completedTasks.map((t) => t.completedAt as string).filter(Boolean)),
    [completedTasks],
  )
  const thisWeek = completedTasks.filter((t) => {
    if (!t.completedAt) return false
    return parseISO(t.completedAt).getTime() > subDays(new Date(), 7).getTime()
  }).length

  const next = nextMilestone(living.length)
  const milestoneProgress = next
    ? percent(living.length - (MILESTONES.filter((m) => m.min <= living.length).pop()?.min ?? 0), next.min - (MILESTONES.filter((m) => m.min <= living.length).pop()?.min ?? 0))
    : 100
  const earned = earnedMilestones(living.length)
  const todayTrees = living.filter((t) => isSameDay(parseISO(t.completedAt), new Date())).length
  const selectedTask = selected ? state.tasks.find((t) => t.id === selected.taskId) : null
  const counts = forestCounts(
    trees,
    completedTasks.map((t) => t.importance),
  )
  const score = scoreFor(state)
  const demoPoints = DEMO_FOREST.reduce((sum, tree) => sum + pointsForTree(tree), 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">My Forest</h1>
          <p className="mt-1 text-[12px] font-light text-mist-500">
            Every tree is a task you finished. Nothing here is decorative.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setPreview(true)} icon={<Trees size={13} />}>
            See a full forest
          </Button>
          <Button variant="soft" size="sm" onClick={() => navigate('tasks')} icon={<ArrowRight size={13} />}>
            Find a task
          </Button>
          <Button variant="primary" size="sm" onClick={() => openComposer()} icon={<Sprout size={14} />}>
            Plant a task
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Tasks completed', value: completedTasks.length, icon: Leaf },
          { label: 'Plants grown', value: living.length, icon: Trees },
          { label: 'Forest score', value: score.total, icon: Sparkles },
          { label: 'Bare trees', value: deadTrees, icon: TriangleAlert },
          { label: 'Planted today', value: todayTrees, icon: Sprout },
          { label: 'Best score', value: counts.highest ? `${counts.highest}/10` : '—', icon: TrendingUp },
          { label: 'Day streak', value: streak, icon: CalendarDays },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="glass flex items-center gap-3 rounded-2xl px-3.5 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/8 bg-[rgba(var(--accent-rgb)/0.08)] text-[rgb(var(--accent-rgb))]">
              <Icon size={14} />
            </span>
            <div>
              <p className="font-display text-[19px] font-light leading-none text-white">{value}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="glass rounded-2xl px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
                Walk the year
              </p>
              <p className="text-[11px] font-light text-mist-300">
                <span className="text-white">{monthLabel}</span>
                <span className="mx-1.5 text-mist-600">·</span>
                {visibleTrees.length} {visibleTrees.length === 1 ? 'plant' : 'plants'}
                <span className="mx-1.5 text-mist-600">·</span>
                {monthPoints.toLocaleString()} pts
              </p>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              aria-label="Month of the year"
              className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 outline-none"
              style={{ accentColor: 'rgb(var(--accent-rgb))' }}
            />
            <div className="mt-1.5 flex justify-between text-[9px] uppercase tracking-[0.14em] text-mist-600">
              {['All', 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((m, i) => (
                <span key={i} className={cx('transition', month === i && 'text-[rgb(var(--accent-rgb))]')}>
                  {m}
                </span>
              ))}
            </div>
          </div>

          <ForestScene
            trees={visibleTrees}
            className={visibleTrees.length === 0 ? 'h-[320px] sm:h-[380px]' : 'h-[440px] sm:h-[580px]'}
            onSelect={(tree) => setSelected(tree)}
            selectedId={selected?.id ?? null}
            emptyHint={
              month !== 0 && trees.length > 0 ? (
                <div className="max-w-xs">
                  <CalendarDays size={22} className="mx-auto text-[rgb(var(--accent-rgb))]/70" />
                  <p className="mt-2 font-display text-[17px] font-light text-mist-200">
                    Nothing grew in {monthLabel}
                  </p>
                  <p className="mt-1 text-[11.5px] font-light leading-relaxed text-mist-500">
                    Drag the slider back to “All” to see the whole year.
                  </p>
                </div>
              ) : (
              <div className="max-w-xs">
                <Sprout size={24} className="mx-auto text-[rgb(var(--accent-rgb))]/70" />
                <p className="mt-2 font-display text-[17px] font-light text-mist-200">A quiet clearing</p>
                <p className="mt-1 text-[11.5px] font-light leading-relaxed text-mist-500">
                  Your first completed task plants a sapling here. Complete one and come back.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Button size="sm" variant="primary" onClick={() => navigate('tasks')}>
                    Go to tasks
                  </Button>
                  <Button size="sm" variant="soft" onClick={() => setPreview(true)}>
                    See a grown forest
                  </Button>
                  {state.tasks.length === 0 && (
                    <Button size="sm" variant="ghost" onClick={seedExamples}>
                      Load examples
                    </Button>
                  )}
                </div>
              </div>
              )
            }
          />

          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="glass flex flex-wrap items-center gap-4 rounded-2xl p-4"
              >
                <div className="h-16 w-11 shrink-0">
                  <TreeShape variant={selected.variant} seed={selected.seed} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-mist-500">
                    {TREE_LABEL[selected.variant]} · planted {format(parseISO(selected.completedAt), 'd MMMM yyyy · HH:mm')}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 font-display text-[17px] font-light text-white">
                    {selected.title}
                    <span className="rounded-full border border-[rgba(var(--accent-rgb)/0.4)] bg-[rgba(var(--accent-rgb)/0.12)] px-2 py-0.5 font-sans text-[10.5px] font-medium text-[rgb(var(--accent-rgb))]">
                      +{pointsForTree(selected)} pts
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] font-light text-mist-500">
                    {SPECIES[selected.variant]?.blurb ?? 'A tree from your forest.'}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-mist-600">
                    {selectedTask
                      ? `Completed in “${selectedTask.title}”`
                      : 'This task no longer exists, but its tree remains.'}
                  </p>
                </div>
                <div className="flex gap-2">
                  {selectedTask && (
                    <Button size="sm" variant="soft" onClick={() => openTask(selectedTask.id)}>
                      Open task
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setSelected(null)} icon={<X size={13} />}>
                    Close
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {trees.length > 0 && (
            <div className="glass rounded-2xl p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Recent plantings</p>
                <span className="text-[10px] text-mist-500">{thisWeek} this week</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {[...trees]
                  .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
                  .slice(0, 12)
                  .map((tree) => (
                    <button
                      key={tree.id}
                      onClick={() => setSelected(tree)}
                      className={cx(
                        'flex w-[92px] shrink-0 flex-col items-center rounded-xl border px-2 py-2 transition',
                        selected?.id === tree.id
                          ? 'border-[rgba(var(--accent-rgb)/0.45)] bg-[rgba(var(--accent-rgb)/0.1)]'
                          : 'border-white/7 bg-white/[0.02] hover:border-white/16',
                      )}
                    >
                      <span className="h-12 w-9">
                        <TreeShape variant={tree.variant} seed={tree.seed} />
                      </span>
                      <span className="mt-1 w-full truncate text-center text-[9.5px] text-mist-500">
                        {format(parseISO(tree.completedAt), 'd MMM')}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Next milestone</p>
              <TreePine size={14} className="text-[rgb(var(--accent-rgb))]" />
            </div>
            {next ? (
              <>
                <p className="mt-2 font-display text-[19px] font-light text-white">{next.label}</p>
                <p className="mt-1 text-[11.5px] font-light leading-relaxed text-mist-500">{next.description}</p>
                <div className="mt-3">
                  <ProgressBar value={milestoneProgress} />
                  <p className="mt-1.5 text-[10.5px] text-mist-500">
                    {living.length} / {next.min} trees
                  </p>
                </div>
              </>
            ) : (
              <p className="mt-2 text-[11.5px] font-light text-mist-400">
                Every milestone is unlocked. Your forest is complete — and still growing.
              </p>
            )}
          </div>

          <div className="glass rounded-2xl p-4">
            <p className="mb-2.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">Milestones</p>
            <div className="space-y-2">
              {MILESTONES.map((m) => {
                const unlocked = earned.some((e) => e.key === m.key)
                return (
                  <div key={m.key} className="flex items-start gap-2.5">
                    <span
                      className={cx(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9px]',
                        unlocked
                          ? 'border-[rgba(var(--accent-rgb)/0.5)] bg-[rgba(var(--accent-rgb)/0.16)] text-[rgb(var(--accent-rgb))]'
                          : 'border-white/10 text-mist-600',
                      )}
                    >
                      {unlocked ? <Leaf size={10} /> : m.min}
                    </span>
                    <div className="min-w-0">
                      <p className={cx('text-[12px]', unlocked ? 'text-mist-200' : 'text-mist-500')}>{m.label}</p>
                      <p className="text-[10.5px] font-light leading-snug text-mist-600">{m.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-400">What each tree is worth</p>
              <span className="text-[10px] text-mist-500">
                {score.treePoints.toLocaleString()} from trees
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-[3px]">
              {SPECIES_ORDER.map((key) => {
                const info = SPECIES[key]
                const owned = trees.some((tree) => tree.variant === key)
                return (
                  <li
                    key={key}
                    className={cx('flex items-center gap-2 rounded-lg px-1 py-0.5', !owned && 'opacity-45')}
                    title={info.blurb}
                  >
                    <span
                      className="flex shrink-0 items-end justify-center"
                      style={{ height: 26, width: Math.round(26 * info.aspect) }}
                    >
                      <TreeShape variant={key} seed={0.42} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[10.5px] text-mist-300">{info.label}</span>
                    <span className="shrink-0 text-[10px] tabular-nums text-mist-500">+{info.points}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2.5 border-t border-white/8 pt-2 text-[10.5px] font-light leading-relaxed text-mist-600">
              Your score is what is standing in the wood: every tree adds its own value, every finished task
              adds 10, and each streak day adds 15. Importance decides which species grows — 1–3 meadow, 4–6
              evergreens, 7–9 blossom trees, 10 the mythical tree. A deadline that passes with the task still
              open leaves a dead tree worth nothing — complete the task and it comes back to life.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title="A grown forest"
        subtitle={`A sample wood · ${DEMO_FOREST.length} plants · ${demoPoints.toLocaleString()} points`}
        size="xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-mist-500">
            <span>Sample only — nothing here is saved to your forest.</span>
            <Button size="sm" variant="ghost" onClick={() => setPreview(false)}>
              Close preview
            </Button>
          </div>
        }
      >
        <ForestScene trees={DEMO_FOREST} className="h-[420px] sm:h-[560px]" />
        <p className="mt-3 text-[11.5px] font-light leading-relaxed text-mist-500">
          Five depth bands, fourteen species, three bare trees where tasks were missed — this is what about
          seventy finished tasks look like once the wood fills in.
        </p>
      </Modal>
    </div>
  )
}
