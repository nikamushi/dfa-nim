import type { APIRequestContext, APIResponse } from '@playwright/test'

export const API = '/api'

export interface StudentSession {
  token: string
  expiresAt: string
}

export interface LecturerSession {
  token: string
  expiresAt: string
  username: string
  displayName: string
}

export interface ValidationPayload {
  record_id: string
  request_id: string
  nim: string
  status: 'Accepted' | 'Rejected'
  final_state: string
  characters_read: number
  rejection_reason: string | null
  trace: { position: number; character: string; from_state: string; to_state: string }[]
  dfa_runtime_ms: number
  workflow_duration_ms: number
  validated_at: string
  session_id?: string
}

export interface HistoryItem {
  record_id: string
  nim: string
  status: 'Accepted' | 'Rejected'
  validated_at: string
  rejection_reason: string | null
  dfa_runtime_ms: number
  workflow_duration_ms: number
  session_id?: string
}

export interface HistoryPage {
  items: HistoryItem[]
  pagination: { limit: number; next_cursor: string | null; has_more: boolean }
}

export function auth(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}`, Accept: 'application/json' }
}

export function authJson(token: string): Record<string, string> {
  return { ...auth(token), 'Content-Type': 'application/json' }
}

export async function readEnvelope<T>(response: APIResponse): Promise<{
  status: number
  success: boolean
  data: T | null
  error: { code?: string; message?: string } | null
}> {
  const payload = (await response.json()) as {
    success: boolean
    data: T | null
    error: { code?: string; message?: string } | null
  }
  return { status: response.status(), ...payload }
}

export async function initStudentSession(request: APIRequestContext): Promise<StudentSession> {
  const response = await request.post(`${API}/session/init`)
  const body = await readEnvelope<{ session_token: string; expires_at: string }>(response)
  if (body.status !== 200 || !body.data) {
    throw new Error(`session/init gagal: ${body.status} ${body.error?.code ?? ''}`)
  }
  return { token: body.data.session_token, expiresAt: body.data.expires_at }
}

export function newRequestId(): string {
  return crypto.randomUUID()
}

export async function validateNim(
  request: APIRequestContext,
  token: string,
  nim: string,
  requestId: string = newRequestId(),
): Promise<{ status: number; data: ValidationPayload | null; error: { code?: string; message?: string } | null }> {
  const response = await request.post(`${API}/validation`, {
    headers: authJson(token),
    data: { nim, request_id: requestId },
  })
  const body = await readEnvelope<ValidationPayload>(response)
  return { status: body.status, data: body.data, error: body.error }
}

export async function listStudentRecords(
  request: APIRequestContext,
  token: string,
): Promise<HistoryItem[]> {
  const items: HistoryItem[] = []
  let cursor: string | null = null
  for (let page = 0; page < 20; page += 1) {
    const query = new URLSearchParams({ limit: '10' })
    if (cursor) query.set('cursor', cursor)
    const response = await request.get(`${API}/student/history?${query}`, { headers: auth(token) })
    const body = await readEnvelope<HistoryPage>(response)
    if (body.status !== 200 || !body.data) {
      throw new Error(`student/history gagal: ${body.status} ${body.error?.code ?? ''}`)
    }
    items.push(...body.data.items)
    if (!body.data.pagination.next_cursor) break
    cursor = body.data.pagination.next_cursor
  }
  return items
}

export async function deleteStudentRecords(
  request: APIRequestContext,
  token: string,
  recordIds: string[],
): Promise<number> {
  let deleted = 0
  for (let offset = 0; offset < recordIds.length; offset += 50) {
    const chunk = recordIds.slice(offset, offset + 50)
    const response = await request.delete(`${API}/student/history`, {
      headers: authJson(token),
      data: { record_ids: chunk },
    })
    const body = await readEnvelope<{ deleted_count: number }>(response)
    if (body.status !== 200) {
      throw new Error(`student/history delete gagal: ${body.status} ${body.error?.code ?? ''}`)
    }
    deleted += body.data?.deleted_count ?? 0
  }
  return deleted
}

export async function cleanupStudentSession(
  request: APIRequestContext,
  token: string,
): Promise<number> {
  const records = await listStudentRecords(request, token)
  if (records.length === 0) return 0
  return deleteStudentRecords(request, token, records.map((item) => item.record_id))
}

export async function lecturerLogin(
  request: APIRequestContext,
  username: string,
  password: string,
): Promise<{
  status: number
  data: { access_token: string; expires_at: string; lecturer: { username: string; display_name: string } } | null
  error: { code?: string; message?: string } | null
}> {
  const response = await request.post(`${API}/lecturer/login`, {
    headers: { 'Content-Type': 'application/json' },
    data: { username, password },
  })
  return readEnvelope(response)
}

export async function lecturerLogout(request: APIRequestContext, token: string): Promise<number> {
  const response = await request.post(`${API}/lecturer/logout`, { headers: auth(token) })
  return response.status()
}

export async function deleteLecturerRecords(
  request: APIRequestContext,
  token: string,
  recordIds: string[],
): Promise<number> {
  let deleted = 0
  for (const recordId of recordIds) {
    const response = await request.delete(
      `${API}/lecturer/history?id=${encodeURIComponent(recordId)}`,
      { headers: auth(token) },
    )
    if (response.status() === 200) deleted += 1
  }
  return deleted
}
