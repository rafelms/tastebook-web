import { useId } from 'react'

type BrandMarkProps = {
  className?: string
  title?: string
}

export const BOOKMARK_PATH =
  'M10 2h28a6 6 0 0 1 6 6v48.5a1.5 1.5 0 0 1-2.4 1.2L24 44.5 6.4 57.7A1.5 1.5 0 0 1 4 56.5V8a6 6 0 0 1 6-6z'

export function BrandMark({ className, title }: BrandMarkProps) {
  const maskId = `${useId()}-mordida`
  return (
    <svg
      viewBox="0 0 48 60"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="60">
          <rect width="48" height="60" fill="#fff" />
          <circle cx="42" cy="5" r="8.5" fill="#000" />
          <circle cx="49.5" cy="16" r="6.5" fill="#000" />
          <circle cx="31" cy="-1.5" r="6" fill="#000" />
        </mask>
      </defs>
      <path d={BOOKMARK_PATH} mask={`url(#${maskId})`} fill="currentColor" />
    </svg>
  )
}
