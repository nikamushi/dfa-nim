import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/page-header'
import { Alert, EmptyState, ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { Button, buttonClasses } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Modal } from '../../components/ui/modal'
import { Select } from '../../components/ui/select'
import { StatusBadge } from '../../components/ui/status-badge'
import { Table, TableWrap, Td, Th } from '../../components/ui/table'
import { useLecturerAuth } from '../../contexts/lecturer-auth-context'
import { useLecturerResource } from '../../hooks/use-lecturer-resource'
import {
  formatDateTime,
  makassarDayEndIso,
  makassarDayStartIso,
  rejectionLabel,
  shortId,
} from '../../lib/format'
import { asApiError } from '../../services/api'
import {
  deleteAllLecturerHistory,
  deleteLecturerRecord,
  getLecturerHistory,
} from '../../services/lecturer.service'
import type { HistoryItem, HistoryQuery } from '../../types/api'

interface FilterForm {
  nim: string
  status: string
  dateFrom: string
  dateTo: string
  sessionId: string
}

const EMPTY_FILTERS: FilterForm = {
  nim: '',
  status: '',
  dateFrom: '',
  dateTo: '',
  sessionId: '',
}

function toQuery(filters: FilterForm): HistoryQuery {
  const query: HistoryQuery = { limit: 10 }
  if (filters.nim) query.nim = filters.nim
  if (filters.status) query.status = filters.status
  if (filters.dateFrom) query.date_from = makassarDayStartIso(filters.dateFrom)
  if (filters.dateTo) query.date_to = makassarDayEndIso(filters.dateTo)
  if (filters.sessionId) query.session_id = filters.sessionId
  return query
}

export function LecturerHistoryPage() {
  const { session, handleAuthFailure } = useLecturerAuth()
  const [form, setForm] = useState<FilterForm>(EMPTY_FILTERS)
  const [applied, setApplied] = useState<HistoryQuery>({ limit: 10 })
  const [cursors, setCursors] = useState<(string | null)[]>([null])
  const [pageIndex, setPageIndex] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<HistoryItem | null>(null)
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const cursor = cursors[pageIndex] ?? null
  const resource = useLecturerResource(
    (token, signal) =>
      getLecturerHistory(token, { ...applied, cursor: cursor ?? undefined }, signal),
    [applied, cursor],
  )

  const items = resource.data?.items ?? []
  const hasFilters = Boolean(
    applied.nim || applied.status || applied.date_from || applied.date_to || applied.session_id,
  )

  const applyFilters = () => {
    setApplied(toQuery(form))
    setCursors([null])
    setPageIndex(0)
    setActionError(null)
  }

  const resetFilters = () => {
    setForm(EMPTY_FILTERS)
    setApplied({ limit: 10 })
    setCursors([null])
    setPageIndex(0)
    setActionError(null)
  }

  const closeModals = () => {
    if (deleting) return
    setDeleteTarget(null)
    setDeleteAllOpen(false)
    setActionError(null)
  }

  const confirmSingleDelete = async () => {
    if (!deleteTarget || !session) return
    setDeleting(true)
    setActionError(null)
    try {
      await deleteLecturerRecord(session.token, deleteTarget.record_id)
      setDeleteTarget(null)
      if (items.length === 1 && pageIndex > 0) setPageIndex(pageIndex - 1)
      else resource.reload()
    } catch (error) {
      handleAuthFailure(error)
      setActionError(asApiError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const confirmDeleteAll = async () => {
    if (!session) return
    setDeleting(true)
    setActionError(null)
    try {
      await deleteAllLecturerHistory(session.token)
      setDeleteAllOpen(false)
      setCursors([null])
      setPageIndex(0)
      resource.reload()
    } catch (error) {
      handleAuthFailure(error)
      setActionError(asApiError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area dosen"
        title="Riwayat validasi"
        description="Seluruh record dari semua sesi mahasiswa. Penghapusan bersifat permanen."
        actions={
          <Button variant="destructive" onClick={() => setDeleteAllOpen(true)}>
            Hapus semua riwayat
          </Button>
        }
      />

      <Card>
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault()
            applyFilters()
          }}
        >
          <Input
            label="Cari NIM"
            value={form.nim}
            onChange={(event) => setForm({ ...form, nim: event.target.value })}
            placeholder="2411102441317"
            autoComplete="off"
            spellCheck={false}
            className="font-mono"
          />
          <Select
            label="Status"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value })}
          >
            <option value="">Semua status</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
          </Select>
          <Input
            label="Session mahasiswa"
            value={form.sessionId}
            onChange={(event) => setForm({ ...form, sessionId: event.target.value })}
            placeholder="ID sesi pada detail record"
            autoComplete="off"
            className="font-mono"
          />
          <Input
            label="Dari tanggal"
            type="date"
            value={form.dateFrom}
            onChange={(event) => setForm({ ...form, dateFrom: event.target.value })}
          />
          <Input
            label="Sampai tanggal"
            type="date"
            value={form.dateTo}
            onChange={(event) => setForm({ ...form, dateTo: event.target.value })}
          />
          <div className="flex flex-wrap items-end gap-2">
            <Button type="submit">Terapkan filter</Button>
            <Button variant="outline" onClick={resetFilters}>
              Reset
            </Button>
          </div>
        </form>
      </Card>

      {resource.loading && <LoadingBlock label="Memuat riwayat…" />}

      {resource.error && <ErrorState message={resource.error.message} onRetry={resource.reload} />}

      {resource.data && (
        <div className="flex flex-col gap-3">
          {items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'Tidak ada record yang cocok' : 'Belum ada riwayat'}
              description={
                hasFilters
                  ? 'Ubah atau reset filter untuk melihat record lain.'
                  : 'Belum ada validasi yang tercatat.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={resetFilters}>
                    Reset filter
                  </Button>
                ) : (
                  <Link to="/dosen" className={buttonClasses('primary')}>
                    Kembali ke dashboard
                  </Link>
                )
              }
            />
          ) : (
            <>
              <TableWrap>
                <Table label="Riwayat validasi seluruh sesi">
                  <thead>
                    <tr>
                      <Th>NIM</Th>
                      <Th>Status</Th>
                      <Th>Waktu</Th>
                      <Th>Session</Th>
                      <Th>Alasan penolakan</Th>
                      <Th>Aksi</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.record_id} className="hover:bg-background">
                        <Td className="font-mono font-bold">{item.nim}</Td>
                        <Td>
                          <StatusBadge status={item.status} />
                        </Td>
                        <Td className="whitespace-nowrap text-xs">
                          {formatDateTime(item.validated_at)}
                        </Td>
                        <Td className="font-mono text-xs" title={item.session_id}>
                          {item.session_id ? shortId(item.session_id) : '—'}
                        </Td>
                        <Td className="text-xs">
                          {item.rejection_reason ? rejectionLabel(item.rejection_reason) : '—'}
                        </Td>
                        <Td>
                          <div className="flex flex-wrap gap-2">
                            <Link
                              to={`/dosen/riwayat/${item.record_id}`}
                              className={buttonClasses('outline', 'px-2 py-1 text-xs')}
                            >
                              Detail
                            </Link>
                            <Button
                              variant="destructive"
                              className="px-2 py-1 text-xs"
                              onClick={() => setDeleteTarget(item)}
                            >
                              Hapus
                            </Button>
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs">
                  Menampilkan {items.length} record · halaman {pageIndex + 1}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={pageIndex === 0}
                    onClick={() => setPageIndex(pageIndex - 1)}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!resource.data.pagination.has_more}
                    onClick={() => {
                      const next = resource.data?.pagination.next_cursor
                      if (!next) return
                      setCursors([...cursors.slice(0, pageIndex + 1), next])
                      setPageIndex(pageIndex + 1)
                    }}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <Modal
        open={deleteTarget !== null}
        title="Hapus record?"
        description={
          deleteTarget
            ? `Record NIM ${deleteTarget.nim} akan dihapus permanen.`
            : undefined
        }
        onClose={closeModals}
      >
        {actionError && (
          <Alert tone="error" className="mb-3">
            {actionError}
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={closeModals} disabled={deleting}>
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={() => void confirmSingleDelete()}
            disabled={deleting}
          >
            {deleting ? 'Menghapus…' : 'Hapus'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={deleteAllOpen}
        title="Hapus seluruh riwayat?"
        description="Semua record validasi, termasuk data seed, akan dihapus permanen. Akun dosen, sesi anonim, dan workflow monitoring tidak dihapus."
        onClose={closeModals}
      >
        {actionError && (
          <Alert tone="error" className="mb-3">
            {actionError}
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={closeModals} disabled={deleting}>
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={() => void confirmDeleteAll()}
            disabled={deleting}
          >
            {deleting ? 'Menghapus…' : 'Hapus semua'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
