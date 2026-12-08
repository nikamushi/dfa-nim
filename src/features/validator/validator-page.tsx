import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Simulator, type SimulationMode } from '../../components/dfa/simulator'
import { PageHeader } from '../../components/shared/page-header'
import { Alert, Spinner } from '../../components/ui/feedback'
import { Button, buttonClasses } from '../../components/ui/button'
import { Card, CardTitle } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { useStudentSession } from '../../contexts/student-session-context'
import { newRequestId } from '../../lib/id'
import { asApiError, type ApiError } from '../../services/api'
import { validateNim } from '../../services/student.service'
import type { ValidationResult } from '../../types/api'

function describeError(error: ApiError): string {
  if (error.retryAfterSeconds) {
    return `${error.message} Coba lagi dalam ${error.retryAfterSeconds} detik.`
  }
  return error.message
}

export function ValidatorPage() {
  const { withSession } = useStudentSession()
  const [nim, setNim] = useState('')
  const [mode, setMode] = useState<SimulationMode>('manual')
  const [result, setResult] = useState<ValidationResult | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const requestId = useRef(newRequestId())

  const runValidation = async (reuseRequestId: boolean) => {
    if (!reuseRequestId) requestId.current = newRequestId()
    setSubmitting(true)
    setError(null)
    try {
      const data = await withSession((token) => validateNim(token, nim, requestId.current))
      setResult(data)
    } catch (validationError) {
      setError(asApiError(validationError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Area mahasiswa"
        title="Validator NIM"
        description="Masukkan NIM apa adanya. Frontend tidak memotong, tidak men-trim, dan tidak menormalkan karakter."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card>
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              void runValidation(false)
            }}
          >
            <Input
              label="NIM"
              name="nim"
              value={nim}
              onChange={(event) => {
                setNim(event.target.value)
                if (result) setResult(null)
              }}
              placeholder="2411102441317"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="nim-hint"
              className="font-mono text-xl tracking-wider"
            />
            <p id="nim-hint" className="-mt-3 text-xs">
              Karakter: <span className="font-mono font-bold">{Array.from(nim).length}</span> ·
              Input kosong tetap diproses sebagai string kosong.
            </p>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Mode simulasi</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <label
                  className={
                    mode === 'manual'
                      ? 'flex cursor-pointer gap-2 border-2 border-black bg-primary p-3 text-white shadow-sm'
                      : 'flex cursor-pointer gap-2 border-2 border-black bg-white p-3 shadow-sm'
                  }
                >
                  <input
                    type="radio"
                    name="mode"
                    value="manual"
                    checked={mode === 'manual'}
                    onChange={() => setMode('manual')}
                    className="mt-1 accent-black"
                  />
                  <span>
                    <span className="block text-sm font-bold">Manual</span>
                    <span className="block text-xs">Next dan Finish mengatur langkah.</span>
                  </span>
                </label>
                <label
                  className={
                    mode === 'automatic'
                      ? 'flex cursor-pointer gap-2 border-2 border-black bg-primary p-3 text-white shadow-sm'
                      : 'flex cursor-pointer gap-2 border-2 border-black bg-white p-3 shadow-sm'
                  }
                >
                  <input
                    type="radio"
                    name="mode"
                    value="automatic"
                    checked={mode === 'automatic'}
                    onChange={() => setMode('automatic')}
                    className="mt-1 accent-black"
                  />
                  <span>
                    <span className="block text-sm font-bold">Otomatis</span>
                    <span className="block text-xs">Play memutar trace berurutan.</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={submitting}>
                {submitting && <Spinner />}
                {submitting ? 'Memvalidasi…' : 'Validasi NIM'}
              </Button>
              <span className="text-xs">Validasi dijalankan oleh workflow n8n.</span>
            </div>
          </form>
        </Card>

        <Card className="bg-white">
          <CardTitle>Aturan yang diperiksa</CardTitle>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>Tepat 13 karakter ASCII digit 0–9.</li>
            <li>Leading zero diperbolehkan.</li>
            <li>Karakter non-digit membawa DFA ke qE.</li>
            <li>Karakter ke-14 membawa DFA ke qE.</li>
            <li>Tidak ada trim atau normalisasi input.</li>
            <li>Panjang input tidak dibatasi di frontend.</li>
          </ul>
        </Card>
      </div>

      {error && (
        <Alert tone="error" title="Validasi gagal">
          <p>{describeError(error)}</p>
          <p className="mt-1 font-mono text-xs">{error.code}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void runValidation(true)}>
              Coba lagi dengan request ID sama
            </Button>
            <Link to="/panduan" className={buttonClasses('ghost', 'px-2 py-1 text-xs')}>
              Baca panduan
            </Link>
          </div>
        </Alert>
      )}

      {result && (
        <section className="flex flex-col gap-4" aria-label="Hasil dan simulasi DFA">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-black pb-3">
            <div>
              <h2 className="text-h2 font-extrabold">Simulasi DFA</h2>
              <p className="text-sm">
                Trace berasal dari backend. Simulasi hanya memutar ulang urutan tersebut.
              </p>
            </div>
            <Link to={`/riwayat/${result.record_id}`} className={buttonClasses('outline')}>
              Buka detail record
            </Link>
          </div>
          <Simulator key={result.record_id} detail={result} mode={mode} />
        </section>
      )}
    </div>
  )
}
