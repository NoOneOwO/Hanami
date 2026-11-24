import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Flower2 } from 'lucide-react'
import { AppProvider, useStore } from './store/AppStore'
import { UiProvider, useUi } from './store/UiProvider'
import { Layout } from './components/Layout'
import { TaskFormModal } from './components/TaskForm'
import { TaskDetailModal } from './components/TaskDetail'
import { AuthScreen, LoadErrorScreen, SetupScreen } from './components/AuthGate'
import { HomePage } from './pages/Home'
import { TasksPage } from './pages/Tasks'
import { CalendarPage } from './pages/CalendarPage'
import { ForestPage } from './pages/ForestPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { SettingsPage } from './pages/SettingsPage'
import { isSupabaseConfigured } from './lib/supabase'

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
    case 'settings':
      return <SettingsPage />
    default:
      return <HomePage />
  }
}

function Shell() {
  const { state } = useStore()
  const { page } = useUi()

  return (
    <MotionConfig reducedMotion={state.settings.reducedMotion ? 'always' : 'user'}>
      <Layout>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <PageRouter />
          </motion.div>
        </AnimatePresence>
      </Layout>
      <TaskFormModal />
      <TaskDetailModal />
    </MotionConfig>
  )
}

/** Blocks the app until a session exists and the workspace has been loaded. */
function Gate() {
  const { authChecked, authenticated, ready, loadError, reload } = useStore()

  if (!isSupabaseConfigured) return <SetupScreen />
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
