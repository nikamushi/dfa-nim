import { cn } from '../../lib/cn'
import { characterLabel } from '../../lib/format'
import type { TraceStep } from '../../types/api'
import { EmptyState } from '../ui/feedback'
import { Table, TableWrap, Td, Th } from '../ui/table'

interface TraceTableProps {
  trace: TraceStep[]
  activeIndex?: number
}

export function TraceTable({ trace, activeIndex }: TraceTableProps) {
  if (trace.length === 0) {
    return (
      <EmptyState
        title="Belum ada transisi"
        description="Trace akan tampil setelah DFA membaca karakter."
      />
    )
  }

  return (
    <TableWrap>
      <Table label="Trace transisi DFA">
        <thead>
          <tr>
            <Th>Posisi</Th>
            <Th>Karakter</Th>
            <Th>Dari</Th>
            <Th>Ke</Th>
          </tr>
        </thead>
        <tbody>
          {trace.map((step, index) => (
            <tr
              key={`${step.position}-${index}`}
              aria-current={index === activeIndex ? 'step' : undefined}
              className={cn(
                'hover:bg-background',
                index === activeIndex && 'bg-info font-bold',
              )}
            >
              <Td className="font-mono">{step.position}</Td>
              <Td className="font-mono">{characterLabel(step.character)}</Td>
              <Td className="font-mono">{step.from_state}</Td>
              <Td className="font-mono">{step.to_state}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableWrap>
  )
}
