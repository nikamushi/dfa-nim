import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Alert, Spinner } from '../../components/ui/feedback'
import { Button, buttonClasses } from '../../components/ui/button'
import { Card, CardTitle } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { useLecturerAuth } from '../../contexts/lecturer-auth-context'
import { asApiError } from '../../services/api'

interface LoginLocationState {
  from?: string
  message?: string
}

export function LecturerLoginPage() {
  const { session, login, notice, dismissNotice } = useLecturerAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? null) as LoginLocationState | null
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const destination = state?.from?.startsWith('/dosen') ? state.from : '/dosen'

  if (session) {
    return <Navigate to={destination} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(username, password)
      navigate(destination, { replace: true })
    } catch (loginError) {
      setError(asApiError(loginError).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b-2 border-black">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="border-2 border-black bg-primary px-2 py-0.5 font-mono text-white">
              DFA
            </span>
            <span>NIM</span>
          </Link>
          <Link to="/" className={buttonClasses('outline')}>
            Beranda
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:items-start">
        <section className="flex flex-col gap-4">
          <p className="inline-block w-fit border-2 border-black bg-cyan px-2 py-1 text-xs font-bold uppercase tracking-widest">
            Akses dosen
          </p>
          <h1 className="text-h1 font-extrabold leading-tight">Masuk untuk mengelola data validasi.</h1>
          <p className="text-sm">
            Halaman dosen menampilkan statistik keseluruhan, riwayat semua sesi, detail trace, dan
            monitoring workflow.
          </p>
          <Card className="bg-white">
            <CardTitle className="text-h4">Ketentuan akses</CardTitle>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm">
              <li>Tidak ada registrasi publik. Akun dibuat melalui proses setup pengelola.</li>
              <li>Token berlaku satu jam dan disimpan di sessionStorage.</li>
              <li>Login baru membatalkan token sebelumnya.</li>
              <li>Password disimpan sebagai hash scrypt dengan salt acak.</li>
            </ul>
          </Card>
        </section>

        <Card>
          <CardTitle>Login dosen</CardTitle>

          <div className="mt-3 flex flex-col gap-3">
            {state?.message && (
              <Alert tone="success">
                <div className="flex items-start justify-between gap-3">
                  <p>{state.message}</p>
                </div>
              </Alert>
            )}
            {notice && (
              <Alert tone="info">
                <div className="flex items-start justify-between gap-3">
                  <p>{notice}</p>
                  <button
                    type="button"
                    onClick={dismissNotice}
                    className="border-2 border-black bg-white px-2 py-1 text-xs font-bold"
                  >
                    Tutup
                  </button>
                </div>
              </Alert>
            )}
            {error && (
              <Alert tone="error" title="Login gagal">
                {error}
              </Alert>
            )}
          </div>

          <form className="mt-4 flex flex-col gap-4" onSubmit={handleSubmit}>
            <Input
              label="Username"
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
            />
            <Input
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <Button type="submit" disabled={submitting}>
              {submitting && <Spinner />}
              {submitting ? 'Memeriksa…' : 'Login'}
            </Button>
          </form>

          <p className="mt-4 text-xs">
            Lupa password? Password hanya dapat direset oleh pengelola lewat proses provisioning
            backend.
          </p>
        </Card>
      </main>
    </div>
  )
}
