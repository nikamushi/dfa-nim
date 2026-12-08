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
import { useStudentSession } from '../../contexts/student-session-context'
import { useApiResource } from '../../hooks/use-api-resource'
import {
  formatDateTime,
  makassarDayEndIso,
  makassarDayStartIso,
  rejectionLabel,
} from '../../lib/format'
import { asApiError } from '../../services/api'
import { deleteStudentRecord, deleteStudentRecords, getStudentHistory } from '../../services/student.service'
import type { HistoryItem, HistoryQuery } from '../../types/api'

interface FilterForm {
  nim: string
  status: string
  dateFrom: string
  dateTo: string
}

const EMPTY_FILTERS: FilterForm = { nim: '', status: '', dateFrom: '', dateTo: '' }

function toQuery(filters: FilterForm): HistoryQuery {
  const query: HistoryQuery = { limit: 10 }
  if (filters.nim) query.nim = filters.nim
  if (filters.status) query.status = filters.status
  if (filters.dateFrom) query.date_from = makassarDayStartIso(filters.dateFrom)
  if (filters.dateTo) query.date_to = makassarDayEndIso(filters.dateTo)
  return query
}

export function StudentHistoryPage() {
  const { withSession } = useStudentSession()
  const [form, setForm] = useState<FilterForm>(EMPTY_FILTERS)
  const [applied, setApplied] = useState<HistoryQuery>({ limit: 10 })
  const [cursors, setCursors] = useState<(string | null)[]>([null])
  const [pageIndex, setPageIndex] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<HistoryItem | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const cursor = cursors[pageIndex] ?? null
  const resource = useApiResource(
    (signal) =>
      withSession((token) =>
        getStudentHistory(token, { ...applied, cursor: cursor ?? undefined }, signal),
      ),
    [applied, cursor],
  )

  const items = resource.data?.items ?? []
  const allSelected = items.length > 0 && items.every((item) => selected.includes(item.record_id))
  const hasFilters =
    Boolean(applied.nim || applied.status || applied.date_from || applied.date_to)

  const applyFilters = () => {
    setApplied(toQuery(form))
    setCursors([null])
    setPageIndex(0)
    setSelected([])
    setActionError(null)
  }

  const resetFilters = () => {
    setForm(EMPTY_FILTERS)
    setApplied({ limit: 10 })
    setCursors([null])
    setPageIndex(0)
    setSelected([])
    setActionError(null)
  }

  const toggleSelected = (recordId: string) => {
    setSelected((current) =>
      current.includes(recordId)
        ? current.filter((value) => value !== recordId)
        : [...current, recordId],
    )
  }

  const toggleAll = () => {
    setSelected(allSelected ? [] : items.map((item) => item.record_id))
  }

  const closeModals = () => {
    if (deleting) return
    setDeleteTarget(null)
    setBulkOpen(false)
    setActionError(null)
  }

  const confirmSingleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setActionError(null)
    try {
      await withSession((token) => deleteStudentRecord(token, deleteTarget.record_id))
      setDeleteTarget(null)
      setSelected((current) => current.filter((value) => value !== deleteTarget.record_id))
      if (items.length === 1 && pageIndex > 0) setPageIndex(pageIndex - 1)
      else resource.reload()
    } catch (deleteError) {
      setActionError(asApiError(deleteError).message)
    } finally {
      setDeleting(false)
    }
  }

  const confirmBulkDelete = async () => {
    setDeleting(true)
    setActionError(null)
    try {
      await withSession((token) => deleteStudentRecords(token, selected))
      setBulkOpen(false)
      setSelected([])
      resource.reload()
    } catch (deleteError) {
      setActionError(asApiError(deleteError).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area mahasiswa"
        title="Riwayat validasi"
        description="Hanya record milik sesi anonim ini yang ditampilkan. Backend memverifikasi kepemilikan pada setiap permintaan."
        actions={
          <Link to="/validator" className={buttonClasses('primary')}>
            Validasi baru
          </Link>
        }
      />

      <Card>
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault()
            applyFilters()
          }}
        >
          <Input
            label="Cari NIM"
            name="nim"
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
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit">Terapkan filter</Button>
            <Button variant="outline" onClick={resetFilters}>
              Reset
            </Button>
          </div>
        </form>
      </Card>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-info p-3 shadow-sm">
          <p className="text-sm font-bold">{selected.length} record dipilih</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setSelected([])}>
              Batal pilih
            </Button>
            <Button variant="destructive" onClick={() => setBulkOpen(true)}>
              Hapus terpilih
            </Button>
          </div>
        </div>
      )}

      {resource.loading && <LoadingBlock label="Memuat riwayat…" />}

      {resource.error && (
        <ErrorState message={resource.error.message} onRetry={resource.reload} />
      )}

      {resource.data && (
        <div className="flex flex-col gap-3">
          {items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'Tidak ada record yang cocok' : 'Belum ada riwayat'}
              description={
                hasFilters
                  ? 'Ubah atau reset filter untuk melihat record lain.'
                  : 'Riwayat akan terisi setelah kamu melakukan validasi.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={resetFilters}>
                    Reset filter
                  </Button>
                ) : (
                  <Link to="/validator" className={buttonClasses('primary')}>
                    Mulai validasi
                  </Link>
                )
              }
            />
          ) : (
            <>
              <TableWrap>
                <Table label="Riwayat validasi mahasiswa">
                  <thead>
                    <tr>
                      <Th className="w-10">
                        <input
                          type="checkbox"
                          aria-label="Pilih semua record di halaman ini"
                          checked={allSelected}
                          onChange={toggleAll}
                          className="size-4 accent-black"
                        />
                      </Th>
                      <Th>NIM</Th>
                      <Th>Status</Th>
                      <Th>Waktu</Th>
                      <Th>Alasan penolakan</Th>
                      <Th>Aksi</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.record_id} className="hover:bg-background">
                        <Td>
                          <input
                            type="checkbox"
                            aria-label={`Pilih NIM ${item.nim}`}
                            checked={selected.includes(item.record_id)}
                            onChange={() => toggleSelected(item.record_id)}
                            className="size-4 accent-black"
                          />
                        </Td>
                        <Td className="font-mono font-bold">{item.nim}</Td>
                        <Td>
                          <StatusBadge status={item.status} />
                        </Td>
                        <Td className="whitespace-nowrap text-xs">
                          {formatDateTime(item.validated_at)}
                        </Td>
                        <Td className="text-xs">
                          {item.rejection_reason ? rejectionLabel(item.rejection_reason) : '—'}
                        </Td>
                        <Td>
                          <div className="flex flex-wrap gap-2">
                            <Link
                              to={`/riwayat/${item.record_id}`}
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
                    onClick={() => {
                      setPageIndex(pageIndex - 1)
                      setSelected([])
                    }}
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
                      setSelected([])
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
            ? `Record NIM ${deleteTarget.nim} akan dihapus permanen dan tidak dapat dikembalikan.`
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
        open={bulkOpen}
        title="Hapus record terpilih?"
        description={`${selected.length} record akan dihapus permanen. Record milik sesi lain tidak akan tersentuh.`}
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
            onClick={() => void confirmBulkDelete()}
            disabled={deleting}
          >
            {deleting ? 'Menghapus…' : 'Hapus terpilih'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
