import { useState } from 'react'
import { Plus, Check, X } from 'lucide-react'
import type { Category } from '../types'
import { useStore } from '../store/AppStore'
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../lib/defaults'
import { ICONS } from '../lib/icons'
import { cx } from '../lib/utils'
import { Button, TextInput } from './ui'

export function CategoryCreator({
  onCreated,
  onCancel,
}: {
  onCreated?: (category: Category) => void
  onCancel?: () => void
}) {
  const { addCategory, pushToast } = useStore()
  const [name, setName] = useState('')
  const [color, setColor] = useState(CATEGORY_COLORS[0])
  const [icon, setIcon] = useState(CATEGORY_ICONS[0])
  const [error, setError] = useState('')

  const create = () => {
    if (!name.trim()) {
      setError('A category needs a name.')
      return
    }
    const category = addCategory({ name: name.trim(), color, icon })
    pushToast('Category created', `“${category.name}” is ready to use.`, 'success')
    setName('')
    setError('')
    onCreated?.(category)
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[0.16em] text-mist-400">New category</span>
        {onCancel && (
          <button
            onClick={onCancel}
            className="text-mist-500 transition hover:text-white"
            aria-label="Cancel"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="mt-2.5 space-y-3">
        <TextInput
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              create()
            }
          }}
          placeholder="e.g. Music practice"
          maxLength={28}
        />
        {error && <p className="text-[11px] text-rose-300">{error}</p>}

        <div>
          <p className="mb-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Colour</p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Colour ${c}`}
                onClick={() => setColor(c)}
                className={cx(
                  'h-6 w-6 rounded-full transition-transform ring-soft',
                  color === c ? 'scale-110 ring-2 ring-white/70' : 'hover:scale-105',
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Icon</p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_ICONS.map((key) => {
              const Icon = ICONS[key]
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={key}
                  onClick={() => setIcon(key)}
                  className={cx(
                    'flex h-7 w-7 items-center justify-center rounded-lg border transition ring-soft',
                    icon === key
                      ? 'border-[rgba(var(--accent-rgb)/0.5)] bg-[rgba(var(--accent-rgb)/0.15)] text-white'
                      : 'border-white/8 text-mist-400 hover:text-white',
                  )}
                >
                  <Icon size={13} />
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl border"
            style={{ borderColor: `${color}55`, backgroundColor: `${color}1f`, color }}
          >
            {(() => {
              const Icon = ICONS[icon]
              return <Icon size={15} />
            })()}
          </span>
          <Button size="sm" variant="soft" onClick={create} icon={<Plus size={13} />}>
            Create category
          </Button>
          <Check size={13} className="text-mist-600" />
        </div>
      </div>
    </div>
  )
}
