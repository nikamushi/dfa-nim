import type {
  HistoryPage,
  HistoryQuery,
  StudentDashboardData,
  ValidationDetail,
  ValidationResult,
} from '../types/api'
import { apiRequest } from './api'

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

export function validateNim(token: string, nim: string, requestId: string): Promise<ValidationResult> {
  return apiRequest<ValidationResult>('/validation', {
    method: 'POST',
    token,
    body: { nim, request_id: requestId },
  })
}

export function getStudentDashboard(
  token: string,
  signal?: AbortSignal,
): Promise<StudentDashboardData> {
  return apiRequest<StudentDashboardData>('/student/dashboard', { token, signal })
}

export function getStudentHistory(
  token: string,
  params: HistoryQuery,
  signal?: AbortSignal,
): Promise<HistoryPage> {
  return apiRequest<HistoryPage>(`/student/history${toQuery(params)}`, { token, signal })
}

export function getStudentHistoryDetail(
  token: string,
  recordId: string,
  signal?: AbortSignal,
): Promise<ValidationDetail> {
  return apiRequest<ValidationDetail>(
    `/student/history?id=${encodeURIComponent(recordId)}`,
    { token, signal },
  )
}

export function deleteStudentRecord(token: string, recordId: string): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(
    `/student/history?id=${encodeURIComponent(recordId)}`,
    { method: 'DELETE', token },
  )
}

export function deleteStudentRecords(
  token: string,
  recordIds: string[],
): Promise<{ deleted_count: number }> {
  return apiRequest<{ deleted_count: number }>('/student/history', {
    method: 'DELETE',
    token,
    body: { record_ids: recordIds },
  })
}
