import { cn } from '../../lib/cn'
import { formatDateTime, formatMs, rejectionLabel } from '../../lib/format'
import type { ValidationDetail } from '../../types/api'

interface ResultPanelProps {
  detail: ValidationDetail
}

export function ResultPanel({ detail }: ResultPanelProps) {
  const accepted = detail.status === 'Accepted'

  return (
    <section
      aria-label="Hasil validasi"
      className={cn(
        'border-2 border-black p-5 shadow-md',
        accepted ? 'bg-success' : 'bg-danger',
      )}
    >
      <p className="text-xs font-bold uppercase tracking-widest">Hasil validasi</p>
      <p className="text-h2 font-extrabold leading-tight">{detail.status}</p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="font-bold">State akhir</dt>
          <dd className="font-mono text-base font-bold">{detail.final_state}</dd>
        </div>
        <div>
          <dt className="font-bold">Karakter dibaca</dt>
          <dd className="font-mono text-base">{detail.characters_read}</dd>
        </div>
        <div>
          <dt className="font-bold">DFA runtime</dt>
          <dd className="font-mono text-base">{formatMs(detail.dfa_runtime_ms)}</dd>
        </div>
        <div>
          <dt className="font-bold">Workflow duration</dt>
          <dd className="font-mono text-base">{formatMs(detail.workflow_duration_ms)}</dd>
        </div>
      </dl>

      <p className="mt-3 text-sm">
        <span className="font-bold">Alasan penolakan: </span>
        {detail.rejection_reason ? rejectionLabel(detail.rejection_reason) : 'Tidak ada'}
      </p>
      <p className="mt-1 text-sm">
        <span className="font-bold">Waktu validasi: </span>
        {formatDateTime(detail.validated_at)}
      </p>
    </section>
  )
}
