import type { ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'
import { Flower2 } from 'lucide-react'
import { AppProvider, useStore } from './store/AppStore'
import { UiProvider, useUi } from './store/UiProvider'
import { Layout } from './components/Layout'
import { TaskFormModal } from './components/TaskForm'
import { TaskDetailModal } from './components/TaskDetail'
import { AuthScreen, LoadErrorScreen } from './components/AuthGate'
import { HomePage } from './pages/Home'
import { TasksPage } from './pages/Tasks'
import { CalendarPage } from './pages/CalendarPage'
import { ForestPage } from './pages/ForestPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { SettingsPage } from './pages/SettingsPage'
import { ProfilePage } from './pages/ProfilePage'
import { PeoplePage } from './pages/PeoplePage'
import { ArenaPage } from './pages/ArenaPage'

function BootScreen({ label = 'waking the garden' }: { label?: string }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(120%_90%_at_50%_0%,#fffaf3_0%,#fbeae6_42%,#f4f1e6_100%)]" />
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex h-14 w-14 animate-pulse items-center justify-center rounded-full border border-[rgba(227,156,176,0.45)] bg-[#fffaf6]/85 text-[#b3788a]">
          <Flower2 size={22} strokeWidth={1.5} />
          <span className="absolute inset-0 rounded-full shadow-[0_0_50px_10px_rgba(246,211,218,0.65)]" />
        </div>
        <p className="text-[11px] uppercase tracking-[0.26em] text-mist-500">{label}</p>
      </div>
    </div>
  )
}

function PageRouter() {
  const { page } = useUi()
  switch (page) {
    case 'tasks':
      return <TasksPage />
    case 'calendar':
      return <CalendarPage />
    case 'forest':
      return <ForestPage />
    case 'analytics':
      return <AnalyticsPage />
    case 'arena':
      return <ArenaPage />
    case 'people':
      return <PeoplePage />
    case 'profile':
      return <ProfilePage />
    case 'settings':
      return <SettingsPage />
    default:
      return <HomePage />
  }
}

/**
 * The page unrolls from the top instead of cross-fading.
 *
 * Deliberately no AnimatePresence: waiting for an exit animation before the
 * next page mounts can leave the shell empty if the exit hand-off is dropped
 * (fast tab switches, WebViews). The new page mounts immediately and only
 * animates in (pure CSS, so it degrades to "visible" rather than "clipped"),
 * which means content can never go missing.
 */
function PageTransition({ children }: { children: ReactNode }) {
  return (
    <div className="page-enter">{children}</div>
  )
}

function Shell() {
  const { state } = useStore()
  const { page } = useUi()

  return (
    <MotionConfig reducedMotion={state.settings.reducedMotion ? 'always' : 'user'}>
      <Layout>
        <PageTransition key={page}>
          <PageRouter />
        </PageTransition>
      </Layout>
      <TaskFormModal />
      <TaskDetailModal />
    </MotionConfig>
  )
}

/** Blocks the app until an account session exists and the garden has loaded. */
function Gate() {
  const { authChecked, authenticated, ready, loadError, reload } = useStore()

  if (!authChecked) return <BootScreen label="checking your garden" />
  if (!authenticated) return <AuthScreen />
  if (loadError) return <LoadErrorScreen message={loadError} onRetry={() => void reload()} />
  if (!ready) return <BootScreen />
  return <Shell />
}

function WithProviders() {
  return (
    <AppProvider>
      <UiProvider>
        <Gate />
      </UiProvider>
    </AppProvider>
  )
}

export default WithProviders
