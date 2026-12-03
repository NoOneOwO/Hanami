import { useState } from 'react'
import { format } from 'date-fns'
import {
  Bell,
  BellRing,
  Check,
  Download,
  Flower2,
  Info,
  Leaf,
  LogOut,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Volume2,
} from 'lucide-react'
import type { Accent, Category } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { CategoryCreator } from '../components/CategoryCreator'
import { ICONS, categoryIcon } from '../lib/icons'
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../lib/defaults'
import { fireNotification, notificationPermission } from '../lib/notify'
import { Button, IconButton, SectionHeading, TextInput, Toggle } from '../components/ui'
import { SyncBadge } from '../components/SyncBadge'
import { cx } from '../lib/utils'

const ACCENTS: Array<{ key: Accent; label: string; color: string }> = [
  { key: 'blossom', label: 'Blossom', color: '#e39cb0' },
  { key: 'sage', label: 'Sage', color: '#a2bd97' },
  { key: 'rose', label: 'Dusty rose', color: '#d59aa4' },
  { key: 'peach', label: 'Peach', color: '#efb49b' },
  { key: 'lavender', label: 'Lavender', color: '#c6b2d6' },
]

const PERMISSION_LABEL = {
  granted: 'Allowed — system notifications will ring.',
  denied: 'Blocked for this app. Reminders still appear inside Sakura Garden.',
  unsupported: 'Notifications are not available on this device.',
} as const

export function SettingsPage() {
  const {
    state,
    user,
    sync,
    signOut,
    reload,
    updateSettings,
    updateCategory,
    deleteCategory,
    requestNotifications,
    pushToast,
    exportData,
    importData,
    seedExamples,
    clearTasks,
  } = useStore()
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<Partial<Category>>({})
  const [permission, setPermission] = useState(() => notificationPermission())
  const [confirmClear, setConfirmClear] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const { navigate } = useUi()

  const beginEdit = (category: Category) => {
    setEditing(category.id)
    setDraft({ name: category.name, color: category.color, icon: category.icon })
  }

  const saveEdit = () => {
    if (!editing) return
    if (!draft.name?.trim()) {
      pushToast('Name required', 'A category needs a name to stay organised.', 'warning')
      return
    }
    updateCategory(editing, {
      name: draft.name.trim(),
      color: draft.color,
      icon: draft.icon,
    })
    setEditing(null)
    setDraft({})
    pushToast('Category updated', 'The new name, colour and icon are in place.', 'success')
  }

  const handleExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hanami-backup-${format(new Date(), 'yyyy-MM-dd')}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    pushToast('Backup downloaded', 'Keep this file somewhere safe.', 'success')
  }

  const handleImport = async (file: File) => {
    try {
      const text = await file.text()
      const result = importData(text)
      setImportMessage(result.ok ? 'Backup restored.' : result.error ?? 'Could not restore that file.')
    } catch {
      setImportMessage('That file could not be read.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">Settings</h1>
        <p className="mt-1 text-[12px] font-light text-mist-500">
          Shape Hanami around how you like to work. Everything is saved to this device.
        </p>
      </div>

      <section className="glass rounded-2xl p-4">
        <SectionHeading
          title="Account"
          subtitle="Your garden belongs to this account and is saved on this device"
          icon={<ShieldCheck size={12} />}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[12.5px] text-mist-200">
              {user ? `@${user.username}` : 'Signed in'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-mist-500">{user?.email}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-mist-500">
              <SyncBadge />
              {sync.pending > 0 && <span>· {sync.pending} queued</span>}
            </p>
            <p className="mt-1.5 max-w-md text-[10.5px] font-light leading-relaxed text-mist-600">
              Tasks, reminders, notes, deadlines and trees are saved for this account in this
              browser. Your profile picture and bio live here too.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="soft"
              icon={<UserRound size={13} />}
              onClick={() => navigate('profile')}
            >
              View profile
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={<RefreshCw size={13} />}
              onClick={() => {
                void reload()
                pushToast('Refreshing', 'Reading the latest copy from this device.', 'info')
              }}
            >
              Reload
            </Button>
            <Button size="sm" variant="ghost" icon={<LogOut size={13} />} onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <SectionHeading title="You" subtitle="Used only for the greeting on your dashboard" />
        <TextInput
          value={state.settings.name}
          onChange={(e) => updateSettings({ name: e.target.value })}
          placeholder="What should we call you?"
          maxLength={32}
          className="max-w-sm"
        />
      </section>

      <section className="glass rounded-2xl p-4">
        <SectionHeading title="Atmosphere" subtitle="Colour, motion and ambient detail" />
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Accent bloom</p>
            <div className="flex flex-wrap gap-2">
              {ACCENTS.map((accent) => (
                <button
                  key={accent.key}
                  onClick={() => updateSettings({ accent: accent.key })}
                  className={cx(
                    'flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[11.5px] transition',
                    state.settings.accent === accent.key
                      ? 'border-[rgba(var(--accent-rgb)/0.5)] bg-[rgba(var(--accent-rgb)/0.16)] text-white'
                      : 'border-white/10 text-mist-400 hover:border-white/25',
                  )}
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accent.color }} />
                  {accent.label}
                  {state.settings.accent === accent.key && <Check size={11} />}
                </button>
              ))}
            </div>
          </div>

          <Toggle
            checked={state.settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
            label="Reduced motion"
            description="Quietens the falling petals, swaying branches and all transitions across the app."
          />
          <Toggle
            checked={state.settings.particles}
            onChange={(v) => updateSettings({ particles: v })}
            label="Ambient garden"
            description="Falling petals, drifting pollen and the occasional butterfly."
          />
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <SectionHeading title="Notifications" subtitle="Reminders, delivered for real" icon={<Bell size={12} />} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] text-mist-200">{PERMISSION_LABEL[permission]}</p>
            <p className="mt-1 max-w-md text-[11px] font-light leading-relaxed text-mist-500">
              Hanami checks reminders every few seconds while a tab is open and stores a “fired”
              mark so nothing rings twice. Browsers cannot wake a closed website without a push
              server, so keep Hanami in a tab (pinned works well) for reminders to reach you.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="soft"
              size="sm"
              icon={<BellRing size={13} />}
              onClick={async () => {
                const result = await requestNotifications()
                setPermission(result === 'unsupported' ? 'unsupported' : result === 'granted' ? 'granted' : notificationPermission())
                pushToast(
                  result === 'granted' ? 'Notifications allowed' : 'Notifications not available',
                  result === 'granted'
                    ? 'Reminders will arrive as system notifications too.'
                    : 'Reminders still appear inside Hanami while it is open.',
                  result === 'granted' ? 'success' : 'warning',
                )
              }}
            >
              {permission === 'granted' ? 'Permission granted' : 'Enable notifications'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Volume2 size={13} />}
              onClick={async () => {
                const sent = await fireNotification(
                  'Sakura Garden test',
                  'If you can see this, reminders will reach you here.',
                )
                pushToast(
                  sent ? 'Test notification sent' : 'Notifications unavailable',
                  sent
                    ? 'Check your system notification centre.'
                    : 'Allow notifications for Sakura Garden in system settings first.',
                  sent ? 'success' : 'warning',
                )
              }}
            >
              Send test
            </Button>
          </div>
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <SectionHeading
          title="Categories"
          subtitle={`${state.categories.length} available · colour and icon appear on every card`}
          action={
            <Button size="sm" variant="soft" onClick={() => setShowNewCategory((v) => !v)} icon={<Plus size={12} />}>
              New
            </Button>
          }
        />
        {showNewCategory && (
          <div className="mb-3">
            <CategoryCreator onCreated={() => setShowNewCategory(false)} onCancel={() => setShowNewCategory(false)} />
          </div>
        )}
        <div className="space-y-1.5">
          {state.categories.map((category) => {
            const Icon = categoryIcon(category.icon)
            const taskCount = state.tasks.filter((t) => t.categoryId === category.id).length
            return (
              <div key={category.id} className="rounded-xl border border-white/7 bg-white/[0.02] px-3 py-2">
                {editing === category.id ? (
                  <div className="space-y-2.5 py-1">
                    <div className="flex items-center gap-2">
                      <Icon size={15} style={{ color: category.color }} />
                      <TextInput
                        value={draft.name ?? ''}
                        onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                        maxLength={28}
                        className="!py-1.5 text-[12px]"
                      />
                      <Button size="sm" variant="primary" onClick={saveEdit}>
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                        Cancel
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORY_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setDraft((d) => ({ ...d, color: c }))}
                          aria-label={`Colour ${c}`}
                          className={cx(
                            'h-5 w-5 rounded-full transition',
                            draft.color === c ? 'ring-2 ring-white/70' : 'hover:scale-110',
                          )}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {CATEGORY_ICONS.map((key) => {
                        const CatIcon = ICONS[key]
                        return (
                          <button
                            key={key}
                            onClick={() => setDraft((d) => ({ ...d, icon: key }))}
                            aria-label={key}
                            className={cx(
                              'flex h-6 w-6 items-center justify-center rounded-md border transition',
                              draft.icon === key
                                ? 'border-[rgba(var(--accent-rgb)/0.5)] bg-[rgba(var(--accent-rgb)/0.14)] text-white'
                                : 'border-white/8 text-mist-500 hover:text-white',
                            )}
                          >
                            <CatIcon size={11.5} />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                      style={{ borderColor: `${category.color}44`, backgroundColor: `${category.color}1a`, color: category.color }}
                    >
                      <Icon size={13.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] text-mist-200">{category.name}</p>
                      <p className="text-[10px] text-mist-600">
                        {taskCount} task{taskCount === 1 ? '' : 's'}
                        {category.custom ? ' · custom' : ' · default'}
                      </p>
                    </div>
                    <IconButton
                      label={`Edit ${category.name}`}
                      className="h-7 w-7 border-transparent bg-transparent text-mist-500 hover:text-white"
                      onClick={() => beginEdit(category)}
                    >
                      <Pencil size={12} />
                    </IconButton>
                    <IconButton
                      label={`Delete ${category.name}`}
                      className="h-7 w-7 border-transparent bg-transparent text-mist-500 hover:text-rose-300"
                      onClick={() => {
                        if (state.categories.length <= 1) {
                          pushToast('Keep one category', 'At least one category must remain.', 'warning')
                          return
                        }
                        deleteCategory(category.id)
                        pushToast('Category removed', `Tasks moved to another category.`, 'info')
                      }}
                    >
                      <Trash2 size={12} />
                    </IconButton>
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[10.5px] font-light text-mist-600">
          <Palette size={11} /> Deleting a category reassigns its tasks rather than deleting them.
        </p>
      </section>

      <section className="glass rounded-2xl p-4">
        <SectionHeading title="Your data" subtitle="Backups, examples and a clean slate" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={handleExport} icon={<Download size={13} />}>
            Export backup
          </Button>
          <label className="btn btn-soft btn-sm cursor-pointer">
            <Upload size={13} />
            Import backup
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleImport(file)
                e.target.value = ''
              }}
            />
          </label>
          <Button size="sm" variant="ghost" onClick={seedExamples} icon={<Sparkles size={13} />}>
            Add example tasks
          </Button>
          {confirmClear ? (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  clearTasks()
                  setConfirmClear(false)
                }}
              >
                Yes, delete tasks & trees
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="danger" onClick={() => setConfirmClear(true)} icon={<Trash2 size={13} />}>
              Clear all tasks
            </Button>
          )}
        </div>
        {importMessage && <p className="mt-2 text-[11px] text-mist-400">{importMessage}</p>}
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/7 pt-3 text-center">
          {[
            { label: 'Tasks', value: state.tasks.length },
            { label: 'Trees', value: state.trees.length },
            { label: 'Completed', value: state.tasks.filter((t) => t.completed).length },
          ].map((s) => (
            <div key={s.label}>
              <p className="font-display text-[17px] font-light text-white">{s.value}</p>
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-mist-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(227,156,176,0.4)] bg-[rgba(227,156,176,0.12)] text-[rgb(var(--accent-rgb))]">
            <Flower2 size={16} strokeWidth={1.6} />
          </span>
          <div>
            <p className="font-display text-[16px] font-light text-white">Hanami</p>
            <p className="mt-0.5 text-[11px] font-light leading-relaxed text-mist-500">
              A quiet spring garden for your tasks. Categories, notes, reminder history, completion
              records and your cherry grove are saved for your account on this device, and your
              profile is visible to other gardeners here.
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-mist-600">
              <Info size={10} /> Version 1.0 · {state.trees.length} trees standing
              <Leaf size={10} className="ml-1" />
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
