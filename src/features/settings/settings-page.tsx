import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/page-header'
import { buttonClasses } from '../../components/ui/button'
import { Card, CardTitle } from '../../components/ui/card'
import { ErrorState, LoadingBlock } from '../../components/ui/feedback'
import { useLecturerResource } from '../../hooks/use-lecturer-resource'
import { getLecturerSettings } from '../../services/lecturer.service'

export function SettingsPage() {
  const resource = useLecturerResource((token, signal) => getLecturerSettings(token, signal), [])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area dosen"
        title="Pengaturan"
        description="Profil akun, keamanan, dan informasi aplikasi."
        actions={
          <Link to="/dosen/password" className={buttonClasses('primary')}>
            Ganti password
          </Link>
        }
      />

      {resource.loading && <LoadingBlock label="Memuat pengaturan…" />}

      {resource.error && <ErrorState message={resource.error.message} onRetry={resource.reload} />}

      {resource.data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardTitle>Profil</CardTitle>
            <dl className="mt-4 grid gap-3 text-sm">
              <div>
                <dt className="font-bold">Username</dt>
                <dd className="font-mono">{resource.data.username}</dd>
              </div>
              <div>
                <dt className="font-bold">Display name</dt>
                <dd>{resource.data.display_name}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs">
              Profil bersifat baca-saja. Perubahan identitas akun dilakukan lewat proses
              provisioning backend, bukan dari halaman ini.
            </p>
          </Card>

          <Card>
            <CardTitle>Informasi aplikasi</CardTitle>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3 border-b border-black/20 pb-2">
                <dt className="font-bold">Aturan NIM</dt>
                <dd className="text-right">Tepat 13 digit ASCII 0–9</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-black/20 pb-2">
                <dt className="font-bold">Initial state</dt>
                <dd className="font-mono">q0</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-black/20 pb-2">
                <dt className="font-bold">Accepting state</dt>
                <dd className="font-mono">q13</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-black/20 pb-2">
                <dt className="font-bold">Dead state</dt>
                <dd className="font-mono">qE</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-black/20 pb-2">
                <dt className="font-bold">Backend</dt>
                <dd>n8n Cloud + Data Tables</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold">Zona waktu tampilan</dt>
                <dd>Asia/Makassar (WITA)</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs">
              Aturan format NIM bersifat tetap dan tidak dapat diubah dari halaman pengaturan.
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}
