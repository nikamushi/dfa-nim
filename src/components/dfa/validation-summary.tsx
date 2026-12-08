import { formatDateTime, formatMs, rejectionLabel, shortId } from '../../lib/format'
import type { ValidationDetail } from '../../types/api'
import { StatusBadge } from '../ui/status-badge'

interface ValidationSummaryProps {
  detail: ValidationDetail
  showSession?: boolean
}

export function ValidationSummary({ detail, showSession = false }: ValidationSummaryProps) {
  return (
    <section className="border-2 border-black bg-white p-5 shadow-md" aria-label="Ringkasan validasi">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest">NIM</p>
          <p className="mt-1 break-all font-mono text-2xl font-bold">{detail.nim}</p>
        </div>
        <StatusBadge status={detail.status} />
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="font-bold">Waktu validasi</dt>
          <dd>{formatDateTime(detail.validated_at)}</dd>
        </div>
        <div>
          <dt className="font-bold">State akhir</dt>
          <dd className="font-mono">{detail.final_state}</dd>
        </div>
        <div>
          <dt className="font-bold">Karakter dibaca</dt>
          <dd className="font-mono">{detail.characters_read}</dd>
        </div>
        <div>
          <dt className="font-bold">Alasan penolakan</dt>
          <dd>{detail.rejection_reason ? rejectionLabel(detail.rejection_reason) : '—'}</dd>
        </div>
        <div>
          <dt className="font-bold">DFA runtime</dt>
          <dd className="font-mono">{formatMs(detail.dfa_runtime_ms)}</dd>
        </div>
        <div>
          <dt className="font-bold">Workflow duration</dt>
          <dd className="font-mono">{formatMs(detail.workflow_duration_ms)}</dd>
        </div>
        {showSession && detail.session_id && (
          <div>
            <dt className="font-bold">Session ID</dt>
            <dd className="break-all font-mono" title={detail.session_id}>
              {shortId(detail.session_id)}
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}
