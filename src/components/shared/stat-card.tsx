import { cn } from '../../lib/cn'
import { Card } from '../ui/card'

type Tone = 'primary' | 'success' | 'danger' | 'info' | 'neutral'

const tones: Record<Tone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-black',
}

interface StatCardProps {
  label: string
  value: string
  hint?: string
  tone?: Tone
}

export function StatCard({ label, value, hint, tone = 'primary' }: StatCardProps) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <span className={cn('mb-2 block h-2 w-12 border-2 border-black', tones[tone])} aria-hidden />
      <p className="text-xs font-bold uppercase tracking-wide">{label}</p>
      <p className="font-mono text-3xl font-bold leading-none">{value}</p>
      {hint && <p className="mt-1 text-xs">{hint}</p>}
    </Card>
  )
}
