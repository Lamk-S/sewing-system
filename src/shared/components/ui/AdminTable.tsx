import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface Column {
  key: string;
  label: string;
  className?: string;
  align?: 'left' | 'right';
  ordenada?: boolean;
}

interface Props {
  columns: Column[];
  children: ReactNode;
  footer?: ReactNode;
  caption?: string;
  className?: string;
}

export function AdminTable({ columns, children, footer, caption, className }: Props) {
  return (
    <div className={cn('w-full md:overflow-x-auto', className)}>
      <table className="w-full border-collapse text-left max-md:block">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="max-md:sr-only">
          <tr className="border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                aria-sort={col.ordenada ? 'descending' : undefined}
                className={cn(
                  'whitespace-nowrap px-3 py-3 text-xs font-medium uppercase tracking-wider text-[#5A6478] first:pl-0 last:pr-0',
                  col.align === 'right' ? 'text-right' : 'text-left',
                  col.ordenada && 'text-foreground',
                  col.className,
                )}
              >
                {col.label}
                {col.ordenada ? <span aria-hidden="true"> ↓</span> : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border max-md:block">{children}</tbody>
        {footer ? <tfoot className="max-md:block">{footer}</tfoot> : null}
      </table>
    </div>
  );
}

export function AdminTableRow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <tr className={cn('max-md:block max-md:py-3', className)}>{children}</tr>;
}

export function AdminTableFooterRow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <tr className={cn('border-t-2 border-foreground font-semibold max-md:block max-md:py-3', className)}>{children}</tr>;
}

interface CellProps {
  children?: ReactNode;
  className?: string;
  mono?: boolean;
  align?: 'left' | 'right';
  label?: string;
  titulo?: boolean;
  ocultaEnTarjeta?: boolean;
}

export function AdminTableCell({ children, className = '', mono = false, align = 'left', label, titulo = false, ocultaEnTarjeta = false }: CellProps) {
  return (
    <td
      data-label={label}
      className={cn(
        'px-3 py-3.5 text-[15px] text-foreground first:pl-0 last:pr-0',
        align === 'right' ? 'text-right' : 'text-left',
        mono && 'font-mono text-tabular',
        'max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:px-0 max-md:py-1 max-md:text-right',
        label && "max-md:before:shrink-0 max-md:before:text-left max-md:before:text-xs max-md:before:font-medium max-md:before:uppercase max-md:before:tracking-wider max-md:before:text-[#5A6478] max-md:before:content-[attr(data-label)]",
        titulo && 'max-md:justify-start max-md:pb-1 max-md:text-left max-md:text-base max-md:font-semibold',
        ocultaEnTarjeta && 'max-md:hidden',
        className,
      )}
    >
      {children}
    </td>
  );
}