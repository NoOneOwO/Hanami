import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  AtSign,
  Flower2,
  Leaf,
  Loader2,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { signIn, signUp } from '../lib/auth'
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

export function AuthScreen() {
  const { pushToast } = useStore()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setError('')
    if (password.length < 8) {
      setError('Passwords need at least 8 characters.')
      return
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Those passwords do not match.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        await signUp({ username, email, password })
        pushToast('Welcome to Hanami', `Your garden is ready, @${username.trim()}.`, 'success')
      } else {
        await signIn(username, password)
        pushToast('Signed in', 'Your saved garden is loading.', 'success')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.')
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
            Your own account, signed in with a password and a secure session token. Tasks, notes and
            every tree stay private to you.
          </p>

          <div className="mt-4 flex rounded-xl border border-white/10 bg-[#fffaf6]/70 p-0.5">
            {(['signin', 'signup'] as const).map((key) => (
              <button
                key={key}
                type="button"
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
            <LabeledField
              label={mode === 'signin' ? 'Username or email' : 'Username'}
              hint={mode === 'signup' ? 'letters, numbers, _' : undefined}
            >
              <TextInput
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={mode === 'signin' ? 'sakura or you@example.com' : 'sakura'}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
              />
            </LabeledField>

            {mode === 'signup' && (
              <LabeledField label="Email">
                <TextInput
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </LabeledField>
            )}

            <LabeledField label="Password" hint={mode === 'signup' ? 'at least 8 characters' : undefined}>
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

          <div className="mt-4 space-y-1.5 border-t border-white/8 pt-3 text-[10.5px] font-light leading-relaxed text-mist-600">
            <p className="flex items-start gap-2">
              <ShieldCheck size={13} className="mt-0.5 shrink-0 text-[rgb(var(--accent-rgb))]" />
              Passwords are salted and hashed with PBKDF2-SHA256. Sessions are signed JWTs kept on
              this device.
            </p>
            <p className="flex items-start gap-2">
              <AtSign size={13} className="mt-0.5 shrink-0 text-[rgb(var(--accent-rgb))]" />
              Your username is how other gardeners find and view your profile.
            </p>
          </div>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-mist-600">
          <Leaf size={11} /> <Mail size={11} /> Your email is never shown on your public profile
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
          <h1 className="font-display text-[21px] font-light text-white">The garden could not be opened</h1>
          <p className="mt-2 text-[12px] font-light leading-relaxed text-mist-500">
            Your data is still on this device — it simply could not be read just now. Try again.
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
