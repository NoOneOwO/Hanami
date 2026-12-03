import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { format, parseISO } from 'date-fns'
import {
  AtSign,
  CalendarDays,
  Camera,
  Check,
  Flower2,
  Leaf,
  Loader2,
  Mail,
  Pencil,
  Settings,
  Sparkles,
  Sprout,
  Trees,
  Trash2,
  Trophy,
  UserRound,
  X,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { UserAvatar } from '../components/UserAvatar'
import { MiniForest } from '../components/MiniForest'
import { globalBoard } from '../lib/social'
import { scoreFor, tierFor } from '../lib/score'
import { ScoreMeter, TierChip } from '../components/arena/shared'
import { AnimatedNumber } from '../components/AnimatedNumber'
import {
  Button,
  EmptyState,
  LabeledField,
  SectionHeading,
  TextArea,
  TextInput,
} from '../components/ui'
import { cx, formatDeadline } from '../lib/utils'

const MAX_AVATAR_BYTES = 8 * 1024 * 1024

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('That image could not be read.'))
    image.src = src
  })
}

/** Center-crops any picture into a square JPEG that fits in local storage. */
async function toSquareAvatar(file: File, size = 320): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser cannot process images.')
    const scale = Math.max(size / image.width, size / image.height)
    context.drawImage(
      image,
      (size - image.width * scale) / 2,
      (size - image.height * scale) / 2,
      image.width * scale,
      image.height * scale,
    )
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function Stat({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/7 bg-white/[0.02] px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.14em] text-mist-500">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-[20px] font-light text-white">{value}</p>
    </div>
  )
}

export function ProfilePage() {
  const { user, state, updateProfile, pushToast } = useStore()
  const { navigate } = useUi()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [rank, setRank] = useState<{ position: number; total: number } | null>(null)

  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [username, setUsername] = useState(user?.username ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    let live = true
    void globalBoard().then((board) => {
      if (!live) return
      const row = board.find((entry) => entry.user.id === user.id)
      setRank({ position: row?.rank ?? 1, total: board.length })
    })
    return () => {
      live = false
    }
  }, [user])

  if (!user) return null

  const score = scoreFor(state)
  const { tier, next, progress } = tierFor(score.total)
  const completed = state.tasks.filter((task) => task.completed)
  const recent = [...state.tasks]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)

  const resetDraft = () => {
    setDisplayName(user.displayName)
    setUsername(user.username)
    setBio(user.bio)
    setError('')
  }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await updateProfile({ displayName, username, bio })
      pushToast('Profile saved', 'Your profile is up to date.', 'success')
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.')
    } finally {
      setBusy(false)
    }
  }

  const pickAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file (JPG, PNG or WebP).')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError('That picture is larger than 8 MB. Try a smaller one.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const avatar = await toSquareAvatar(file)
      await updateProfile({ avatar })
      pushToast('Profile picture updated', 'Other gardeners will see it on your profile.', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that picture.')
    } finally {
      setBusy(false)
    }
  }

  const removeAvatar = async () => {
    setBusy(true)
    setError('')
    try {
      await updateProfile({ avatar: null })
      pushToast('Profile picture removed', 'Your initials are shown instead.', 'info')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove that picture.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">Profile</h1>
        <p className="mt-1 text-[12px] font-light text-mist-500">
          How you appear to other gardeners, and everything growing in your garden.
        </p>
      </div>

      <section className="glass rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <div className="relative">
            <UserAvatar src={user.avatar} name={user.displayName || user.username} size={92} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Upload profile picture"
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(227,156,176,0.55)] bg-[#fffaf6] text-[#b3788a] shadow-[0_8px_18px_-12px_rgba(120,80,90,0.9)] transition hover:scale-105"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void pickAvatar(event)}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate font-display text-[22px] font-light text-white">
                  {user.displayName || user.username}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mist-500">
                  <span className="inline-flex items-center gap-1">
                    <AtSign size={11} /> {user.username}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail size={11} /> {user.email}
                  </span>
                </p>
              </div>
              {!editing && (
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="soft"
                    icon={<Pencil size={13} />}
                    onClick={() => {
                      resetDraft()
                      setEditing(true)
                    }}
                  >
                    Edit profile
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Settings"
                    onClick={() => navigate('settings')}
                  >
                    <Settings size={13} />
                  </Button>
                </div>
              )}
            </div>

            <p className="mt-2 max-w-lg text-[12px] font-light leading-relaxed text-mist-400">
              {user.bio || 'No bio yet. A sentence about what you are working on helps others find you.'}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-mist-600">
              <CalendarDays size={11} /> Growing since{' '}
              {format(parseISO(user.createdAt), 'd MMM yyyy')}
            </p>
            {user.avatar && (
              <button
                type="button"
                onClick={() => void removeAvatar()}
                disabled={busy}
                className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-mist-500 underline decoration-dotted underline-offset-2 transition hover:text-rose-300"
              >
                <Trash2 size={10} /> remove picture
              </button>
            )}
          </div>
        </div>

        {editing && (
          <div className="mt-4 space-y-3 border-t border-white/8 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledField label="Display name">
                <TextInput
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Sakura"
                  maxLength={48}
                />
              </LabeledField>
              <LabeledField label="Username" hint="how people find you">
                <TextInput
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="sakura"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={24}
                />
              </LabeledField>
            </div>
            <LabeledField label="Bio" hint={`${bio.length}/280`}>
              <TextArea
                value={bio}
                onChange={(event) => setBio(event.target.value.slice(0, 280))}
                placeholder="A quiet corner of the garden, tending to small things."
                rows={3}
              />
            </LabeledField>
            {error && (
              <p className="rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-2 text-[11.5px] text-rose-300">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                icon={busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                onClick={() => void save()}
              >
                Save changes
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<X size={13} />}
                onClick={() => {
                  resetDraft()
                  setEditing(false)
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {!editing && error && (
          <p className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-2 text-[11.5px] text-rose-300">
            {error}
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Tasks" value={state.tasks.length} icon={<Flower2 size={10} />} />
        <Stat label="Completed" value={completed.length} icon={<Check size={10} />} />
        <Stat label="Trees" value={state.trees.length} icon={<Trees size={10} />} />
        <Stat label="Categories" value={state.categories.length} icon={<Leaf size={10} />} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <MiniForest trees={state.trees} onOpen={() => navigate('forest')} />

        <section className="glass flex flex-col rounded-2xl p-4">
          <SectionHeading
            title="Your standing"
            subtitle="Where your forest sits in the arena"
            icon={<Trophy size={12} />}
            action={
              <Button size="sm" variant="ghost" icon={<Sparkles size={12} />} onClick={() => navigate('arena')}>
                Arena
              </Button>
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-[30px] font-light leading-none text-white">
              <AnimatedNumber value={score.total} />
            </span>
            <span className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">forest score</span>
            <span className="ml-auto">
              <TierChip name={tier.name} color={tier.color} />
            </span>
          </div>
          <div className="mt-2">
            <ScoreMeter value={progress} max={100} color={tier.color} height={5} />
            <p className="mt-1 flex items-center justify-between text-[10px] text-mist-500">
              <span>{tier.name}</span>
              <span>{next ? `${(next.min - score.total).toLocaleString()} to ${next.name}` : 'peak tier'}</span>
            </p>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/8 pt-3 text-center">
            {[
              { label: 'Rank', value: rank ? `#${rank.position}` : '—' },
              { label: 'Weekly', value: `+${score.weekly.toLocaleString()}` },
              { label: 'Streak', value: `${score.streak}d` },
            ].map((item) => (
              <div key={item.label}>
                <p className="font-display text-[16px] font-light text-white">{item.value}</p>
                <p className="text-[9px] uppercase tracking-[0.14em] text-mist-500">{item.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-auto pt-2 text-[10px] font-light leading-relaxed text-mist-600">
            {rank && rank.total > 1
              ? `Out of ${rank.total} gardeners on this device. Every plant pushes you higher.`
              : 'Invite another gardener to start a rivalry.'}
          </p>
        </section>
      </div>

      <section className="glass rounded-2xl p-4">
        <SectionHeading
          title="Your content"
          subtitle="Recent tasks and the plants they grew"
          icon={<Sprout size={12} />}
        />
        {recent.length === 0 ? (
          <EmptyState
            compact
            icon={<UserRound size={18} />}
            title="Nothing here yet"
            description="Add your first task and it will show up on your profile."
          />
        ) : (
          <ul className="divide-y divide-white/7">
            {recent.map((task) => (
              <li key={task.id} className="flex items-center gap-3 py-2">
                <span
                  className={cx(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px]',
                    task.completed
                      ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700'
                      : 'border-white/10 bg-white/[0.03] text-mist-500',
                  )}
                >
                  {task.completed ? <Check size={11} /> : <Leaf size={10} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cx(
                      'truncate text-[12.5px]',
                      task.completed ? 'text-mist-400 line-through decoration-white/20' : 'text-mist-200',
                    )}
                  >
                    {task.title}
                  </p>
                  <p className="text-[10px] text-mist-600">
                    {task.completed && task.completedAt
                      ? `Planted ${format(parseISO(task.completedAt), 'd MMM')}`
                      : formatDeadline(task.deadline)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
