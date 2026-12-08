import { PageHeader } from '../../components/shared/page-header'
import { Card, CardTitle } from '../../components/ui/card'
import { Alert, EmptyState, ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { ExecutionStatusBadge } from '../../components/ui/status-badge'
import { Table, TableWrap, Td, Th } from '../../components/ui/table'
import { useLecturerResource } from '../../hooks/use-lecturer-resource'
import { formatDateTime, formatMs, formatNumber } from '../../lib/format'
import { getLecturerMonitoring } from '../../services/lecturer.service'

export function WorkflowMonitoringPage() {
  const resource = useLecturerResource((token, signal) => getLecturerMonitoring(token, signal), [])
  const data = resource.data

  const failingWorkflows = data?.workflows.filter((item) => item.failure_count > 0).length ?? 0
  const totalFailures = data?.failures.length ?? 0

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area dosen"
        title="Workflow management"
        description="Ringkasan eksekusi yang tercatat pada tabel workflow_monitoring."
      />

      <Alert tone="info" title="Status pengelolaan bersifat manual">
        Status aktif atau tidak aktif ditentukan pengelola di n8n, bukan hasil pemeriksaan
        real-time. Tabel di bawah menampilkan catatan eksekusi terakhir dan riwayat kegagalan.
      </Alert>

      {resource.loading && <LoadingBlock label="Memuat monitoring workflow…" />}

      {resource.error && <ErrorState message={resource.error.message} onRetry={resource.reload} />}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide">Workflow terdaftar</p>
              <p className="mt-1 font-mono text-3xl font-bold">{data.workflows.length}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide">Workflow dengan kegagalan</p>
              <p className="mt-1 font-mono text-3xl font-bold">{failingWorkflows}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide">Baris kegagalan terbaru</p>
              <p className="mt-1 font-mono text-3xl font-bold">{formatNumber(totalFailures)}</p>
            </Card>
          </div>

          <Card>
            <CardTitle>Status per workflow</CardTitle>
            <div className="mt-4">
              <TableWrap>
                <Table label="Status workflow n8n">
                  <thead>
                    <tr>
                      <Th>Workflow</Th>
                      <Th>Kunci</Th>
                      <Th>Eksekusi terakhir</Th>
                      <Th>Status terakhir</Th>
                      <Th>Durasi</Th>
                      <Th>Kegagalan</Th>
                      <Th>Total eksekusi</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.workflows.map((workflow) => (
                      <tr key={workflow.workflow_key} className="hover:bg-background">
                        <Td className="font-bold">{workflow.workflow_name}</Td>
                        <Td className="font-mono text-xs">{workflow.workflow_key}</Td>
                        <Td className="text-xs">{formatDateTime(workflow.last_execution_at)}</Td>
                        <Td>
                          <ExecutionStatusBadge status={workflow.last_execution_status} />
                        </Td>
                        <Td className="whitespace-nowrap font-mono text-xs">
                          {formatMs(workflow.last_duration_ms)}
                        </Td>
                        <Td className="font-mono">{workflow.failure_count}</Td>
                        <Td className="font-mono">{workflow.total_executions}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          </Card>

          <Card>
            <CardTitle>Riwayat kegagalan</CardTitle>
            <p className="mt-1 text-sm">Maksimal 20 kegagalan terbaru dari semua workflow.</p>

            {data.failures.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Tidak ada kegagalan tercatat"
                  description="Workflow berjalan tanpa error pada catatan monitoring."
                />
              </div>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {data.failures.map((failure) => (
                  <li
                    key={failure.record_id}
                    className="border-2 border-black bg-white p-3 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold">
                        {failure.workflow_name}{' '}
                        <span className="font-mono text-xs">({failure.workflow_key})</span>
                      </p>
                      <ExecutionStatusBadge status="ERROR" />
                    </div>
                    <p className="mt-1 break-words text-sm">
                      {failure.error_message ?? 'Pesan error tidak tersedia.'}
                    </p>
                    <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                      <div>
                        <dt className="inline font-bold">Execution ID: </dt>
                        <dd className="inline font-mono">{failure.execution_id ?? '—'}</dd>
                      </div>
                      <div>
                        <dt className="inline font-bold">Waktu: </dt>
                        <dd className="inline">{formatDateTime(failure.recorded_at)}</dd>
                      </div>
                      <div>
                        <dt className="inline font-bold">Durasi: </dt>
                        <dd className="inline font-mono">{formatMs(failure.duration_ms)}</dd>
                      </div>
                    </dl>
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
