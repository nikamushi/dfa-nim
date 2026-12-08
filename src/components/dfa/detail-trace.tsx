import { lastStepIndex, visitedStates } from '../../lib/trace'
import type { ValidationDetail } from '../../types/api'
import { StateRail } from './state-rail'
import { TraceTable } from './trace-table'

export function DetailTrace({ detail }: { detail: ValidationDetail }) {
  const last = lastStepIndex(detail.trace)
  const visited = visitedStates(detail.trace, last)

  return (
    <div className="flex flex-col gap-4">
      <div className="border-2 border-black bg-white p-4 shadow-sm">
        <StateRail active={detail.final_state} visited={visited} />
      </div>
      <div>
        <h2 className="mb-2 text-h3 font-bold">Trace transisi</h2>
        <TraceTable trace={detail.trace} activeIndex={last} />
      </div>
    </div>
  )
}
