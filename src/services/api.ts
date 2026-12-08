const API_BASE = '/api'

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  readonly retryAfterSeconds: number | null

  constructor(
    code: string,
    message: string,
    status: number,
    retryAfterSeconds: number | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
  signal?: AbortSignal
}

interface Envelope<T> {
  success: boolean
  data: T
  error: { code?: string; message?: string } | null
}

function retryAfter(response: Response): number | null {
  const header = response.headers.get('Retry-After')
  if (!header) return null
  const seconds = Number(header)
  return Number.isFinite(seconds) ? seconds : null
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (options.token) headers.Authorization = `Bearer ${options.token}`

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(
      'NETWORK_ERROR',
      'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
      0,
    )
  }

  let payload: Envelope<T> | null = null
  try {
    payload = (await response.json()) as Envelope<T>
  } catch {
    payload = null
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.code ?? 'HTTP_ERROR',
      payload?.error?.message ?? 'Permintaan gagal diproses. Silakan coba kembali.',
      response.status,
      retryAfter(response),
    )
  }

  if (!payload || payload.success !== true) {
    throw new ApiError(
      payload?.error?.code ?? 'INVALID_RESPONSE',
      payload?.error?.message ?? 'Respons server tidak dikenali.',
      response.status,
    )
  }

  return payload.data
}

export function asApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  return new ApiError('UNKNOWN_ERROR', 'Terjadi kesalahan. Silakan coba kembali.', 0)
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
