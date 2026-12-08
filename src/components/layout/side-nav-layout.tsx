import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Menu, X, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'

export interface SideNavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

interface SideNavLayoutProps {
  nav: SideNavItem[]
  userName: string
  userHint: string
  children: ReactNode
  notice?: string | null
  onDismissNotice?: () => void
  onLogout?: () => void
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2 border-b-2 border-black px-4 py-4">
      <span className="border-2 border-black bg-primary px-2 py-0.5 font-mono font-bold text-white">
        DFA
      </span>
      <span className="text-lg font-extrabold tracking-tight">NIM</span>
    </Link>
  )
}

function Navigation({ nav, onNavigate }: { nav: SideNavItem[]; onNavigate?: () => void }) {
  return (
    <nav aria-label="Navigasi aplikasi" className="flex flex-1 flex-col gap-1 p-3">
      {nav.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 border-2 px-3 py-2 text-sm font-bold',
                isActive
                  ? 'border-black bg-primary text-white shadow-sm'
                  : 'border-transparent hover:border-black hover:bg-white',
              )
            }
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {item.label}
          </NavLink>
        )
      })}
    </nav>
  )
}

function Account({
  userName,
  userHint,
  onLogout,
}: {
  userName: string
  userHint: string
  onLogout?: () => void
}) {
  return (
    <div className="border-t-2 border-black p-4">
      <p className="truncate text-sm font-bold">{userName}</p>
      <p className="truncate text-xs">{userHint}</p>
      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 w-full border-2 border-black bg-white px-3 py-2 text-sm font-bold shadow-sm hover:bg-danger"
        >
          Logout
        </button>
      )}
    </div>
  )
}

export function SideNavLayout({
  nav,
  userName,
  userHint,
  children,
  notice,
  onDismissNotice,
  onLogout,
}: SideNavLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!drawerOpen) return
    closeRef.current?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [drawerOpen])

  return (
    <div className="min-h-svh lg:flex">
      <aside className="hidden w-[260px] shrink-0 flex-col border-r-2 border-black bg-white lg:flex">
        <Brand />
        <Navigation nav={nav} />
        <Account userName={userName} userHint={userHint} onLogout={onLogout} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup navigasi"
            className="absolute inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi aplikasi"
            className="relative flex h-full w-[min(85vw,300px)] flex-col border-r-2 border-black bg-white"
          >
            <div className="flex items-center justify-between border-b-2 border-black pr-3">
              <Brand />
              <button
                ref={closeRef}
                type="button"
                aria-label="Tutup navigasi"
                onClick={() => setDrawerOpen(false)}
                className="border-2 border-black bg-white p-2 shadow-sm"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <Navigation nav={nav} onNavigate={() => setDrawerOpen(false)} />
            <Account userName={userName} userHint={userHint} onLogout={onLogout} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b-2 border-black bg-background px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Buka navigasi"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="border-2 border-black bg-white p-2 shadow-sm lg:hidden"
            >
              <Menu aria-hidden className="size-4" />
            </button>
            <p className="hidden text-sm font-bold sm:block">DFA-NIM</p>
          </div>
          <p className="truncate text-xs font-medium">
            {userName} · {userHint}
          </p>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            {notice && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-info p-3 text-sm shadow-sm">
                <p>{notice}</p>
                {onDismissNotice && (
                  <button
                    type="button"
                    onClick={onDismissNotice}
                    className="border-2 border-black bg-white px-2 py-1 text-xs font-bold"
                  >
                    Tutup
                  </button>
                )}
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
