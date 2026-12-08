import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { DetailTrace } from '../../components/dfa/detail-trace'
import { ValidationSummary } from '../../components/dfa/validation-summary'
import { PageHeader } from '../../components/shared/page-header'
import { Alert, ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { Button, buttonClasses } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { useStudentSession } from '../../contexts/student-session-context'
import { useApiResource } from '../../hooks/use-api-resource'
import { asApiError } from '../../services/api'
import { deleteStudentRecord, getStudentHistoryDetail } from '../../services/student.service'

export function StudentDetailPage() {
  const { recordId } = useParams<{ recordId: string }>()
  const { withSession } = useStudentSession()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const resource = useApiResource(
    (signal) =>
      withSession((token) => getStudentHistoryDetail(token, recordId ?? '', signal)),
    [recordId],
  )

  const confirmDelete = async () => {
    if (!resource.data) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await withSession((token) => deleteStudentRecord(token, resource.data!.record_id))
      navigate('/riwayat', { replace: true })
    } catch (error) {
      setDeleteError(asApiError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area mahasiswa"
        title="Detail validasi"
        description="Trace lengkap dari backend beserta hasil akhir DFA."
        actions={
          <>
            <Link to="/riwayat" className={buttonClasses('outline')}>
              Kembali ke riwayat
            </Link>
            {resource.data && (
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                Hapus record
              </Button>
            )}
          </>
        }
      />

      {resource.loading && <LoadingBlock label="Memuat detail validasi…" />}

      {resource.error && (
        <ErrorState
          title={resource.error.status === 404 ? 'Record tidak ditemukan' : 'Gagal memuat detail'}
          message={resource.error.message}
          onRetry={resource.reload}
        />
      )}

      {resource.data && (
        <>
          <ValidationSummary detail={resource.data} />
          <DetailTrace detail={resource.data} />
        </>
      )}

      <Modal
        open={confirmOpen}
        title="Hapus record?"
        description="Record akan dihapus permanen dari riwayat sesi ini."
        onClose={() => {
          if (!deleting) {
            setConfirmOpen(false)
            setDeleteError(null)
          }
        }}
      >
        {deleteError && (
          <Alert tone="error" className="mb-3">
            {deleteError}
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            disabled={deleting}
            onClick={() => {
              setConfirmOpen(false)
              setDeleteError(null)
            }}
          >
            Batal
          </Button>
          <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
            {deleting ? 'Menghapus…' : 'Hapus'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
