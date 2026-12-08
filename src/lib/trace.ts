import type { TraceStep } from '../types/api'

export const STATE_NAMES = [
  'q0',
  'q1',
  'q2',
  'q3',
  'q4',
  'q5',
  'q6',
  'q7',
  'q8',
  'q9',
  'q10',
  'q11',
  'q12',
  'q13',
  'qE',
] as const

export const INITIAL_STATE = 'q0'
export const ACCEPTING_STATE = 'q13'
export const DEAD_STATE = 'qE'

export interface StateRole {
  caption: string
}

export function stateRole(state: string): StateRole {
  if (state === INITIAL_STATE) return { caption: 'awal' }
  if (state === ACCEPTING_STATE) return { caption: 'terima' }
  if (state === DEAD_STATE) return { caption: 'dead' }
  return { caption: 'antara' }
}

export function currentState(trace: TraceStep[], upto: number): string {
  if (upto < 0 || trace.length === 0) return INITIAL_STATE
  const step = trace[Math.min(upto, trace.length - 1)]
  return step ? step.to_state : INITIAL_STATE
}

export function visitedStates(trace: TraceStep[], upto: number): Set<string> {
  const visited = new Set<string>([INITIAL_STATE])
  trace.slice(0, Math.max(upto + 1, 0)).forEach((step) => visited.add(step.to_state))
  return visited
}

export function lastStepIndex(trace: TraceStep[]): number {
  return trace.length - 1
}

export function isDeadEnd(state: string): boolean {
  return state === DEAD_STATE
}
