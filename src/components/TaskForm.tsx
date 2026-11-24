import { useEffect, useMemo, useState } from 'react'
import { BellPlus, CalendarDays, Layers, Plus, Sparkles, Trash2 } from 'lucide-react'
import type { Difficulty, Effort, Priority, TimeNeed } from '../types'
import { useStore } from '../store/AppStore'
import { useUi } from '../store/UiProvider'
import { categoryIcon } from '../lib/icons'
import {
  classificationLabel,
  classificationMeaning,
  cx,
  DIFFICULTY_HINT,
  DIFFICULTY_LABEL,
  EFFORT_HINT,
  EFFORT_LABEL,
  fromLocalInputValue,
  PRIORITY_LABEL,
  TIME_HINT,
  TIME_LABEL,
  toLocalInputValue,
  uid,
} from '../lib/utils'
import {
  Button,
  FieldLabel,
  IconButton,
  LabeledField,
  Modal,
  Segmented,
  TextArea,
  TextInput,
} from './ui'
import { CategoryCreator } from './CategoryCreator'
import {
  clampImportance,
  IMPORTANCE_SCALE,
  importanceLevel,
  LEVEL_HINT,
  levelColor,
  levelLabel,
  PLANT_LABEL,
  plantKindFor,
} from '../lib/importance'

interface ReminderDraft {
  id?: string
  at: string
  firedAt?: string | null
}

const effortOptions = (['low', 'medium', 'high'] as Effort[]).map((value) => ({
  value,
  label: `${EFFORT_LABEL[value]}`,
  hint: EFFORT_HINT[value],
}))
const timeOptions = (['short', 'medium', 'long'] as TimeNeed[]).map((value) => ({
  value,
  label: `${TIME_LABEL[value]}`,
  hint: TIME_HINT[value],
}))
const difficultyOptions = (['easy', 'moderate', 'difficult'] as Difficulty[]).map((value) => ({
  value,
  label: DIFFICULTY_LABEL[value],
  hint: DIFFICULTY_HINT[value],
}))
const priorityOptions = (['low', 'medium', 'high'] as Priority[]).map((value) => ({
  value,
  label: PRIORITY_LABEL[value],
}))

function futureIso(days: number, hour: number, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d
}

export function TaskFormModal() {
  const { composer, closeComposer } = useUi()
  const { state, addTask, updateTask, pushToast, requestNotifications } = useStore()
  const editing = composer.task

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState(state.categories[0]?.id ?? '')
  const [effort, setEffort] = useState<Effort>('medium')
  const [time, setTime] = useState<TimeNeed>('medium')
  const [difficulty, setDifficulty] = useState<Difficulty>('moderate')
  const [priority, setPriority] = useState<Priority>('medium')
  const [importance, setImportance] = useState(5)
  const [deadline, setDeadline] = useState('')
  const [reminders, setReminders] = useState<ReminderDraft[]>([])
  const [showCategoryCreator, setShowCategoryCreator] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!composer.open) return
    setShowCategoryCreator(false)
    setErrors({})
    if (editing) {
      setTitle(editing.title)
      setDescription(editing.description)
      setCategoryId(editing.categoryId)
      setEffort(editing.effort)
      setTime(editing.time)
      setDifficulty(editing.difficulty)
      setPriority(editing.priority)
      setImportance(clampImportance(editing.importance))
      setDeadline(editing.deadline ? toLocalInputValue(new Date(editing.deadline)) : '')
      setReminders(editing.reminders.map((r) => ({ id: r.id, at: toLocalInputValue(new Date(r.at)), firedAt: r.firedAt ?? null })))
    } else {
      setTitle('')
      setDescription('')
      setCategoryId(state.categories[0]?.id ?? '')
      setEffort('medium')
      setTime('medium')
      setDifficulty('moderate')
      setPriority('medium')
      setImportance(5)
      setDeadline(toLocalInputValue(futureIso(1, 18)))
      setReminders([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composer.open, composer.task?.id])

  const preview = useMemo(() => ({ effort, time, difficulty }), [effort, time, difficulty])

  const addReminderDraft = (date: Date | null) => {
    setReminders((prev) => [...prev, { at: toLocalInputValue(date ?? futureIso(1, 17)) }])
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = 'Give this task a name.'
    else if (title.trim().length > 120) next.title = 'Keep the title under 120 characters.'
    if (!categoryId) next.category = 'Choose a category.'
    if (deadline) {
      const iso = fromLocalInputValue(deadline)
      if (!iso) next.deadline = 'That deadline is not a valid date.'
    }
    reminders.forEach((r) => {
      const iso = fromLocalInputValue(r.at)
      // Reminders that already exist may sit in the past — they are history.
      if (!iso) next.reminders = 'Every reminder needs a valid date and time.'
      else if (!r.id && new Date(iso).getTime() < Date.now() - 60_000)
        next.reminders = 'New reminders must be set in the future.'
    })
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = () => {
    if (!validate()) return
    const deadlineIso = deadline ? fromLocalInputValue(deadline) : null
    const builtReminders = reminders
      .map((r) => {
        const at = fromLocalInputValue(r.at)
        if (!at) return null
        const existing = editing?.reminders.find((x) => x.id === r.id)
        return {
          id: r.id ?? uid(),
          at,
          enabled: true,
          firedAt: existing && existing.at === at ? existing.firedAt ?? null : null,
        }
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)

    if (editing) {
      const deadlineChanged = (editing.deadline ?? null) !== deadlineIso
      const history = deadlineChanged && deadlineIso
        ? [
            ...editing.history,
            {
              id: uid(),
              from: editing.deadline,
              to: deadlineIso,
              reason: 'Deadline adjusted in the task editor.',
              at: new Date().toISOString(),
            },
          ]
        : editing.history
      updateTask(editing.id, {
        title: title.trim(),
        description: description.trim(),
        categoryId,
        effort,
        time,
        difficulty,
        priority,
        importance,
        deadline: deadlineIso,
        originalDeadline: editing.originalDeadline ?? editing.deadline,
        reminders: builtReminders,
        history,
      })
      pushToast('Task updated', `“${title.trim()}” now reflects your changes.`, 'success')
    } else {
      addTask({
        title,
        description,
        categoryId,
        effort,
        time,
        difficulty,
        priority,
        importance,
        deadline: deadlineIso,
        reminders: builtReminders.map((r) => r.at),
      })
      pushToast('Task planted', `“${title.trim()}” is on your list.`, 'success')
    }
    closeComposer()
  }

  return (
    <Modal
      open={composer.open}
      onClose={closeComposer}
      title={editing ? 'Edit task' : 'Plant a new task'}
      subtitle={
        editing
          ? 'Adjust the details, classification or reminders.'
          : 'Three small choices describe how this task asks to be done.'
      }
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-[11px] font-light text-mist-500 sm:block">
            Saved automatically to your database.
          </p>
          <div className="flex w-full gap-2 sm:w-auto">
            <Button variant="ghost" onClick={closeComposer} className="flex-1 sm:flex-none">
              Cancel
            </Button>
            <Button variant="primary" onClick={submit} className="flex-1 sm:flex-none">
              {editing ? 'Save changes' : 'Add task'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <LabeledField label="Task title" error={errors.title}>
          <TextInput
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setErrors((prev) => ({ ...prev, title: '' }))
            }}
            placeholder="What would you like to move forward?"
            maxLength={120}
            autoFocus
          />
        </LabeledField>

        <LabeledField label="Details" hint="optional">
          <TextArea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes, links, or the first small step…"
            maxLength={1200}
          />
        </LabeledField>

        <div>
          <FieldLabel hint="pick one">Category</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {state.categories.map((category) => {
              const Icon = categoryIcon(category.icon)
              const active = category.id === categoryId
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => {
                    setCategoryId(category.id)
                    setErrors((prev) => ({ ...prev, category: '' }))
                  }}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[12px] transition-all duration-200 ring-soft',
                    active ? 'text-white' : 'border-white/8 bg-white/[0.03] text-mist-400 hover:text-white',
                  )}
                  style={
                    active
                      ? {
                          borderColor: `${category.color}88`,
                          backgroundColor: `${category.color}22`,
                          boxShadow: `0 0 18px -8px ${category.color}`,
                        }
                      : undefined
                  }
                >
                  <Icon size={12} style={{ color: category.color }} />
                  {category.name}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setShowCategoryCreator((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/15 px-2.5 py-1.5 text-[12px] text-mist-500 transition hover:border-white/30 hover:text-white"
            >
              <Plus size={12} /> New
            </button>
          </div>
          {errors.category && <p className="mt-1.5 text-[11.5px] text-rose-300">{errors.category}</p>}
          {showCategoryCreator && (
            <div className="mt-2.5">
              <CategoryCreator
                onCreated={(c) => {
                  setCategoryId(c.id)
                  setShowCategoryCreator(false)
                }}
                onCancel={() => setShowCategoryCreator(false)}
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/8 bg-[linear-gradient(160deg,rgba(var(--accent-rgb)/0.07),rgba(255,255,255,0.015))] p-3.5">
          <div className="mb-3 flex items-center gap-2">
            <Layers size={14} className="text-[rgb(var(--accent-rgb))]" />
            <span className="text-[11px] uppercase tracking-[0.16em] text-mist-300">
              Task classification
            </span>
            <span className="ml-auto text-[10px] text-mist-500">3 × 3 × 3</span>
          </div>

          <div className="space-y-3">
            <div>
              <FieldLabel>Effort required</FieldLabel>
              <Segmented options={effortOptions} value={effort} onChange={setEffort} />
            </div>
            <div>
              <FieldLabel>Time required</FieldLabel>
              <Segmented options={timeOptions} value={time} onChange={setTime} />
            </div>
            <div>
              <FieldLabel>Difficulty level</FieldLabel>
              <Segmented options={difficultyOptions} value={difficulty} onChange={setDifficulty} />
            </div>
          </div>

          <div className="mt-3.5 rounded-xl border border-[rgba(var(--accent-rgb)/0.25)] bg-[#fffaf6] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-[rgb(var(--accent-rgb))]">
              <Sparkles size={12} />
              {classificationLabel(preview)}
            </p>
            <p className="mt-1 text-[11.5px] font-light leading-relaxed text-mist-400">
              {classificationMeaning(preview)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[linear-gradient(160deg,rgba(var(--accent-rgb)/0.06),rgba(255,255,255,0.015))] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <FieldLabel hint="1 – 10 · required">Importance score</FieldLabel>
            <span
              className="mb-1.5 rounded-full px-2 py-0.5 text-[11px]"
              style={{ backgroundColor: `${levelColor(importance)}22`, color: levelColor(importance) }}
            >
              {levelLabel(importance)} · {importance}/10
            </span>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {IMPORTANCE_SCALE.map((score) => {
              const active = score === importance
              return (
                <button
                  key={score}
                  type="button"
                  onClick={() => setImportance(score)}
                  aria-pressed={active}
                  aria-label={`Importance ${score} of 10`}
                  className={cx(
                    'aspect-square rounded-lg border text-[12px] transition-all duration-200',
                    active ? 'text-white' : 'border-white/10 bg-white/[0.03] text-mist-500 hover:text-white',
                  )}
                  style={
                    active
                      ? {
                          borderColor: `${levelColor(score)}aa`,
                          backgroundColor: `${levelColor(score)}33`,
                          boxShadow: `0 0 16px -7px ${levelColor(score)}`,
                        }
                      : undefined
                  }
                >
                  {score}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-[11px] font-light leading-relaxed text-mist-500">
            {LEVEL_HINT[importanceLevel(importance)]} Completing this task grows{' '}
            {PLANT_LABEL[plantKindFor(importance)].toLowerCase()}.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Priority</FieldLabel>
            <Segmented options={priorityOptions} value={priority} onChange={setPriority} size="sm" />
          </div>
          <LabeledField label="Deadline" hint="optional" error={errors.deadline}>
            <TextInput
              type="datetime-local"
              value={deadline}
              onChange={(e) => {
                setDeadline(e.target.value)
                setErrors((prev) => ({ ...prev, deadline: '' }))
              }}
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[
                { label: 'Tonight', date: futureIso(0, 21) },
                { label: 'Tomorrow', date: futureIso(1, 18) },
                { label: 'In 3 days', date: futureIso(3, 18) },
                { label: 'Next week', date: futureIso(7, 18) },
              ].map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => setDeadline(toLocalInputValue(q.date))}
                  className="rounded-md border border-white/8 px-1.5 py-0.5 text-[10px] text-mist-400 transition hover:border-white/20 hover:text-white"
                >
                  {q.label}
                </button>
              ))}
              {deadline && (
                <button
                  type="button"
                  onClick={() => setDeadline('')}
                  className="rounded-md px-1.5 py-0.5 text-[10px] text-mist-500 transition hover:text-rose-300"
                >
                  Clear
                </button>
              )}
            </div>
          </LabeledField>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <FieldLabel hint="optional">Reminders</FieldLabel>
            <button
              type="button"
              onClick={async () => {
                const result = await requestNotifications()
                if (result === 'denied') pushToast('Notifications blocked', 'Reminders will still appear inside the app.', 'warning')
              }}
              className="mb-1.5 text-[10.5px] text-mist-500 underline decoration-dotted underline-offset-2 transition hover:text-white"
            >
              enable browser alerts
            </button>
          </div>

          <div className="space-y-1.5">
            {reminders.map((reminder, index) => (
              <div key={reminder.id ?? `new-${index}`} className="flex items-center gap-2">
                <BellPlus size={13} className="shrink-0 text-mist-500" />
                <TextInput
                  type="datetime-local"
                  value={reminder.at}
                  onChange={(e) =>
                    setReminders((prev) =>
                      prev.map((r, i) => (i === index ? { ...r, at: e.target.value } : r)),
                    )
                  }
                />
                <IconButton
                  label="Remove reminder"
                  onClick={() => setReminders((prev) => prev.filter((_, i) => i !== index))}
                >
                  <Trash2 size={13} />
                </IconButton>
              </div>
            ))}
          </div>
          {errors.reminders && <p className="mt-1.5 text-[11.5px] text-rose-300">{errors.reminders}</p>}

          <div className="mt-1.5 flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => addReminderDraft(null)}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-[10.5px] text-mist-400 transition hover:border-white/25 hover:text-white"
            >
              <Plus size={11} /> Add reminder
            </button>
            {deadline && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const iso = fromLocalInputValue(deadline)
                    if (iso) addReminderDraft(new Date(new Date(iso).getTime() - 30 * 60_000))
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-[10.5px] text-mist-400 transition hover:border-white/25 hover:text-white"
                >
                  <CalendarDays size={11} /> 30 min before
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const iso = fromLocalInputValue(deadline)
                    if (iso) addReminderDraft(new Date(iso))
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-[10.5px] text-mist-400 transition hover:border-white/25 hover:text-white"
                >
                  <CalendarDays size={11} /> At deadline
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
