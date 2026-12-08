import type {
  HistoryPage,
  HistoryQuery,
  LecturerAccount,
  LecturerDashboardData,
  LecturerLoginData,
  MonitoringData,
  ValidationDetail,
} from '../types/api'
import { apiRequest, ApiError } from './api'

function toQuery(params: HistoryQuery): string {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.nim) search.set('nim', params.nim)
  if (params.date_from) search.set('date_from', params.date_from)
  if (params.date_to) search.set('date_to', params.date_to)
  if (params.session_id) search.set('session_id', params.session_id)
  if (params.limit) search.set('limit', String(params.limit))
  if (params.cursor) search.set('cursor', params.cursor)
  const query = search.toString()
  return query ? `?${query}` : ''
}

export function lecturerLogin(username: string, password: string): Promise<LecturerLoginData> {
  return apiRequest<LecturerLoginData>('/lecturer/login', {
    method: 'POST',
    body: { username, password },
  })
}

export function lecturerLogout(token: string): Promise<{ logged_out: boolean }> {
  return apiRequest<{ logged_out: boolean }>('/lecturer/logout', { method: 'POST', token })
}

export function getLecturerSettings(
  token: string,
  signal?: AbortSignal,
): Promise<LecturerAccount> {
  return apiRequest<LecturerAccount>('/lecturer/settings', { token, signal })
}

export function changeLecturerPassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ password_changed: boolean; requires_login: boolean }> {
  return apiRequest<{ password_changed: boolean; requires_login: boolean }>(
    '/lecturer/settings/password',
    {
      method: 'PATCH',
      token,
      body: { current_password: currentPassword, new_password: newPassword },
    },
  )
}

export function getLecturerDashboard(
  token: string,
  signal?: AbortSignal,
): Promise<LecturerDashboardData> {
  return apiRequest<LecturerDashboardData>('/lecturer/dashboard', { token, signal })
}

export function getLecturerHistory(
  token: string,
  params: HistoryQuery,
  signal?: AbortSignal,
): Promise<HistoryPage> {
  return apiRequest<HistoryPage>(`/lecturer/history${toQuery(params)}`, { token, signal })
}

export function getLecturerHistoryDetail(
  token: string,
  recordId: string,
  signal?: AbortSignal,
): Promise<ValidationDetail> {
  return apiRequest<ValidationDetail>(
    `/lecturer/history?id=${encodeURIComponent(recordId)}`,
    { token, signal },
  )
}

export function deleteLecturerRecord(
  token: string,
  recordId: string,
): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(
    `/lecturer/history?id=${encodeURIComponent(recordId)}`,
    { method: 'DELETE', token },
  )
}

export function deleteAllLecturerHistory(
  token: string,
): Promise<{ deleted_count: number }> {
  return apiRequest<{ deleted_count: number }>('/lecturer/history', {
    method: 'DELETE',
    token,
    body: { confirmation: 'DELETE_ALL' },
  })
}

export function getLecturerMonitoring(
  token: string,
  signal?: AbortSignal,
): Promise<MonitoringData> {
  return apiRequest<MonitoringData>('/lecturer/monitoring', { token, signal })
}

export function isLecturerAuthError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return (
    error.status === 401 ||
    error.code === 'LECTURER_TOKEN_EXPIRED' ||
    error.code === 'LECTURER_TOKEN_INVALID'
  )
}
