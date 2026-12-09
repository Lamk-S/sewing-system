import { useId } from 'react'

interface LamkSewLogoProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'inverse'
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<LamkSewLogoProps['size']>, string> = {
  sm: 'w-9 h-6',
  md: 'w-11 h-7',
  lg: 'w-14 h-9',
}

export function LamkSewLogo({
  size = 'md',
  variant = 'default',
  className = '',
}: LamkSewLogoProps) {
  const maskId = useId()

  const bodyFill = variant === 'inverse' ? '#FFFFFF' : '#1E3A5F'
  const letterFill = variant === 'inverse' ? '#1E3A5F' : '#FFFFFF'
  const dotFill = '#E3B23C'

  return (
    <svg
      viewBox="0 0 68 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${SIZE_CLASSES[size]} shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="68" height="44" fill="white" />
          <circle cx="0" cy="22" r="7" fill="black" />
          <circle cx="68" cy="22" r="7" fill="black" />
          <rect x="42" y="0" width="4" height="6.5" fill="black" />
          <rect x="42" y="11.5" width="4" height="8" fill="black" />
          <rect x="42" y="24.5" width="4" height="8" fill="black" />
          <rect x="42" y="37.5" width="4" height="6.5" fill="black" />
        </mask>
      </defs>

      <rect
        x="0"
        y="0"
        width="68"
        height="44"
        fill={bodyFill}
        mask={`url(#${maskId})`}
      />

      <path d="M13 9H18.5V30H31V35.5H13V9Z" fill={letterFill} />

      <circle cx="56" cy="22" r="4.8" fill={dotFill} />
    </svg>
  )
}