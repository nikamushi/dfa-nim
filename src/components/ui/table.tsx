import type {
  HTMLAttributes,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react'
import { cn } from '../../lib/cn'

export function TableWrap({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('overflow-x-auto border-2 border-black bg-white shadow-md', className)}
      {...props}
    />
  )
}

interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  label: string
}

export function Table({ label, className, children, ...props }: TableProps) {
  return (
    <table className={cn('w-full min-w-[640px] border-collapse text-left text-sm', className)} {...props}>
      <caption className="sr-only">{label}</caption>
      {children}
    </table>
  )
}

export function Th({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        'border-b-2 border-black bg-black px-3 py-2 text-xs font-bold uppercase tracking-wide text-white',
        className,
      )}
      {...props}
    />
  )
}

export function Td({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('border-b border-black/20 px-3 py-3 align-top', className)} {...props} />
  )
}
