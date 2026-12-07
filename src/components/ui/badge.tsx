import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type Tone = 'success' | 'danger' | 'info' | 'neutral'

const tones: Record<Tone, string> = {
  success: 'bg-success text-black',
  danger: 'bg-danger text-black',
  info: 'bg-info text-black',
  neutral: 'bg-white text-black',
}

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: Tone
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border-2 border-black px-2 py-0.5 text-xs font-bold',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}
