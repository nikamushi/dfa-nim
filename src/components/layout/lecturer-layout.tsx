import { Activity, History, LayoutDashboard, Settings } from 'lucide-react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { useLecturerAuth } from '../../contexts/lecturer-auth-context'
import { formatDateTimeShort } from '../../lib/format'
import { SideNavLayout, type SideNavItem } from './side-nav-layout'

const nav: SideNavItem[] = [
  { to: '/dosen', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dosen/riwayat', label: 'Riwayat', icon: History },
  { to: '/dosen/workflow', label: 'Workflow', icon: Activity },
  { to: '/dosen/pengaturan', label: 'Pengaturan', icon: Settings },
]

export function LecturerLayout() {
  const { session, logout, notice, dismissNotice } = useLecturerAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (!session) {
    return <Navigate to="/dosen/login" replace state={{ from: location.pathname }} />
  }

  const handleLogout = () => {
    void logout()
    navigate('/dosen/login', { replace: true })
  }

  return (
    <SideNavLayout
      nav={nav}
      userName={session.lecturer.display_name}
      userHint={`@${session.lecturer.username} · token s/d ${formatDateTimeShort(session.expires_at)}`}
      notice={notice}
      onDismissNotice={dismissNotice}
      onLogout={handleLogout}
    >
      <Outlet />
    </SideNavLayout>
  )
}
