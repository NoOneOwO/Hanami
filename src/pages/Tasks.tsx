import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Gauge,
  ListFilter,
  ListTodo,
  Plus,
  Search,
  Sparkles,
  TriangleAlert,
  X,
  Zap,
} from 'lucide-react'
import type { Difficulty, Effort, Priority, TimeNeed } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { TaskCard } from '../components/TaskCard'
import { Button, EmptyState, Select, TextInput } from '../components/ui'
import { importanceLevel, LEVEL_LABEL } from '../lib/importance'
import type { ImportanceLevel } from '../types'
import {
  isQuickWin,
  isTaskOverdue,
  sortTasks,
  TIME_LABEL,
  EFFORT_LABEL,
  DIFFICULTY_LABEL,
  PRIORITY_LABEL,
  cx,
} from '../lib/utils'

type Status = 'all' | 'pending' | 'overdue' | 'completed'
type SmartView = 'none' | 'heavy' | 'long' | 'mind' | 'quick'

const STATUS_TABS: Array<{ key: Status; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
]

export function TasksPage() {
  const { state, seedExamples } = useStore()
  const { openComposer } = useUi()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status>('all')
  const [effort, setEffort] = useState<Effort | 'any'>('any')
  const [time, setTime] = useState<TimeNeed | 'any'>('any')
  const [difficulty, setDifficulty] = useState<Difficulty | 'any'>('any')
  const [priority, setPriority] = useState<Priority | 'any'>('any')
  const [level, setLevel] = useState<ImportanceLevel | 'any'>('any')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [smart, setSmart] = useState<SmartView>('none')
  const [showFilters, setShowFilters] = useState(false)

  const pending = state.tasks.filter((t) => !t.completed)

  const smartViews = [
    { key: 'heavy' as const, label: 'Heavy lifting', hint: 'High effort', icon: Zap, count: pending.filter((t) => t.effort === 'high').length },
    { key: 'long' as const, label: 'Long hauls', hint: 'Long duration', icon: Clock3, count: pending.filter((t) => t.time === 'long').length },
    { key: 'mind' as const, label: 'Mentally challenging', hint: 'Difficult', icon: Brain, count: pending.filter((t) => t.difficulty === 'difficult').length },
    { key: 'quick' as const, label: 'Quick wins', hint: 'Short & easy', icon: CheckCircle2, count: pending.filter(isQuickWin).length },
  ]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const result = state.tasks.filter((t) => {
      if (q && !`${t.title} ${t.description}`.toLowerCase().includes(q)) return false
      if (status === 'pending' && t.completed) return false
      if (status === 'completed' && !t.completed) return false
      if (status === 'overdue' && !isTaskOverdue(t)) return false
      if (effort !== 'any' && t.effort !== effort) return false
      if (time !== 'any' && t.time !== time) return false
      if (difficulty !== 'any' && t.difficulty !== difficulty) return false
      if (priority !== 'any' && t.priority !== priority) return false
      if (level !== 'any' && importanceLevel(t.importance) !== level) return false
      if (category !== 'all' && t.categoryId !== category) return false
      if (smart === 'heavy' && t.effort !== 'high') return false
      if (smart === 'long' && t.time !== 'long') return false
      if (smart === 'mind' && t.difficulty !== 'difficult') return false
      if (smart === 'quick' && !isQuickWin(t)) return false
      return true
    })
    return sortTasks(result, sort)
  }, [state.tasks, query, status, effort, time, difficulty, priority, level, category, smart, sort])

  const activeFilters = [effort, time, difficulty, priority, level].filter((v) => v !== 'any').length +
    (category !== 'all' ? 1 : 0) + (smart !== 'none' ? 1 : 0)

  const clearFilters = () => {
    setEffort('any')
    setTime('any')
    setDifficulty('any')
    setPriority('any')
    setLevel('any')
    setCategory('all')
    setSmart('none')
  }

  const showGroups = status === 'all'
  const overdueGroup = filtered.filter(isTaskOverdue)
  const upcomingGroup = filtered.filter((t) => !t.completed && !isTaskOverdue(t))
  const completedGroup = filtered.filter((t) => t.completed)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">My Tasks</h1>
          <p className="mt-1 text-[12px] font-light text-mist-500">
            {pending.length} open · {state.tasks.length - pending.length} completed · every one can become a tree
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => openComposer()} icon={<Plus size={14} />}>
          New task
        </Button>
      </div>

      {/* Smart views */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {smartViews.map(({ key, label, hint, icon: Icon, count }) => {
          const active = smart === key
          return (
            <button
              key={key}
              onClick={() => setSmart(active ? 'none' : key)}
              className={cx(
                'group rounded-2xl border px-3 py-2.5 text-left transition-all duration-300 ring-soft',
                active
                  ? 'border-[rgba(var(--accent-rgb)/0.45)] bg-[rgba(var(--accent-rgb)/0.11)]'
                  : 'border-white/8 bg-white/[0.025] hover:border-white/16 hover:bg-white/[0.045]',
              )}
            >
              <div className="flex items-center justify-between">
                <Icon size={14} className={active ? 'text-[rgb(var(--accent-rgb))]' : 'text-mist-400'} />
                <span className="font-display text-[17px] font-light text-white">{count}</span>
              </div>
              <p className="mt-1.5 truncate text-[11.5px] text-mist-200">{label}</p>
              <p className="truncate text-[10px] font-light text-mist-500">{hint}</p>
            </button>
          )
        })}
      </div>

      {/* Toolbar */}
      <div className="glass rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[150px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mist-500" />
            <TextInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks and notes…"
              className="!py-2 !pl-8 text-[12.5px]"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mist-500 hover:text-white"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="!w-auto !py-2 text-[12px]">
            <option value="deadline">Sort · Deadline</option>
            <option value="importance">Sort · Importance (10 to 1)</option>
            <option value="priority">Sort · Priority</option>
            <option value="difficulty">Sort · Difficulty</option>
            <option value="effort">Sort · Effort</option>
            <option value="category">Sort · Category</option>
            <option value="created">Sort · Newest</option>
            <option value="title">Sort · Title</option>
          </Select>

          <button
            onClick={() => setShowFilters((v) => !v)}
            className={cx(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[12px] transition',
              showFilters || activeFilters > 0
                ? 'border-[rgba(var(--accent-rgb)/0.4)] bg-[rgba(var(--accent-rgb)/0.1)] text-white'
                : 'border-white/10 text-mist-400 hover:text-white',
            )}
          >
            <ListFilter size={13} />
            Filters
            {activeFilters > 0 && (
              <span className="rounded-full bg-[rgb(var(--accent-rgb))] px-1.5 text-[10px] font-medium text-[#4a3339]">
                {activeFilters}
              </span>
            )}
            <ChevronDown size={12} className={cx('transition-transform', showFilters && 'rotate-180')} />
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatus(tab.key)}
              className={cx(
                'rounded-full px-2.5 py-1 text-[11.5px] transition',
                status === tab.key
                  ? 'bg-white/10 text-white'
                  : 'text-mist-500 hover:bg-white/5 hover:text-mist-200',
              )}
            >
              {tab.label}
            </button>
          ))}
          <span className="ml-auto text-[10.5px] text-mist-500">{filtered.length} shown</span>
        </div>

        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-3 grid gap-2 border-t border-white/7 pt-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-mist-500">Effort</span>
                  <Select value={effort} onChange={(e) => setEffort(e.target.value as Effort | 'any')} className="!py-1.5 text-[12px]">
                    <option value="any">Any effort</option>
                    {(['low', 'medium', 'high'] as Effort[]).map((v) => (
                      <option key={v} value={v}>{EFFORT_LABEL[v]}</option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-mist-500">Time</span>
                  <Select value={time} onChange={(e) => setTime(e.target.value as TimeNeed | 'any')} className="!py-1.5 text-[12px]">
                    <option value="any">Any duration</option>
                    {(['short', 'medium', 'long'] as TimeNeed[]).map((v) => (
                      <option key={v} value={v}>{TIME_LABEL[v]}</option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-mist-500">Difficulty</span>
                  <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | 'any')} className="!py-1.5 text-[12px]">
                    <option value="any">Any difficulty</option>
                    {(['easy', 'moderate', 'difficult'] as Difficulty[]).map((v) => (
                      <option key={v} value={v}>{DIFFICULTY_LABEL[v]}</option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-mist-500">Importance</span>
                  <Select value={level} onChange={(e) => setLevel(e.target.value as ImportanceLevel | 'any')} className="!py-1.5 text-[12px]">
                    <option value="any">Any importance</option>
                    {(['easy', 'medium', 'hard', 'insane'] as ImportanceLevel[]).map((v) => (
                      <option key={v} value={v}>
                        {LEVEL_LABEL[v]} ({v === 'easy' ? '1–3' : v === 'medium' ? '4–6' : v === 'hard' ? '7–9' : '10'})
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-mist-500">Priority</span>
                  <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'any')} className="!py-1.5 text-[12px]">
                    <option value="any">Any priority</option>
                    {(['low', 'medium', 'high'] as Priority[]).map((v) => (
                      <option key={v} value={v}>{PRIORITY_LABEL[v]}</option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-mist-500">Category</span>
                  <Select value={category} onChange={(e) => setCategory(e.target.value)} className="!py-1.5 text-[12px]">
                    <option value="all">All categories</option>
                    {state.categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </Select>
                </label>
              </div>
              {activeFilters > 0 && (
                <div className="mt-2 flex justify-end">
                  <button onClick={clearFilters} className="text-[10.5px] text-mist-500 underline decoration-dotted hover:text-white">
                    clear all filters
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Results */}
      {state.tasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo size={19} />}
          title="No tasks yet"
          description="Add your first task, or load a few gentle examples to explore how Hanami works."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" size="sm" onClick={() => openComposer()} icon={<Plus size={13} />}>
                Add a task
              </Button>
              <Button variant="ghost" size="sm" onClick={seedExamples} icon={<Sparkles size={13} />}>
                Load examples
              </Button>
            </div>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          compact
          icon={<Search size={18} />}
          title="No tasks match this view"
          description="Try clearing a filter or searching for something else."
          action={
            <Button variant="soft" size="sm" onClick={() => { clearFilters(); setQuery(''); setStatus('all') }}>
              Reset view
            </Button>
          }
        />
      ) : showGroups ? (
        <div className="space-y-5">
          {overdueGroup.length > 0 && (
            <section>
              <div className="mb-2 flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
                <TriangleAlert size={12} className="text-amber-200" /> Overdue
                <span className="text-mist-600">{overdueGroup.length}</span>
              </div>
              <motion.div layout className="grid gap-2 md:grid-cols-2">
                <AnimatePresence initial={false}>
                  {overdueGroup.map((task) => (
                    <TaskCard key={task.id} task={task} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>
          )}

          {upcomingGroup.length > 0 && (
            <section>
              <div className="mb-2 flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
                <Gauge size={12} className="text-[rgb(var(--accent-rgb))]" /> Upcoming & in progress
                <span className="text-mist-600">{upcomingGroup.length}</span>
              </div>
              <motion.div layout className="grid gap-2 md:grid-cols-2">
                <AnimatePresence initial={false}>
                  {upcomingGroup.map((task) => (
                    <TaskCard key={task.id} task={task} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>
          )}

          {completedGroup.length > 0 && (
            <section>
              <div className="mb-2 flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
                <CheckCircle2 size={12} className="text-emerald-200" /> Completed
                <span className="text-mist-600">{completedGroup.length}</span>
              </div>
              <motion.div layout className="grid gap-2 md:grid-cols-2">
                <AnimatePresence initial={false}>
                  {completedGroup.map((task) => (
                    <TaskCard key={task.id} task={task} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>
          )}
        </div>
      ) : (
        <motion.div layout className="grid gap-2 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {filtered.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
