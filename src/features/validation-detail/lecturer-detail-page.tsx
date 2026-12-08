import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { DetailTrace } from '../../components/dfa/detail-trace'
import { ValidationSummary } from '../../components/dfa/validation-summary'
import { PageHeader } from '../../components/shared/page-header'
import { Alert, ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { Button, buttonClasses } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { useLecturerAuth } from '../../contexts/lecturer-auth-context'
import { useLecturerResource } from '../../hooks/use-lecturer-resource'
import { asApiError } from '../../services/api'
import { deleteLecturerRecord, getLecturerHistoryDetail } from '../../services/lecturer.service'

export function LecturerDetailPage() {
  const { recordId } = useParams<{ recordId: string }>()
  const { session, handleAuthFailure } = useLecturerAuth()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const resource = useLecturerResource(
    (token, signal) => getLecturerHistoryDetail(token, recordId ?? '', signal),
    [recordId],
  )

  const confirmDelete = async () => {
    if (!resource.data || !session) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteLecturerRecord(session.token, resource.data.record_id)
      navigate('/dosen/riwayat', { replace: true })
    } catch (error) {
      handleAuthFailure(error)
      setDeleteError(asApiError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area dosen"
        title="Detail validasi"
        description="Detail administratif satu record, termasuk identitas sesi internal."
        actions={
          <>
            <Link to="/dosen/riwayat" className={buttonClasses('outline')}>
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
          <ValidationSummary detail={resource.data} showSession />
          <DetailTrace detail={resource.data} />
        </>
      )}

      <Modal
        open={confirmOpen}
        title="Hapus record?"
        description="Record akan dihapus permanen dari seluruh riwayat validasi."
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
