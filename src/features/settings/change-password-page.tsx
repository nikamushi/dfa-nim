import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { PageHeader } from '../../components/shared/page-header'
import { Alert, Spinner } from '../../components/ui/feedback'
import { Button, buttonClasses } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { useLecturerAuth } from '../../contexts/lecturer-auth-context'
import { asApiError, ApiError } from '../../services/api'
import { changeLecturerPassword } from '../../services/lecturer.service'

export function ChangePasswordPage() {
  const { session, expireSession, handleAuthFailure } = useLecturerAuth()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!session) return

    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter.')
      return
    }
    if (newPassword !== confirmation) {
      setError('Konfirmasi password baru tidak sama.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await changeLecturerPassword(session.token, currentPassword, newPassword)
      expireSession('Password berhasil diubah. Silakan login kembali dengan password baru.')
      navigate('/dosen/login', { replace: true })
    } catch (changeError) {
      if (!handleAuthFailure(changeError)) {
        const apiError = asApiError(changeError)
        if (apiError instanceof ApiError && apiError.code === 'WEAK_PASSWORD') {
          setError('Password baru terlalu lemah. Gunakan minimal 8 karakter.')
        } else {
          setError(apiError.message)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area dosen"
        title="Ganti password"
        description="Password lama diverifikasi backend. Setelah berhasil, semua token aktif dibatalkan."
        actions={
          <Link to="/dosen/pengaturan" className={buttonClasses('outline')}>
            Kembali ke pengaturan
          </Link>
        }
      />

      <Card className="max-w-xl">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {error && (
            <Alert tone="error" title="Gagal mengganti password">
              {error}
            </Alert>
          )}
          <Input
            label="Password saat ini"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
          <Input
            label="Password baru"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
          <p className="-mt-2 text-xs">Minimal 8 karakter. Salt baru dibuat oleh backend.</p>
          <Input
            label="Konfirmasi password baru"
            type="password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="new-password"
            required
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={submitting}>
              {submitting && <Spinner />}
              {submitting ? 'Menyimpan…' : 'Simpan password baru'}
            </Button>
            <span className="text-xs">Token aktif akan diinvalidasi setelah perubahan.</span>
          </div>
        </form>
      </Card>
    </div>
  )
}
