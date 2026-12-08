import { useEffect, useState } from 'react'
import { characterLabel } from '../../lib/format'
import { currentState, INITIAL_STATE, lastStepIndex, visitedStates } from '../../lib/trace'
import type { ValidationDetail } from '../../types/api'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { ResultPanel } from './result-panel'
import { StateRail } from './state-rail'
import { TraceTable } from './trace-table'

export type SimulationMode = 'manual' | 'automatic'

interface SimulatorProps {
  detail: ValidationDetail
  mode: SimulationMode
}

export function Simulator({ detail, mode }: SimulatorProps) {
  const last = lastStepIndex(detail.trace)
  const [index, setIndex] = useState(-1)
  const [playing, setPlaying] = useState(false)

  const finished = index >= last
  const isPlaying = playing && !finished

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setTimeout(() => {
      setIndex((value) => Math.min(value + 1, last))
    }, 900)
    return () => window.clearTimeout(timer)
  }, [isPlaying, index, last])

  const state = currentState(detail.trace, index)
  const visited = visitedStates(detail.trace, index)
  const step = index >= 0 ? detail.trace[index] : null
  const revealed = detail.trace.slice(0, Math.max(index + 1, 0))

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold">
            Simulasi {mode === 'manual' ? 'Manual' : 'Otomatis'}
          </p>
          <div className="flex flex-wrap gap-2">
            {mode === 'manual' ? (
              <>
                <Button
                  onClick={() => setIndex((value) => Math.min(value + 1, last))}
                  disabled={finished}
                >
                  Next
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPlaying(false)
                    setIndex(last)
                  }}
                  disabled={finished}
                >
                  Finish
                </Button>
              </>
            ) : (
              <Button onClick={() => setPlaying((value) => !value)} disabled={finished}>
                {isPlaying ? 'Pause' : 'Play'}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setIndex(-1)
              }}
              disabled={index < 0 && !playing}
            >
              Reset
            </Button>
          </div>
        </div>

        <p className="mt-3 text-sm" role="status" aria-live="polite">
          {step
            ? `Langkah ${step.position}: karakter ${characterLabel(step.character)}, ${step.from_state} → ${step.to_state}.`
            : `Posisi awal di ${INITIAL_STATE}.`}
          {detail.trace.length > 0 &&
            ` Langkah ${Math.max(index + 1, 0)} dari ${detail.trace.length}.`}
        </p>

        <div className="mt-4">
          <StateRail active={state} visited={visited} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <Card className="p-4">
          <h3 className="text-h4 font-bold">Transisi saat ini</h3>
          {step ? (
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="font-bold">Posisi</dt>
                <dd className="font-mono">{step.position}</dd>
              </div>
              <div>
                <dt className="font-bold">Karakter</dt>
                <dd className="font-mono">{characterLabel(step.character)}</dd>
              </div>
              <div>
                <dt className="font-bold">Dari state</dt>
                <dd className="font-mono">{step.from_state}</dd>
              </div>
              <div>
                <dt className="font-bold">Ke state</dt>
                <dd className="font-mono font-bold">{step.to_state}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm">
              Belum ada karakter yang dibaca. State awal adalah q0.
            </p>
          )}
        </Card>

        <div>
          <h3 className="mb-2 text-h4 font-bold">Trace terbaca</h3>
          <div className="max-h-80 overflow-y-auto">
            <TraceTable trace={revealed} activeIndex={index} />
          </div>
        </div>
      </div>

      {finished && <ResultPanel detail={detail} />}
    </div>
  )
}
