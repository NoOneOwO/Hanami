import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { SPRING_PANEL } from '../lib/motion'
import { cx } from '../lib/utils'

/* ── Button ─────────────────────────────────────────────────────────────── */
type ButtonVariant = 'primary' | 'soft' | 'ghost' | 'danger'

export function Button({
  variant = 'soft',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  icon?: ReactNode
}) {
  return (
    <button
      className={cx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', 'ring-soft', className)}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-mist-300 transition hover:border-white/20 hover:bg-white/[0.09] hover:text-white ring-soft',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/* ── Form primitives ────────────────────────────────────────────────────── */
export function FieldLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between gap-3">
      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-mist-400">
        {children}
      </span>
      {hint && <span className="text-[11px] font-light text-mist-500">{hint}</span>}
    </span>
  )
}

export function LabeledField({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <FieldLabel hint={hint}>{label}</FieldLabel>
      {children}
      {error && <span className="mt-1.5 block text-[11.5px] text-rose-300">{error}</span>}
    </label>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx('field', className)} {...rest} />
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('field', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx('field', className)} {...rest}>
      {children}
    </select>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description?: string
}) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer select-none">
        <span className="block text-sm text-mist-100">{label}</span>
        {description && <span className="mt-0.5 block text-xs font-light text-mist-500">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-300 ring-soft',
          checked
            ? 'border-transparent bg-[rgb(var(--accent-rgb))]'
            : 'border-white/15 bg-white/15',
        )}
      >
        <span
          className={cx(
            'absolute left-0.5 top-0.5 rounded-full bg-[#fffdf9] shadow transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
            checked ? 'translate-x-[22px]' : 'translate-x-0',
          )}
          style={{ height: 18, width: 18 }}
        />
      </button>
    </div>
  )
}

/* ── Segmented control ──────────────────────────────────────────────────── */
export interface SegmentOption<T extends string> {
  value: T
  label: string
  hint?: string
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  columns = 3,
  size = 'md',
}: {
  value: T
  onChange: (v: T) => void
  options: SegmentOption<T>[]
  columns?: number
  size?: 'sm' | 'md'
}) {
  const groupId = useId()
  return (
    <div
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cx(
              'relative rounded-xl border px-2.5 text-left transition-all duration-300 ring-soft',
              size === 'sm' ? 'py-1.5' : 'py-2.5',
              active
                ? 'border-[rgba(var(--accent-rgb)/0.45)] bg-[rgba(var(--accent-rgb)/0.13)] text-white'
                : 'border-white/8 bg-white/[0.025] text-mist-300 hover:border-white/16 hover:bg-white/[0.05]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${groupId}`}
                className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-[rgba(var(--accent-rgb)/0.4)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative block text-[13px] font-medium leading-tight">{option.label}</span>
            {option.hint && (
              <span className="relative mt-0.5 block text-[10.5px] font-light leading-tight text-mist-500">
                {option.hint}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/* ── Badge / chip ───────────────────────────────────────────────────────── */
export function Badge({
  children,
  color,
  className,
  icon,
}: {
  children: ReactNode
  color?: string
  className?: string
  icon?: ReactNode
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium tracking-wide',
        className,
      )}
      style={
        color
          ? { borderColor: `${color}44`, backgroundColor: `${color}1c`, color }
          : undefined
      }
    >
      {icon}
      {children}
    </span>
  )
}

/* ── Modal ──────────────────────────────────────────────────────────────── */
const ModalContext = createContext<{ close: () => void } | null>(null)
export const useModal = () => useContext(ModalContext)

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg' | 'xl'
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
          <div
            className="absolute inset-0 bg-[#5c4640]/25 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SPRING_PANEL}
            className={cx(
              'glass-deep relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[26px] sm:rounded-[26px]',
              size === 'xl' ? 'sm:max-w-5xl' : size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-xl',
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-xl font-light tracking-tight text-white">{title}</h2>
                {subtitle && <p className="mt-1 text-xs font-light text-mist-400">{subtitle}</p>}
              </div>
              <IconButton label="Close" onClick={onClose} className="border-white/10">
                <X size={16} />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <ModalContext.Provider value={{ close: onClose }}>{children}</ModalContext.Provider>
            </div>
            {footer && (
              <div className="border-t border-white/8 bg-white/[0.02] px-5 py-3.5 sm:px-6">{footer}</div>
            )}
          </motion.div>
    </motion.div>,
    document.body,
  )
}

/* ── Empty state ────────────────────────────────────────────────────────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
  compact,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] text-center',
        compact ? 'px-5 py-8' : 'px-6 py-14',
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[rgba(var(--accent-rgb)/0.08)] text-[rgb(var(--accent-rgb))]">
        {icon}
      </div>
      <p className="text-sm font-medium text-mist-100">{title}</p>
      <p className="mt-1 max-w-sm text-xs font-light leading-relaxed text-mist-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ── Progress bar ───────────────────────────────────────────────────────── */
export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-white/8', className)}>
      <motion.div
        className="h-full w-full origin-left rounded-full bg-[linear-gradient(90deg,var(--accent),var(--accent-soft))]"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.min(1, Math.max(0, value / 100)) }}
        transition={{ type: 'spring', stiffness: 140, damping: 24 }}
      />
    </div>
  )
}

/* ── Section heading ────────────────────────────────────────────────────── */
export function SectionHeading({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-[13px] font-medium uppercase tracking-[0.16em] text-mist-300">
          {icon}
          {title}
        </h3>
        {subtitle && <p className="mt-1 truncate text-xs font-light text-mist-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
