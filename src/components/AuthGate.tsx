import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Database,
  Flower2,
  KeyRound,
  Leaf,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useStore } from '../store/AppStore'
import { Button, LabeledField, TextInput } from './ui'
import { cx } from '../lib/utils'

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(120%_90%_at_50%_0%,#fffaf3_0%,#fbeae6_42%,#f4f1e6_100%)]" />
      <div className="pointer-events-none fixed -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-[rgba(246,205,214,0.35)] blur-3xl" />
      <div className="pointer-events-none fixed -right-20 bottom-0 -z-10 h-80 w-80 rounded-full bg-[rgba(207,224,196,0.4)] blur-3xl" />
      {children}
    </div>
  )
}

function Brand() {
  return (
    <div className="mb-6 flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(227,156,176,0.45)] bg-[linear-gradient(150deg,rgba(255,246,243,0.95),rgba(250,224,230,0.7))] text-[#b3788a] shadow-[0_12px_28px_-18px_rgba(196,132,150,0.9)]">
        <Flower2 size={19} strokeWidth={1.5} />
      </span>
      <div>
        <p className="font-display text-[21px] font-light leading-none tracking-wide text-white">Hanami</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-mist-500">spring garden</p>
      </div>
    </div>
  )
}

const FRIENDLY: Array<[RegExp, string]> = [
  [/invalid login credentials/i, 'That email and password do not match an account.'],
  [
    /email not confirmed/i,
    'This Supabase project still requires email confirmation. Turn off “Confirm email” in Authentication → Sign In / Providers → Email, then try again.',
  ],
  [/user already registered/i, 'An account with this email already exists. Try signing in instead.'],
  [/password should be at least/i, 'Choose a password with at least 6 characters.'],
  [/unable to validate email/i, 'That email address does not look valid.'],
  [
    /rate limit|too many/i,
    'Supabase is rate-limiting sign-in attempts from this network. Wait a little, or raise the limits in Authentication → Rate Limits.',
  ],
  [/network|fetch/i, 'The connection dropped. Check your internet and try again.'],
]

function friendly(message: string): string {
  const hit = FRIENDLY.find(([pattern]) => pattern.test(message))
  return hit ? hit[1] : message
}

export function AuthScreen() {
  const { pushToast } = useStore()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!supabase) return
    setError('')
    const address = email.trim()
    if (!address || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Passwords need at least 6 characters.')
      return
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Those passwords do not match.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: address,
          password,
        })
        if (signUpError) {
          setError(friendly(signUpError.message))
          return
        }
        // With email confirmation off, signUp already returns a live session.
        // If the project still has confirmation enabled, sign in right away so
        // the account is usable — the session listener opens the dashboard.
        if (!data.session) {
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email: address,
            password,
          })
          if (signInError) {
            setError(friendly(signInError.message))
            return
          }
        }
        pushToast('Welcome to Hanami', 'Your garden now lives in PostgreSQL.', 'success')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: address,
          password,
        })
        if (signInError) {
          setError(friendly(signInError.message))
          return
        }
        pushToast('Signed in', 'Your saved garden is loading.', 'success')
      }
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : 'Sign-in failed.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <div className="w-full max-w-[400px]">
        <Brand />
        <div className="glass p-5 sm:p-6">
          <h1 className="font-display text-[23px] font-light leading-tight text-white">
            {mode === 'signin' ? 'Return to your garden' : 'Begin a garden of your own'}
          </h1>
          <p className="mt-1.5 text-[11.5px] font-light leading-relaxed text-mist-500">
            Tasks, deadlines, notes, reminders and every tree are stored in your private PostgreSQL
            account — not in this browser.
          </p>

          <div className="mt-4 flex rounded-xl border border-white/10 bg-[#fffaf6]/70 p-0.5">
            {(['signin', 'signup'] as const).map((key) => (
              <button
                key={key}
                onClick={() => {
                  setMode(key)
                  setError('')
                  setConfirmPassword('')
                }}
                className={cx(
                  'flex flex-1 items-center justify-center gap-1.5 rounded-[10px] px-3 py-2 text-[12px] transition',
                  mode === key
                    ? 'bg-[rgba(var(--accent-rgb)/0.16)] text-white'
                    : 'text-mist-500 hover:text-mist-200',
                )}
              >
                {key === 'signin' ? <LogIn size={13} /> : <UserPlus size={13} />}
                {key === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <LabeledField label="Email">
              <TextInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                autoFocus
              />
            </LabeledField>
            <LabeledField label="Password" hint={mode === 'signup' ? 'at least 6 characters' : undefined}>
              <TextInput
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </LabeledField>
            {mode === 'signup' && (
              <LabeledField label="Confirm password">
                <TextInput
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </LabeledField>
            )}

            {error && (
              <p className="rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-2 text-[11.5px] text-rose-300">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={busy}
              icon={busy ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
            >
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account & enter'}
            </Button>
          </form>

          <p className="mt-4 flex items-start gap-2 border-t border-white/8 pt-3 text-[10.5px] font-light leading-relaxed text-mist-600">
            <ShieldCheck size={13} className="mt-0.5 shrink-0 text-[rgb(var(--accent-rgb))]" />
            Row Level Security restricts every table to your own account. The service-role key is
            never part of this app.
          </p>
        </div>
      </div>
    </Shell>
  )
}

export function SetupScreen() {
  return (
    <Shell>
      <div className="w-full max-w-[560px]">
        <Brand />
        <div className="glass p-5 sm:p-7">
          <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-mist-500">
            <Database size={13} /> one-time setup
          </div>
          <h1 className="mt-2 font-display text-[24px] font-light text-white">
            Connect your Supabase project
          </h1>
          <p className="mt-1.5 text-[12px] font-light leading-relaxed text-mist-500">
            Hanami stores everything in PostgreSQL. Two steps connect this app to your project.
          </p>

          <ol className="mt-4 space-y-3">
            <li className="rounded-xl border border-white/8 bg-[#fffaf6]/70 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-mist-100">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[rgba(var(--accent-rgb)/0.18)] text-[10px] text-[rgb(var(--accent-rgb))]">
                  1
                </span>
                Create the tables
              </p>
              <p className="mt-1.5 text-[11.5px] font-light leading-relaxed text-mist-500">
                Open your Supabase project → <span className="text-mist-300">SQL Editor</span>, paste
                the contents of{' '}
                <code className="rounded bg-white/[0.06] px-1 py-0.5 text-[10.5px] text-mist-200">
                  supabase/migrations/0001_hanami_schema.sql
                </code>{' '}
                and run it. It creates the tables, policies, triggers and functions.
              </p>
            </li>
            <li className="rounded-xl border border-white/8 bg-[#fffaf6]/70 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-mist-100">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[rgba(var(--accent-rgb)/0.18)] text-[10px] text-[rgb(var(--accent-rgb))]">
                  2
                </span>
                Add the project keys
              </p>
              <p className="mt-1.5 text-[11.5px] font-light leading-relaxed text-mist-500">
                In <span className="text-mist-300">Project Settings → API</span>, copy the project
                URL and the <span className="text-mist-300">anon / publishable</span> key into{' '}
                <code className="rounded bg-white/[0.06] px-1 py-0.5 text-[10.5px] text-mist-200">
                  .env.local
                </code>{' '}
                at the project root:
              </p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-[#3d3229] px-3 py-2 text-[10.5px] leading-relaxed text-[#f6e7df]">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...`}
              </pre>
              <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-mist-600">
                <KeyRound size={11} /> Never use the service-role key in a frontend app.
              </p>
              <p className="mt-1.5 text-[10.5px] font-light leading-relaxed text-mist-600">
                In <span className="text-mist-400">Authentication → Sign In / Providers → Email</span>{' '}
                turn <span className="text-mist-400">Confirm email</span> off. Hanami signs new
                accounts in immediately — no verification mail, no link to follow.
              </p>
            </li>
          </ol>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => window.location.reload()} icon={<ArrowRight size={14} />}>
              Reload the app
            </Button>
            <span className="text-[10.5px] text-mist-600">
              Restart the dev server after changing .env.local.
            </span>
          </div>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-mist-600">
          <Leaf size={11} /> Supabase Postgres · Auth · Row Level Security
        </p>
      </div>
    </Shell>
  )
}

export function LoadErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <Shell>
      <div className="w-full max-w-[440px]">
        <Brand />
        <div className="glass p-6">
          <h1 className="font-display text-[21px] font-light text-white">The garden could not be reached</h1>
          <p className="mt-2 text-[12px] font-light leading-relaxed text-mist-500">
            Your data is safe in PostgreSQL — this device simply could not read it. Check your
            connection, then try again.
          </p>
          <p className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-2.5 py-2 text-[11px] text-rose-300">
            {message}
          </p>
          <div className="mt-4 flex gap-2">
            <Button
              variant="primary"
              disabled={busy}
              icon={busy ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
              onClick={() => {
                setBusy(true)
                onRetry()
                window.setTimeout(() => setBusy(false), 1200)
              }}
            >
              Try again
            </Button>
            <Button variant="ghost" onClick={() => window.location.reload()}>
              Reload page
            </Button>
          </div>
        </div>
      </div>
    </Shell>
  )
}
