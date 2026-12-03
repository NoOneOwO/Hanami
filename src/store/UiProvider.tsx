import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Task } from '../types'

export type PageKey =
  | 'home'
  | 'tasks'
  | 'calendar'
  | 'forest'
  | 'analytics'
  | 'arena'
  | 'people'
  | 'profile'
  | 'settings'

const PAGES: PageKey[] = [
  'home',
  'tasks',
  'calendar',
  'forest',
  'analytics',
  'arena',
  'people',
  'profile',
  'settings',
]

function pageFromHash(): PageKey {
  const raw = window.location.hash.replace(/^#\/?/, '')
  return (PAGES as string[]).includes(raw) ? (raw as PageKey) : 'home'
}

interface ComposerState {
  open: boolean
  task: Task | null
}

interface UiValue {
  page: PageKey
  navigate: (page: PageKey) => void
  composer: ComposerState
  openComposer: (task?: Task | null) => void
  closeComposer: () => void
  detailId: string | null
  openTask: (id: string) => void
  closeTask: () => void
}

const UiContext = createContext<UiValue | null>(null)

export function useUi(): UiValue {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi must be used inside <UiProvider>')
  return ctx
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<PageKey>(pageFromHash)
  const [composer, setComposer] = useState<ComposerState>({ open: false, task: null })
  const [detailId, setDetailId] = useState<string | null>(null)

  useEffect(() => {
    const onHash = () => setPage(pageFromHash())
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.history.replaceState(null, '', '#home')
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = useCallback((next: PageKey) => {
    setPage(next)
    if (window.location.hash !== `#${next}`) window.location.hash = next
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openComposer = useCallback((task?: Task | null) => {
    setComposer({ open: true, task: task ?? null })
  }, [])

  const closeComposer = useCallback(() => setComposer({ open: false, task: null }), [])
  const openTask = useCallback((id: string) => setDetailId(id), [])
  const closeTask = useCallback(() => setDetailId(null), [])

  const value = useMemo<UiValue>(
    () => ({
      page,
      navigate,
      composer,
      openComposer,
      closeComposer,
      detailId,
      openTask,
      closeTask,
    }),
    [page, navigate, composer, openComposer, closeComposer, detailId, openTask, closeTask],
  )

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}
