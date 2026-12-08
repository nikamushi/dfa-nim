import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { LecturerAccount } from '../types/api'
import { isLecturerAuthError, lecturerLogin, lecturerLogout } from '../services/lecturer.service'

const STORAGE_KEY = 'dfa_nim_lecturer_session'

export interface LecturerSession {
  token: string
  expires_at: string
  lecturer: LecturerAccount
}

interface LecturerAuthValue {
  session: LecturerSession | null
  notice: string | null
  dismissNotice: () => void
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  expireSession: (message: string) => void
  handleAuthFailure: (error: unknown) => boolean
}

const LecturerAuthContext = createContext<LecturerAuthValue | null>(null)

function readStoredSession(): LecturerSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LecturerSession>
    if (
      typeof parsed.token !== 'string' ||
      typeof parsed.expires_at !== 'string' ||
      !parsed.lecturer ||
      typeof parsed.lecturer.username !== 'string'
    ) {
      return null
    }
    const expires = Date.parse(parsed.expires_at)
    if (!Number.isFinite(expires) || expires <= Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    return {
      token: parsed.token,
      expires_at: parsed.expires_at,
      lecturer: {
        username: parsed.lecturer.username,
        display_name: parsed.lecturer.display_name ?? parsed.lecturer.username,
      },
    }
  } catch {
    return null
  }
}

function storeSession(session: LecturerSession): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // sessionStorage diblokir; sesi tetap dipakai di memori.
  }
}

function clearSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function LecturerAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<LecturerSession | null>(() => readStoredSession())
  const [notice, setNotice] = useState<string | null>(null)

  const login = useCallback(async (username: string, password: string) => {
    const data = await lecturerLogin(username, password)
    const next: LecturerSession = {
      token: data.access_token,
      expires_at: data.expires_at,
      lecturer: data.lecturer,
    }
    storeSession(next)
    setSession(next)
    setNotice(null)
  }, [])

  const logout = useCallback(async () => {
    const current = session
    clearSession()
    setSession(null)
    setNotice(null)
    if (!current) return
    try {
      await lecturerLogout(current.token)
    } catch {
      // Token lokal tetap dihapus walau backend tidak dapat dijangkau.
    }
  }, [session])

  const expireSession = useCallback((message: string) => {
    clearSession()
    setSession(null)
    setNotice(message)
  }, [])

  const handleAuthFailure = useCallback(
    (error: unknown) => {
      if (!isLecturerAuthError(error)) return false
      expireSession('Sesi dosen telah berakhir. Silakan login kembali.')
      return true
    },
    [expireSession],
  )

  const dismissNotice = useCallback(() => setNotice(null), [])

  const value = useMemo<LecturerAuthValue>(
    () => ({
      session,
      notice,
      dismissNotice,
      login,
      logout,
      expireSession,
      handleAuthFailure,
    }),
    [session, notice, dismissNotice, login, logout, expireSession, handleAuthFailure],
  )

  return <LecturerAuthContext.Provider value={value}>{children}</LecturerAuthContext.Provider>
}

export function useLecturerAuth(): LecturerAuthValue {
  const value = useContext(LecturerAuthContext)
  if (!value) {
    throw new Error('useLecturerAuth harus dipakai di dalam LecturerAuthProvider')
  }
  return value
}
