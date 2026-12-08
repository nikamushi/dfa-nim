export type ValidationStatus = 'Accepted' | 'Rejected'

export interface TraceStep {
  position: number
  character: string
  from_state: string
  to_state: string
}

export interface ValidationDetail {
  record_id: string
  nim: string
  status: ValidationStatus
  final_state: string
  characters_read: number
  rejection_reason: string | null
  trace: TraceStep[]
  dfa_runtime_ms: number
  workflow_duration_ms: number
  validated_at: string
  session_id?: string
}

export interface ValidationResult extends ValidationDetail {
  request_id: string
}

export interface HistoryItem {
  record_id: string
  nim: string
  status: ValidationStatus
  validated_at: string
  rejection_reason: string | null
  dfa_runtime_ms: number
  workflow_duration_ms: number
  session_id?: string
}

export interface Pagination {
  limit: number
  next_cursor: string | null
  has_more: boolean
}

export interface HistoryPage {
  items: HistoryItem[]
  pagination: Pagination
}

export interface StudentRecentActivity {
  record_id: string
  nim: string
  status: ValidationStatus
  validated_at: string
}

export interface StudentDashboardData {
  total_validations: number
  accepted: number
  rejected: number
  recent_activity: StudentRecentActivity[]
}

export interface ActivityPoint {
  date: string
  count: number
}

export interface LecturerDashboardData {
  total_validations: number
  accepted: number
  rejected: number
  acceptance_rate: number
  activity_30_days: ActivityPoint[]
  recent_activity: HistoryItem[]
}

export interface LecturerAccount {
  username: string
  display_name: string
}

export interface LecturerLoginData {
  access_token: string
  expires_at: string
  lecturer: LecturerAccount
}

export interface MonitoringWorkflow {
  workflow_key: string
  workflow_name: string
  last_execution_status: string | null
  last_execution_at: string | null
  last_duration_ms: number | null
  failure_count: number
  total_executions: number
}

export interface MonitoringFailure {
  record_id: string
  workflow_key: string
  workflow_name: string
  execution_id: string | null
  error_message: string | null
  started_at: string | null
  finished_at: string | null
  duration_ms: number | null
  recorded_at: string | null
}

export interface MonitoringData {
  workflows: MonitoringWorkflow[]
  failures: MonitoringFailure[]
}

export interface HistoryQuery {
  nim?: string
  status?: string
  date_from?: string
  date_to?: string
  session_id?: string
  limit?: number
  cursor?: string | null
}
