import { apiRequest, ApiError } from './api'

const STORAGE_KEY = 'dfa_nim_student_session'

export interface StudentSession {
  token: string
  expires_at: string
}

let pendingSession: Promise<StudentSession> | null = null

function isUsable(session: StudentSession): boolean {
  const time = Date.parse(session.expires_at)
  return Number.isFinite(time) && time > Date.now() + 60_000
}

export function readStudentSession(): StudentSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StudentSession>
    if (typeof parsed.token !== 'string' || typeof parsed.expires_at !== 'string') return null
    const session = { token: parsed.token, expires_at: parsed.expires_at }
    if (!isUsable(session)) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

function storeSession(session: StudentSession): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Penyimpanan browser penuh atau diblokir; sesi tetap dipakai di memori.
  }
}

export function clearStudentSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export async function ensureStudentSession(force = false): Promise<StudentSession> {
  if (!force) {
    const stored = readStudentSession()
    if (stored) return stored
    if (pendingSession) return pendingSession
  }

  const request = apiRequest<{ session_token: string; expires_at: string }>('/session/init', {
    method: 'POST',
  }).then((data) => {
    const session: StudentSession = {
      token: data.session_token,
      expires_at: data.expires_at,
    }
    storeSession(session)
    return session
  })

  pendingSession = request
  try {
    return await request
  } finally {
    if (pendingSession === request) pendingSession = null
  }
}

export function isStudentSessionError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return (
    error.status === 401 || error.code === 'SESSION_EXPIRED' || error.code === 'SESSION_INVALID'
  )
}
