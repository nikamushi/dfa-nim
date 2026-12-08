import { BookOpen, History, LayoutDashboard, ScanLine } from 'lucide-react'
import { Outlet } from 'react-router'
import { useStudentSession } from '../../contexts/student-session-context'
import { formatDate } from '../../lib/format'
import { SideNavLayout, type SideNavItem } from './side-nav-layout'

const nav: SideNavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/validator', label: 'Validator', icon: ScanLine },
  { to: '/riwayat', label: 'Riwayat', icon: History },
  { to: '/panduan', label: 'Panduan DFA', icon: BookOpen },
]

export function StudentLayout() {
  const { session, notice, dismissNotice } = useStudentSession()
  const hint = session
    ? `Sesi anonim · aktif s/d ${formatDate(session.expires_at)}`
    : 'Sesi anonim'

  return (
    <SideNavLayout
      nav={nav}
      userName="Mahasiswa"
      userHint={hint}
      notice={notice}
      onDismissNotice={dismissNotice}
    >
      <Outlet />
    </SideNavLayout>
  )
}
