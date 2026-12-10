import type { ReactNode } from 'react';

interface Column {
  key: string;
  label: string;
  className?: string;
}

interface Props {
  columns: Column[];
  children: ReactNode;
  caption?: string;
}

export function AdminTable({ columns, children, caption }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
      <table className="w-full text-left border-collapse">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
            {columns.map(col => (
              <th key={col.key} className={`px-4 py-2.5 text-[11px] font-mono font-semibold tracking-wider text-[#5A6478] uppercase whitespace-nowrap ${col.className || ''}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0]">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function AdminTableRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <tr className={`hover:bg-[#F8FAFC] transition-colors ${className}`}>{children}</tr>;
}

export function AdminTableCell({ children, className = "", mono = false }: { children: ReactNode; className?: string; mono?: boolean }) {
  return <td className={`px-4 py-3 text-[13px] text-[#0F172A] ${mono ? 'font-mono text-tabular' : ''} ${className}`}>{children}</td>;
}
