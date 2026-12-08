import { createBrowserRouter } from 'react-router'
import { LecturerLayout } from '../components/layout/lecturer-layout'
import { PublicLayout } from '../components/layout/public-layout'
import { StudentLayout } from '../components/layout/student-layout'
import { NotFoundPage } from '../components/shared/not-found-page'
import { LecturerDashboardPage } from '../features/dashboard/lecturer-dashboard-page'
import { StudentDashboardPage } from '../features/dashboard/student-dashboard-page'
import { LecturerHistoryPage } from '../features/history/lecturer-history-page'
import { StudentHistoryPage } from '../features/history/student-history-page'
import { DfaGuidePage } from '../features/guide/dfa-guide-page'
import { LandingPage } from '../features/landing/landing-page'
import { LecturerLoginPage } from '../features/lecturer-auth/lecturer-login-page'
import { ChangePasswordPage } from '../features/settings/change-password-page'
import { SettingsPage } from '../features/settings/settings-page'
import { LecturerDetailPage } from '../features/validation-detail/lecturer-detail-page'
import { StudentDetailPage } from '../features/validation-detail/student-detail-page'
import { ValidatorPage } from '../features/validator/validator-page'
import { WorkflowMonitoringPage } from '../features/workflow-monitoring/workflow-monitoring-page'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/',
    element: <StudentLayout />,
    children: [
      { path: 'dashboard', element: <StudentDashboardPage /> },
      { path: 'validator', element: <ValidatorPage /> },
      { path: 'riwayat', element: <StudentHistoryPage /> },
      { path: 'riwayat/:recordId', element: <StudentDetailPage /> },
      { path: 'panduan', element: <DfaGuidePage /> },
    ],
  },
  {
    path: '/dosen/login',
    element: <LecturerLoginPage />,
  },
  {
    path: '/dosen',
    element: <LecturerLayout />,
    children: [
      { index: true, element: <LecturerDashboardPage /> },
      { path: 'riwayat', element: <LecturerHistoryPage /> },
      { path: 'riwayat/:recordId', element: <LecturerDetailPage /> },
      { path: 'workflow', element: <WorkflowMonitoringPage /> },
      { path: 'pengaturan', element: <SettingsPage /> },
      { path: 'password', element: <ChangePasswordPage /> },
    ],
  },
])
