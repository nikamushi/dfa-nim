import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { asApiError } from '../services/api'
import {
  clearStudentSession,
  ensureStudentSession,
  isStudentSessionError,
  type StudentSession,
} from '../services/session.service'

type SessionStatus = 'loading' | 'ready' | 'error'

interface StudentSessionValue {
  status: SessionStatus
  session: StudentSession | null
  error: string | null
  notice: string | null
  dismissNotice: () => void
  withSession: <T>(run: (token: string) => Promise<T>) => Promise<T>
  retry: () => void
}

const StudentSessionContext = createContext<StudentSessionValue | null>(null)

export function StudentSessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading')
  const [session, setSession] = useState<StudentSession | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const tokenRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    setStatus('loading')
    setError(null)
    ensureStudentSession()
      .then((value) => {
        if (!active) return
        tokenRef.current = value.token
        setSession(value)
        setStatus('ready')
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(asApiError(loadError).message)
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [attempt])

  const withSession = useCallback(async function withSession<T>(
    run: (token: string) => Promise<T>,
  ): Promise<T> {
    let active: StudentSession
    try {
      active = await ensureStudentSession()
    } catch (loadError) {
      setError(asApiError(loadError).message)
      setStatus('error')
      throw loadError
    }

    tokenRef.current = active.token
    setSession(active)
    setStatus('ready')

    try {
      return await run(active.token)
    } catch (runError) {
      if (!isStudentSessionError(runError)) throw runError
      clearStudentSession()
      const fresh = await ensureStudentSession(true)
      tokenRef.current = fresh.token
      setSession(fresh)
      setNotice('Sesi sebelumnya berakhir. Sesi baru dibuat otomatis untuk melanjutkan.')
      return run(fresh.token)
    }
  }, [])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const dismissNotice = useCallback(() => setNotice(null), [])

  const value = useMemo<StudentSessionValue>(
    () => ({
      status,
      session,
      error,
      notice,
      dismissNotice,
      withSession,
      retry,
    }),
    [status, session, error, notice, dismissNotice, withSession, retry],
  )

  return (
    <StudentSessionContext.Provider value={value}>{children}</StudentSessionContext.Provider>
  )
}

export function useStudentSession(): StudentSessionValue {
  const value = useContext(StudentSessionContext)
  if (!value) {
    throw new Error('useStudentSession harus dipakai di dalam StudentSessionProvider')
  }
  return value
}
