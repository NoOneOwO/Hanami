import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3,
  CalendarDays,
  Check,
  Flower2,
  Info,
  Leaf,
  ListTodo,
  Plus,
  Settings2,
  Trees,
  TriangleAlert,
  X,
  Home as HomeIcon,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { useUi, type PageKey } from '../store/UiProvider'
import { SpringGarden } from './SpringGarden'
import { SyncBadge } from './SyncBadge'
import { cx } from '../lib/utils'

const NAV: Array<{ key: PageKey; label: string; icon: typeof HomeIcon; short: string }> = [
  { key: 'home', label: 'Home', icon: HomeIcon, short: 'Home' },
  { key: 'tasks', label: 'My Tasks', icon: ListTodo, short: 'Tasks' },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays, short: 'Calendar' },
  { key: 'forest', label: 'My Forest', icon: Trees, short: 'Forest' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, short: 'Stats' },
  { key: 'settings', label: 'Settings', icon: Settings2, short: 'Settings' },
]

function Sidebar() {
  const { state } = useStore()
  const { page, navigate, openComposer } = useUi()
  const completed = state.tasks.filter((t) => t.completed).length

  return (
    <aside className="sticky top-0 hidden h-screen w-[242px] shrink-0 flex-col border-r border-[rgba(146,112,104,0.16)] bg-[linear-gradient(180deg,rgba(255,251,246,0.9),rgba(255,249,243,0.82))] px-4 py-6 lg:flex">
      <button
        onClick={() => navigate('home')}
        className="mb-8 flex items-center gap-3 px-1.5 text-left ring-soft"
      >
        <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-[rgba(227,156,176,0.45)] bg-[linear-gradient(150deg,rgba(255,246,243,0.95),rgba(250,224,230,0.65))] text-[#b3788a] shadow-[0_10px_24px_-16px_rgba(196,132,150,0.8)]">
          <Flower2 size={18} strokeWidth={1.5} />
          <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#f3c3ce] shadow-[0_0_6px_1px_rgba(243,195,206,0.9)]" />
        </span>
        <span>
          <span className="block font-display text-[19px] font-light leading-none tracking-wide text-white">
            Hanami
          </span>
          <span className="mt-1 block text-[10px] uppercase tracking-[0.22em] text-mist-500">
            spring garden
          </span>
        </span>
      </button>

      <nav className="flex flex-col gap-1">
        {NAV.map(({ key, label, icon: Icon }) => {
          const active = page === key
          return (
            <button
              key={key}
              onClick={() => navigate(key)}
              className={cx(
                'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors duration-300 ring-soft',
                active ? 'text-white' : 'text-mist-400 hover:bg-white/[0.05] hover:text-mist-100',
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-xl border border-[rgba(var(--accent-rgb)/0.35)] bg-[rgba(var(--accent-rgb)/0.16)]"
                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                />
              )}
              <Icon
                size={16.5}
                strokeWidth={1.7}
                className={cx('relative', active && 'text-[rgb(var(--accent-rgb))]')}
              />
              <span className="relative font-normal">{label}</span>
              {key === 'tasks' && state.tasks.filter((t) => !t.completed).length > 0 && (
                <span className="relative ml-auto rounded-full bg-white/8 px-1.5 py-0.5 text-[10px] text-mist-400">
                  {state.tasks.filter((t) => !t.completed).length}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <button onClick={() => openComposer()} className="btn btn-primary mt-6 w-full">
        <Plus size={16} strokeWidth={2.2} />
        New task
      </button>

      <div className="mt-auto space-y-3 pt-6">
        <button
          onClick={() => navigate('forest')}
          className="group w-full rounded-2xl border border-[rgba(146,160,120,0.24)] bg-[linear-gradient(160deg,rgba(238,246,229,0.9),rgba(252,235,237,0.7))] p-3.5 text-left transition hover:border-[rgba(146,160,120,0.42)]"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-mist-400">
              <Leaf size={12} /> Your garden
            </span>
            <span className="text-[11px] text-mist-500">{state.trees.length} trees</span>
          </div>
          <p className="mt-1.5 font-display text-[15px] font-light text-mist-100">
            {completed === 0
              ? 'A quiet garden waits'
              : completed < 5
                ? 'Your first saplings'
                : completed < 15
                  ? 'A young cherry grove'
                  : 'A blossoming garden'}
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full bg-[rgb(var(--accent-rgb))] transition-all duration-700"
              style={{ width: `${Math.min(100, (completed % 5) * 20 || (completed > 0 ? 100 : 0))}%` }}
            />
          </div>
        </button>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-mist-500/80">
          <SyncBadge />
          <span className="text-[10.5px] text-mist-500/70">
            · {state.settings.reducedMotion ? 'calm mode' : 'spring mode'}
          </span>
        </div>
      </div>
    </aside>
  )
}

function MobileNav() {
  const { page, navigate, openComposer } = useUi()
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[rgba(146,112,104,0.14)] bg-[#fdf7f1]/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button onClick={() => navigate('home')} className="flex items-center gap-2 ring-soft">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[rgba(227,156,176,0.45)] bg-[#fffaf6]/85 text-[#b3788a]">
            <Flower2 size={15} strokeWidth={1.7} />
          </span>
          <span className="font-display text-[17px] font-light tracking-wide text-white">Hanami</span>
        </button>
        <SyncBadge compact />
        <button
          onClick={() => openComposer()}
          aria-label="New task"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgb(var(--accent-rgb))] text-[#473135]"
        >
          <Plus size={17} strokeWidth={2.4} />
        </button>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[rgba(146,112,104,0.16)] bg-[#fffaf5]/92 px-1.5 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-2xl lg:hidden">
        <div className="flex items-stretch justify-between">
          {NAV.map(({ key, short, icon: Icon }) => {
            const active = page === key
            return (
              <button
                key={key}
                onClick={() => navigate(key)}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'relative flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[9.5px] tracking-wide transition-colors',
                  active ? 'text-white' : 'text-mist-500',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-active"
                    className="absolute inset-x-1.5 inset-y-0 rounded-lg bg-[rgba(var(--accent-rgb)/0.16)]"
                    transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                  />
                )}
                <Icon
                  size={17}
                  strokeWidth={active ? 2 : 1.6}
                  className={cx('relative', active && 'text-[rgb(var(--accent-rgb))]')}
                />
                <span className="relative">{short}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}

const TONE_STYLE = {
  success: { icon: Check, ring: 'border-emerald-600/25', tint: 'text-emerald-700' },
  info: { icon: Info, ring: 'border-sky-600/25', tint: 'text-sky-700' },
  warning: { icon: TriangleAlert, ring: 'border-amber-600/25', tint: 'text-amber-700' },
  error: { icon: TriangleAlert, ring: 'border-rose-500/25', tint: 'text-rose-700' },
} as const

function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="pointer-events-none fixed bottom-[86px] right-3 z-[60] flex w-[min(340px,calc(100vw-24px))] flex-col gap-2 lg:bottom-5 lg:right-5">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const tone = TONE_STYLE[toast.tone]
          const Icon = tone.icon
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className={cx(
                'glass-deep pointer-events-auto flex items-start gap-3 rounded-2xl border px-3.5 py-3',
                tone.ring,
              )}
            >
              <span className={cx('mt-0.5 shrink-0', tone.tint)}>
                <Icon size={16} strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-snug text-mist-100">{toast.title}</p>
                {toast.body && (
                  <p className="mt-0.5 text-[11.5px] font-light leading-snug text-mist-500">{toast.body}</p>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss"
                className="mt-0.5 text-mist-500 transition hover:text-white"
              >
                <X size={13} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <SpringGarden />
      <div className="mx-auto flex w-full max-w-[1440px]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileNav />
          <main className="min-w-0 flex-1 px-3.5 pb-28 pt-5 sm:px-6 lg:px-9 lg:pb-12 lg:pt-8">
            {children}
          </main>
        </div>
      </div>
      <Toasts />
    </div>
  )
}
