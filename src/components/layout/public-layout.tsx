import { Link, NavLink, Outlet } from 'react-router'
import { cn } from '../../lib/cn'
import { buttonClasses } from '../ui/button'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/validator', label: 'Validator' },
  { to: '/riwayat', label: 'Riwayat' },
  { to: '/panduan', label: 'Panduan DFA' },
]

export function PublicLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 border-b-2 border-black bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="border-2 border-black bg-primary px-2 py-0.5 font-mono text-white">
              DFA
            </span>
            <span>NIM</span>
          </Link>
          <nav
            aria-label="Navigasi utama"
            className="order-3 flex w-full gap-1 overflow-x-auto text-sm font-bold sm:order-2 sm:w-auto"
          >
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap border-2 border-transparent px-3 py-1.5 hover:border-black hover:bg-white',
                    isActive && 'border-black bg-white shadow-sm',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <Link to="/dosen/login" className={cn(buttonClasses('outline'), 'order-2 sm:order-3')}>
            Login Dosen
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
      <footer className="border-t-2 border-black">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-2 px-4 py-6 text-xs sm:px-6">
          <p>DFA-NIM — demonstrasi akademik validasi NIM dengan Deterministic Finite Automata.</p>
          <p>React · Vite · n8n Data Tables</p>
        </div>
      </footer>
    </div>
  )
}
