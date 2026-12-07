import { Outlet } from 'react-router'

export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b-2 border-black px-6 py-4">
        <a href="/" className="text-lg font-bold tracking-tight">
          DFA-NIM
        </a>
      </header>
      <main className="flex-1 px-6 py-10">
        <Outlet />
      </main>
    </div>
  )
}
