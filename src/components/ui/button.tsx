import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'secondary' | 'destructive' | 'ghost' | 'outline'

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white',
  secondary: 'bg-cyan text-black',
  destructive: 'bg-danger text-black',
  ghost: 'border-transparent bg-transparent shadow-none hover:underline',
  outline: 'bg-white text-black',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
}

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-sm border-2 border-black px-4 py-2 font-bold shadow-sm transition-transform hover:-translate-x-px hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-sm',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
