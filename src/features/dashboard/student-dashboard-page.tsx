import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/page-header'
import { StatCard } from '../../components/shared/stat-card'
import { Card, CardTitle } from '../../components/ui/card'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { StatusBadge } from '../../components/ui/status-badge'
import { useStudentSession } from '../../contexts/student-session-context'
import { useApiResource } from '../../hooks/use-api-resource'
import { formatDateTime, formatNumber } from '../../lib/format'
import { getStudentDashboard } from '../../services/student.service'
import { buttonClasses } from '../../components/ui/button'

export function StudentDashboardPage() {
  const { withSession, session, retry } = useStudentSession()
  const resource = useApiResource(
    (signal) => withSession((token) => getStudentDashboard(token, signal)),
    [],
  )

  const retryAll = () => {
    retry()
    resource.reload()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area mahasiswa"
        title="Dashboard"
        description="Ringkasan validasi pada sesi anonim ini. Statistik hanya mencakup record milik sesi aktif."
        actions={
          <Link to="/validator" className={buttonClasses('primary')}>
            Validasi NIM
          </Link>
        }
      />

      {resource.loading && <LoadingBlock label="Memuat dashboard…" />}

      {resource.error && (
        <ErrorState message={resource.error.message} onRetry={retryAll} />
      )}

      {resource.data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total validasi"
              value={formatNumber(resource.data.total_validations)}
              tone="primary"
            />
            <StatCard
              label="Accepted"
              value={formatNumber(resource.data.accepted)}
              tone="success"
            />
            <StatCard
              label="Rejected"
              value={formatNumber(resource.data.rejected)}
              tone="danger"
            />
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Aktivitas terbaru</CardTitle>
              <Link
                to="/riwayat"
                className="text-sm font-bold underline underline-offset-2"
              >
                Lihat semua riwayat
              </Link>
            </div>

            {resource.data.recent_activity.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Belum ada validasi"
                  description="Validasi NIM pertama akan muncul di sini."
                  action={
                    <Link to="/validator" className={buttonClasses('primary')}>
                      Mulai validasi
                    </Link>
                  }
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y-2 divide-black border-y-2 border-black">
                {resource.data.recent_activity.map((item) => (
                  <li
                    key={item.record_id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to={`/riwayat/${item.record_id}`}
                        className="break-all font-mono font-bold underline underline-offset-2"
                      >
                        {item.nim}
                      </Link>
                      <StatusBadge status={item.status} />
                    </div>
                    <span className="text-xs">{formatDateTime(item.validated_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {session && (
            <p className="text-xs">
              Sesi ini tersimpan di browser dan berakhir pada {formatDateTime(session.expires_at)}.
              Setelah berakhir, sesi baru dibuat otomatis tanpa menghapus riwayat lama.
            </p>
          )}
        </>
      )}
    </div>
  )
}
