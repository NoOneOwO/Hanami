import { cx } from '../lib/utils'

/** Profile picture with a graceful initials fallback. */
export function UserAvatar({
  src,
  name,
  size = 44,
  className,
}: {
  src?: string | null
  name: string
  size?: number
  className?: string
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || '?'

  return (
    <span
      className={cx(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[rgba(227,156,176,0.45)] bg-[linear-gradient(150deg,rgba(255,246,243,0.95),rgba(250,224,230,0.7))] text-[#a9717f]',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span className="font-display font-light" style={{ fontSize: Math.max(12, size * 0.36) }}>
          {initials}
        </span>
      )}
    </span>
  )
}
