import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Button } from './button'

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Memuat"
      className={cn(
        'inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none',
        className,
      )}
    />
  )
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse border-2 border-black/20 bg-white/70 motion-reduce:animate-none', className)}
    />
  )
}

export function LoadingBlock({ label = 'Memuat data…' }: { label?: string }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-live="polite">
      <span className="flex items-center gap-2 text-sm font-medium">
        <Spinner /> {label}
      </span>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

type AlertTone = 'error' | 'info' | 'success'

const alertTones: Record<AlertTone, string> = {
  error: 'bg-danger',
  info: 'bg-info',
  success: 'bg-success',
}

interface AlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
  className?: string
}

export function Alert({ tone = 'info', title, children, className }: AlertProps) {
  const urgent = tone === 'error'
  return (
    <div
      role={urgent ? 'alert' : 'status'}
      className={cn('border-2 border-black p-3 text-sm shadow-sm', alertTones[tone], className)}
    >
      {title && <p className="font-bold">{title}</p>}
      <div className={title ? 'mt-1' : undefined}>{children}</div>
    </div>
  )
}

interface ErrorStateProps {
  message: string
  onRetry?: () => void
  title?: string
}

export function ErrorState({ message, onRetry, title = 'Gagal memuat data' }: ErrorStateProps) {
  return (
    <div className="border-2 border-black bg-white p-6 shadow-md" role="alert">
      <h2 className="text-h3 font-bold">{title}</h2>
      <p className="mt-2 text-sm">{message}</p>
      {onRetry && (
        <Button className="mt-4" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  )
}

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="border-2 border-dashed border-black bg-white/60 p-6 text-center">
      <p className="text-h4 font-bold">{title}</p>
      {description && <p className="mt-1 text-sm">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
