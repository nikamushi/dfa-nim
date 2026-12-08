import type { ValidationStatus } from '../../types/api'
import { Badge } from './badge'

export function StatusBadge({ status }: { status: ValidationStatus }) {
  return (
    <Badge tone={status === 'Accepted' ? 'success' : 'danger'}>
      {status === 'Accepted' ? 'Accepted' : 'Rejected'}
    </Badge>
  )
}

export function ExecutionStatusBadge({ status }: { status: string | null }) {
  if (!status) return <Badge tone="neutral">Belum tercatat</Badge>
  return (
    <Badge tone={status === 'SUCCESS' ? 'success' : 'danger'}>
      {status === 'SUCCESS' ? 'SUCCESS' : status}
    </Badge>
  )
}
