import { useMemo, useState } from 'react'
import { format, isSameDay, parseISO, subDays } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Leaf, Sparkles, Sprout, TreePine, Trees, TrendingUp, X } from 'lucide-react'
import type { Tree } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { ForestScene } from '../components/ForestScene'
import { TreeShape } from '../components/TreeShape'
import { Button, ProgressBar } from '../components/ui'
import { TREE_LABEL, earnedMilestones, forestCounts, MILESTONES, nextMilestone } from '../lib/forest'
import { PLANT_LABEL } from '../lib/importance'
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

  const completedTasks = state.tasks.filter((t) => t.completed)
  const trees = state.trees
  const streak = useMemo(
    () => streakDays(completedTasks.map((t) => t.completedAt as string).filter(Boolean)),
    [completedTasks],
  )
  const thisWeek = completedTasks.filter((t) => {
    if (!t.completedAt) return false
    return parseISO(t.completedAt).getTime() > subDays(new Date(), 7).getTime()
  }).length

  const next = nextMilestone(trees.length)
  const milestoneProgress = next
    ? percent(trees.length - (MILESTONES.filter((m) => m.min <= trees.length).pop()?.min ?? 0), next.min - (MILESTONES.filter((m) => m.min <= trees.length).pop()?.min ?? 0))
    : 100
  const earned = earnedMilestones(trees.length)
  const todayTrees = trees.filter((t) => isSameDay(parseISO(t.completedAt), new Date())).length
  const selectedTask = selected ? state.tasks.find((t) => t.id === selected.taskId) : null
  const counts = forestCounts(
    trees,
    completedTasks.map((t) => t.importance),
  )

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
          { label: 'Plants grown', value: trees.length, icon: Trees },
          { label: 'Productivity points', value: counts.points, icon: Sparkles },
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
          <ForestScene
            trees={trees}
            className="h-[360px] sm:h-[460px]"
            onSelect={(tree) => setSelected(tree)}
            selectedId={selected?.id ?? null}
            emptyHint={
              <div className="max-w-xs">
                <Sprout size={24} className="mx-auto text-[rgb(var(--accent-rgb))]/70" />
                <p className="mt-2 font-display text-[17px] font-light text-mist-200">A quiet clearing</p>
                <p className="mt-1 text-[11.5px] font-light leading-relaxed text-mist-500">
                  Your first completed task plants a sapling here. Complete one and come back.
                </p>
                <div className="mt-3 flex justify-center gap-2">
                  <Button size="sm" variant="primary" onClick={() => navigate('tasks')}>
                    Go to tasks
                  </Button>
                  {state.tasks.length === 0 && (
                    <Button size="sm" variant="ghost" onClick={seedExamples}>
                      Load examples
                    </Button>
                  )}
                </div>
              </div>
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
                  <p className="mt-1 truncate font-display text-[17px] font-light text-white">{selected.title}</p>
                  <p className="mt-0.5 text-[11px] font-light text-mist-500">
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
                    {trees.length} / {next.min} trees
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
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-400">What your scores grew</p>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {(['grass', 'pine', 'blossom', 'mythical'] as const).map((kind) => {
                const count = counts[kind]
                const preview = { grass: 'grass', pine: 'pine', blossom: 'blossom', mythical: 'mythical' } as const
                return (
                  <div key={kind} className="flex flex-col items-center text-center">
                    <span className={cx('flex h-12 w-10 items-end justify-center', count === 0 && 'opacity-30 grayscale')}>
                      <TreeShape variant={preview[kind]} seed={0.4} />
                    </span>
                    <span className="mt-1 text-[9.5px] leading-tight text-mist-400">{PLANT_LABEL[kind]}</span>
                    <span className="text-[11px] text-mist-200">{count}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/8 pt-2.5 text-center">
              {[
                { label: 'Points', value: counts.points },
                { label: 'Completed', value: completedTasks.length },
                { label: 'Best score', value: counts.highest ? `${counts.highest}/10` : '—' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-[15px] font-light text-white">{stat.value}</p>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-mist-600">{stat.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] font-light leading-relaxed text-mist-600">
              Score 1–3 grows grass, 4–6 a pine, 7–9 a cherry blossom and 10 the mythical tree. Reopening a
              task keeps its plant and never plants a second one.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
