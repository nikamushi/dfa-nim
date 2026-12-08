import { cn } from '../../lib/cn'
import {
  ACCEPTING_STATE,
  DEAD_STATE,
  INITIAL_STATE,
  STATE_NAMES,
  stateRole,
} from '../../lib/trace'

interface StateRailProps {
  active: string
  visited: Set<string>
  compact?: boolean
}

function stateTone(state: string, active: string, visited: Set<string>): string {
  if (state === active) return 'bg-primary text-white shadow-md'
  if (state === ACCEPTING_STATE) return 'bg-success'
  if (state === DEAD_STATE) return 'bg-danger'
  if (visited.has(state)) return 'bg-info'
  return 'bg-white'
}

function stateCaption(state: string, isActive: boolean): string {
  if (state === DEAD_STATE) return 'dead'
  if (state === ACCEPTING_STATE) return 'terima'
  return isActive ? 'aktif' : stateRole(state).caption
}

export function StateRail({ active, visited, compact = false }: StateRailProps) {
  if (compact) {
    return (
      <div className="flex flex-col gap-2">
        <div
          role="region"
          aria-label="Ringkasan 15 state DFA, dapat digeser horizontal"
          tabIndex={0}
          className="overflow-x-auto pb-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <ol className="flex min-w-max items-center gap-1" aria-label="Ringkasan state DFA">
            {STATE_NAMES.map((state) => (
              <li key={state}>
                <span
                  aria-current={state === active ? 'step' : undefined}
                  title={`${state} — ${stateRole(state).caption}`}
                  className={cn(
                    'inline-flex border-2 border-black px-1 py-1 font-mono text-[10px] font-bold leading-none',
                    state === INITIAL_STATE && 'border-[3px]',
                    state === ACCEPTING_STATE && 'border-4 border-double',
                    stateTone(state, active, visited),
                  )}
                >
                  {state}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="text-xs">
          q0 → q13 untuk 13 digit, qE untuk input yang ditolak. Warna mengikuti state aktif dan
          riwayat kunjungan.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="region"
        aria-label="Urutan state DFA, dapat digeser horizontal"
        tabIndex={0}
        className="overflow-x-auto pb-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >
        <ol className="flex min-w-max items-center gap-0.5" aria-label="Urutan state DFA">
          {STATE_NAMES.map((state) => {
            const isActive = state === active
            const isAccepting = state === ACCEPTING_STATE

            return (
              <li key={state} className="flex items-center gap-0.5">
                {state === DEAD_STATE ? (
                  <span aria-hidden className="mx-1 h-10 border-l-2 border-dashed border-black" />
                ) : state !== INITIAL_STATE ? (
                  <span aria-hidden className="text-[10px] font-bold leading-none">
                    →
                  </span>
                ) : null}
                <div
                  aria-current={isActive ? 'step' : undefined}
                  className={cn(
                    'flex w-12 flex-col items-center justify-center gap-0.5 border-2 border-black px-0.5 py-2 text-center',
                    state === INITIAL_STATE && 'border-[3px]',
                    isAccepting && 'border-4 border-double',
                    stateTone(state, active, visited),
                  )}
                >
                  <span className="font-mono text-sm font-bold">{state}</span>
                  <span className="text-[10px] font-medium leading-tight">
                    {stateCaption(state, isActive)}
                  </span>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
      <p className="text-xs">
        Biru = state aktif. Cyan = sudah dilewati. Hijau = accepting state q13. Magenta = dead
        state qE. Geser ke samping bila seluruh state belum terlihat.
      </p>
    </div>
  )
}
