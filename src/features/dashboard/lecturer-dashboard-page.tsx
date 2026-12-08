import { useMemo } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/page-header'
import { StatCard } from '../../components/shared/stat-card'
import { buttonClasses } from '../../components/ui/button'
import { Card, CardTitle } from '../../components/ui/card'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { StatusBadge } from '../../components/ui/status-badge'
import { useLecturerResource } from '../../hooks/use-lecturer-resource'
import {
  formatDate,
  formatDateTime,
  formatNumber,
  lastNDates,
  todayInMakassar,
} from '../../lib/format'
import { getLecturerDashboard } from '../../services/lecturer.service'

export function LecturerDashboardPage() {
  const resource = useLecturerResource((token, signal) => getLecturerDashboard(token, signal), [])
  const data = resource.data

  const series = useMemo(() => {
    if (!data) return []
    const counts = new Map(data.activity_30_days.map((point) => [point.date, point.count]))
    return lastNDates(30, todayInMakassar()).map((date) => ({
      date,
      count: counts.get(date) ?? 0,
    }))
  }, [data])

  const maxCount = Math.max(1, ...series.map((point) => point.count))
  const totalActivity = series.reduce((total, point) => total + point.count, 0)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area dosen"
        title="Dashboard"
        description="Statistik dihitung dari record validasi yang masih tersimpan di Data Tables."
        actions={
          <Link to="/dosen/riwayat" className={buttonClasses('primary')}>
            Lihat riwayat
          </Link>
        }
      />

      {resource.loading && <LoadingBlock label="Memuat dashboard dosen…" />}

      {resource.error && <ErrorState message={resource.error.message} onRetry={resource.reload} />}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total validasi"
              value={formatNumber(data.total_validations)}
              tone="primary"
            />
            <StatCard label="Accepted" value={formatNumber(data.accepted)} tone="success" />
            <StatCard label="Rejected" value={formatNumber(data.rejected)} tone="danger" />
            <StatCard
              label="Acceptance rate"
              value={`${data.acceptance_rate}%`}
              hint="Accepted ÷ total validasi"
              tone="info"
            />
          </div>

          <Card>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <CardTitle>Aktivitas 30 hari</CardTitle>
              <p className="text-xs">
                Total {formatNumber(totalActivity)} validasi · zona waktu WITA
              </p>
            </div>

            {totalActivity === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Belum ada aktivitas"
                  description="Grafik akan terisi setelah ada validasi dalam 30 hari terakhir."
                />
              </div>
            ) : (
              <div className="mt-4">
                <div
                  role="group"
                  aria-label="Grafik batang aktivitas validasi 30 hari terakhir"
                  className="flex h-40 items-end gap-1 border-b-2 border-black"
                >
                  {series.map((point) => (
                    <div
                      key={point.date}
                      className="flex h-full min-w-1 flex-1 items-end justify-center"
                      title={`${formatDate(point.date)}: ${point.count} validasi`}
                    >
                      <div
                        role="img"
                        aria-label={`${formatDate(point.date)}: ${point.count} validasi`}
                        className="w-full border-2 border-black bg-primary"
                        style={{ height: `${Math.max((point.count / maxCount) * 100, 2)}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-1" aria-hidden>
                  {series.map((point, index) => (
                    <span key={point.date} className="min-w-1 flex-1 text-center text-[10px]">
                      {index % 5 === 0 ? point.date.slice(8) : ''}
                    </span>
                  ))}
                </div>
                <p className="mt-1 text-xs">
                  Tanggal ditampilkan setiap 5 hari. Angka penuh ada pada tooltip tiap batang.
                </p>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Aktivitas terbaru</CardTitle>
              <Link to="/dosen/riwayat" className="text-sm font-bold underline underline-offset-2">
                Semua riwayat
              </Link>
            </div>

            {data.recent_activity.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Belum ada record"
                  description="Riwayat akan tampil setelah mahasiswa melakukan validasi."
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y-2 divide-black border-y-2 border-black">
                {data.recent_activity.map((item) => (
                  <li
                    key={item.record_id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to={`/dosen/riwayat/${item.record_id}`}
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
        </>
      )}
    </div>
  )
}
