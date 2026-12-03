import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  BellPlus,
  Brain,
  CalendarClock,
  Check,
  CalendarDays,
  Clock3,
  Gauge,
  History,
  MessageSquarePlus,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { categoryIcon } from '../lib/icons'
import { clampImportance, levelColor, levelLabel, PLANT_LABEL, plantKindFor } from '../lib/importance'
import {
  classificationLabel,
  classificationMeaning,
  deadlineTone,
  fromLocalInputValue,
  isTaskOverdue,
  PRIORITY_LABEL,
  toLocalInputValue,
} from '../lib/utils'
import { Badge, Button, IconButton, LabeledField, Modal, TextArea, TextInput } from './ui'

export function TaskDetailModal() {
  const { detailId, closeTask, openComposer } = useUi()
  const {
    state,
    toggleComplete,
    deleteTask,
    addReminder,
    updateReminder,
    removeReminder,
    addNote,
    rescheduleTask,
    pushToast,
    requestNotifications,
  } = useStore()

  const task = state.tasks.find((t) => t.id === detailId) ?? null
  const [noteText, setNoteText] = useState('')
  const [rescheduling, setRescheduling] = useState(false)
  const [newDeadline, setNewDeadline] = useState('')
  const [reason, setReason] = useState('')
  const [newReminder, setNewReminder] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setNoteText('')
    setRescheduling(false)
    setConfirmDelete(false)
    setNewReminder('')
    setReason('')
    setError('')
    if (detailId) {
      const t = state.tasks.find((x) => x.id === detailId)
      const base = t?.deadline ? new Date(t.deadline) : new Date()
      base.setDate(base.getDate() + 2)
      base.setHours(20, 0, 0, 0)
      setNewDeadline(toLocalInputValue(base))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailId])

  if (!task) return null

  const category = state.categories.find((c) => c.id === task.categoryId)
  const CatIcon = categoryIcon(category?.icon ?? 'Sparkles')
  const tone = deadlineTone(task)
  const overdue = isTaskOverdue(task)

  const reminderSorted = [...task.reminders].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  )
  const upcomingReminders = reminderSorted.filter((r) => r.enabled && !r.firedAt)
  const notesSorted = [...task.notes].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

  const submitReschedule = () => {
    if (!newDeadline) {
      setError('Choose a new date and time.')
      return
    }
    const iso = fromLocalInputValue(newDeadline)
    if (!iso) {
      setError('That date is not valid.')
      return
    }
    if (new Date(iso).getTime() < Date.now() - 60_000) {
      setError('A new deadline should be in the future.')
      return
    }
    rescheduleTask(task.id, iso, reason)
    setReason('')
    setRescheduling(false)
    setError('')
    pushToast('Deadline moved', `“${task.title}” now ends ${format(parseISO(iso), 'd MMM · HH:mm')}.`, 'success')
  }

  const submitReminder = () => {
    const iso = fromLocalInputValue(newReminder)
    if (!iso) {
      setError('Choose a reminder date and time.')
      return
    }
    if (new Date(iso).getTime() < Date.now() - 60_000) {
      setError('Reminders must be in the future.')
      return
    }
    addReminder(task.id, iso)
    setNewReminder('')
    setError('')
    pushToast('Reminder set', format(parseISO(iso), "EEE d MMM 'at' HH:mm"), 'info')
  }

  return (
    <Modal
      open={!!task}
      onClose={closeTask}
      title={task.title}
      subtitle={classificationLabel(task)}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button
              variant="soft"
              size="sm"
              icon={<Pencil size={13} />}
              onClick={() => {
                closeTask()
                openComposer(task)
              }}
            >
              Edit
            </Button>
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 size={13} />}
                  onClick={() => {
                    deleteTask(task.id)
                    pushToast('Task removed', `“${task.title}” was deleted.`, 'info')
                    closeTask()
                  }}
                >
                  Confirm delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Keep
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 size={13} />}
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </Button>
            )}
          </div>
          <Button
            variant={task.completed ? 'soft' : 'primary'}
            size="sm"
            icon={task.completed ? <RotateCcw size={13} /> : <Check size={14} />}
            onClick={() => toggleComplete(task.id)}
          >
            {task.completed ? 'Reopen task' : 'Mark complete'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {overdue && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300/25 bg-amber-300/[0.07] px-3.5 py-3">
            <AlertTriangle size={16} className="shrink-0 text-amber-200" />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] text-amber-100">Deadline missed. Consider setting a new deadline ASAP.</p>
              <p className="mt-0.5 text-[11px] font-light text-amber-200/60">
                Original deadline {task.originalDeadline ? format(parseISO(task.originalDeadline), 'd MMM · HH:mm') : '—'} · now {tone.sub}
              </p>
            </div>
            <Button size="sm" variant="soft" onClick={() => setRescheduling(true)} icon={<CalendarClock size={13} />}>
              Reschedule
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Badge color={category?.color} icon={<CatIcon size={11} />}>
            {category?.name ?? 'Uncategorised'}
          </Badge>
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium"
            style={{
              borderColor: `${levelColor(task.importance)}66`,
              backgroundColor: `${levelColor(task.importance)}1f`,
              color: levelColor(task.importance),
            }}
            title={`Importance ${clampImportance(task.importance)}/10 — grows ${PLANT_LABEL[
              plantKindFor(task.importance)
            ].toLowerCase()}`}
          >
            <Sparkles size={10} />
            {levelLabel(task.importance)} · {clampImportance(task.importance)}/10
          </span>
          <Badge className="border-white/10 bg-white/[0.05] text-mist-300">
            {PRIORITY_LABEL[task.priority]} priority
          </Badge>
          <Badge
            className={
              task.completed
                ? 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200'
                : tone.tone === 'overdue'
                  ? 'border-rose-300/25 bg-rose-300/10 text-rose-200'
                  : 'border-white/10 bg-white/[0.05] text-mist-300'
            }
            icon={task.completed ? <Check size={10} /> : <CalendarClock size={10} />}
          >
            {task.completed ? tone.label : `${tone.label} · ${tone.sub}`}
          </Badge>
          {task.postponed > 0 && (
            <Badge className="border-amber-300/20 bg-amber-300/10 text-amber-200">
              rescheduled {task.postponed}×
            </Badge>
          )}
        </div>

        {task.description && (
          <p className="whitespace-pre-wrap text-[13px] font-light leading-relaxed text-mist-300">
            {task.description}
          </p>
        )}

        {/* classification */}
        <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-3.5">
          <p className="mb-2.5 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
            <Sparkles size={11.5} className="text-[rgb(var(--accent-rgb))]" /> Classification
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: Gauge, label: 'Effort', value: task.effort },
              { icon: Clock3, label: 'Time', value: task.time },
              { icon: Brain, label: 'Difficulty', value: task.difficulty },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-white/8 bg-[#fffaf6] px-2.5 py-2">
                <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-mist-500">
                  <Icon size={10} /> {label}
                </p>
                <p className="mt-0.5 text-[12.5px] capitalize text-mist-100">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[11.5px] font-light leading-relaxed text-mist-400">
            {classificationMeaning(task)}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-mist-500">
            <span>Created {format(parseISO(task.createdAt), 'd MMM yyyy · HH:mm')}</span>
            {task.originalDeadline && (
              <span>Original deadline {format(parseISO(task.originalDeadline), 'd MMM yyyy · HH:mm')}</span>
            )}
            {task.completedAt && (
              <span className="text-emerald-200/80">Completed {format(parseISO(task.completedAt), 'd MMM yyyy · HH:mm')}</span>
            )}
          </p>
        </div>

        {/* reschedule */}
        {(rescheduling || task.history.length > 0) && (
          <div className="border-t border-white/7 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
                <History size={11.5} /> Deadline changes
              </p>
              {!rescheduling && (
                <button
                  onClick={() => setRescheduling(true)}
                  className="text-[10.5px] text-mist-500 underline decoration-dotted underline-offset-2 hover:text-white"
                >
                  reschedule
                </button>
              )}
            </div>

            {task.history.length > 0 && (
              <ol className="mb-3 space-y-2 border-l border-white/10 pl-3">
                {[...task.history].reverse().map((h) => (
                  <li key={h.id} className="relative text-[11.5px]">
                    <span className="absolute -left-[17px] top-1.5 h-1.5 w-1.5 rounded-full bg-[rgb(var(--accent-rgb))]" />
                    <p className="flex flex-wrap items-center gap-1 text-mist-300">
                      <span>{h.from ? format(parseISO(h.from), 'd MMM · HH:mm') : 'No deadline'}</span>
                      <ArrowRight size={11} className="shrink-0 text-mist-500" aria-hidden />
                      <span className="text-mist-100">{format(parseISO(h.to), 'd MMM · HH:mm')}</span>
                    </p>
                    {h.reason && <p className="mt-0.5 font-light text-mist-500">{h.reason}</p>}
                    <p className="text-[10px] text-mist-600">changed {format(parseISO(h.at), 'd MMM yyyy · HH:mm')}</p>
                  </li>
                ))}
              </ol>
            )}

            {rescheduling && (
              <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <LabeledField label="New deadline">
                    <TextInput
                      type="datetime-local"
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                    />
                  </LabeledField>
                  <LabeledField label="Reason" hint="kept in history">
                    <TextInput
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. Other academic work took longer"
                    />
                  </LabeledField>
                </div>
                {error && <p className="mt-2 text-[11px] text-rose-300">{error}</p>}
                <div className="mt-2.5 flex gap-2">
                  <Button size="sm" variant="primary" onClick={submitReschedule}>
                    Set new deadline
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRescheduling(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* reminders */}
        <div className="border-t border-white/7 pt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
              <Bell size={11.5} /> Reminders
            </p>
            <button
              onClick={async () => {
                const result = await requestNotifications()
                pushToast(
                  result === 'granted' ? 'Browser notifications on' : 'Notifications unavailable',
                  result === 'granted'
                    ? 'Reminders will also appear as system notifications.'
                    : 'Reminders still appear here while Hanami is open.',
                  result === 'granted' ? 'success' : 'warning',
                )
              }}
              className="text-[10.5px] text-mist-500 underline decoration-dotted underline-offset-2 hover:text-white"
            >
              browser alerts
            </button>
          </div>

          {reminderSorted.length === 0 && (
            <p className="mb-2 text-[11.5px] font-light text-mist-500">
              No reminders yet. Add one so this task finds you at the right moment.
            </p>
          )}

          <div className="space-y-1.5">
            {reminderSorted.map((r) => {
              const fired = Boolean(r.firedAt)
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/7 bg-white/[0.02] px-2 py-1.5"
                >
                  <TextInput
                    type="datetime-local"
                    value={toLocalInputValue(new Date(r.at))}
                    onChange={(e) =>
                      updateReminder(task.id, r.id, { at: e.target.value ? new Date(e.target.value).toISOString() : r.at })
                    }
                    className="!w-auto flex-1 !border-transparent !bg-transparent !px-1 !py-1 text-[11.5px]"
                  />
                  <span
                    className={
                      fired
                        ? 'text-[10px] text-mist-600'
                        : r.enabled
                          ? 'text-[10px] text-emerald-200/70'
                          : 'text-[10px] text-mist-600'
                    }
                  >
                    {fired ? `rang ${format(parseISO(r.firedAt as string), 'd MMM · HH:mm')}` : r.enabled ? 'scheduled' : 'off'}
                  </span>
                  <button
                    onClick={() => updateReminder(task.id, r.id, { enabled: !r.enabled, firedAt: null })}
                    aria-label={r.enabled ? 'Disable reminder' : 'Enable reminder'}
                    className="text-mist-500 transition hover:text-white"
                  >
                    {r.enabled ? <Bell size={12.5} /> : <BellOff size={12.5} />}
                  </button>
                  <button
                    onClick={() => removeReminder(task.id, r.id)}
                    aria-label="Delete reminder"
                    className="text-mist-500 transition hover:text-rose-300"
                  >
                    <Trash2 size={12.5} />
                  </button>
                </div>
              )
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <TextInput
              type="datetime-local"
              value={newReminder}
              onChange={(e) => setNewReminder(e.target.value)}
              className="!w-auto flex-1 text-[11.5px]"
            />
            <Button size="sm" variant="soft" onClick={submitReminder} icon={<BellPlus size={13} />}>
              Add
            </Button>
            {upcomingReminders.length > 0 && !newReminder && (
              <span className="w-full text-[10.5px] text-mist-500">
                Next ring {format(parseISO(upcomingReminders[0].at), "EEE d MMM 'at' HH:mm")}
              </span>
            )}
          </div>
        </div>

        {/* notes */}
        <div className="border-t border-white/7 pt-4">
          <p className="mb-2 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-400">
            <StickyNote size={11.5} /> Notes & comments
            <span className="ml-auto normal-case tracking-normal text-[10px] text-mist-600">
              {task.notes.length} saved
            </span>
          </p>

          <div className="flex flex-col gap-2">
            <TextArea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Why this slipped, how it's going, what to do next…"
              className="!min-h-[68px] text-[12.5px]"
              maxLength={800}
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="soft"
                icon={<MessageSquarePlus size={13} />}
                disabled={!noteText.trim()}
                onClick={() => {
                  addNote(task.id, noteText)
                  setNoteText('')
                }}
              >
                Add note
              </Button>
            </div>
          </div>

          <div className="mt-2 space-y-1.5">
            {notesSorted.map((note) => (
              <div key={note.id} className="rounded-xl border border-white/7 bg-white/[0.02] px-3 py-2">
                <div className="flex items-center gap-2 text-[10px] text-mist-500">
                  <CalendarDays size={10} />
                  {format(parseISO(note.createdAt), 'd MMM yyyy · HH:mm')}
                  {note.kind === 'postpone' && (
                    <span className="rounded-full bg-amber-300/10 px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider text-amber-200/80">
                      reschedule reason
                    </span>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-[12px] font-light leading-relaxed text-mist-200">
                  {note.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {!rescheduling && task.history.length === 0 && !overdue && (
          <div className="flex items-center gap-2 border-t border-white/7 pt-3">
            <IconButton label="Reschedule task" onClick={() => setRescheduling(true)}>
              <Plus size={13} />
            </IconButton>
            <p className="text-[11px] font-light text-mist-500">
              Need more time? Move the deadline and keep the original in history.
            </p>
          </div>
        )}
      </div>
    </Modal>
  )
}
