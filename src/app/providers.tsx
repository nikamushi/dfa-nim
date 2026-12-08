import type { ReactNode } from 'react'
import { LecturerAuthProvider } from '../contexts/lecturer-auth-context'
import { StudentSessionProvider } from '../contexts/student-session-context'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <StudentSessionProvider>
      <LecturerAuthProvider>{children}</LecturerAuthProvider>
    </StudentSessionProvider>
  )
}
