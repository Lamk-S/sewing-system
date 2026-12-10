import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  paperBg?: string;
}

export function TicketPerforation({ children, className = "", paperBg = "#F6F4EE" }: Props) {
  return (
    <div className={`relative flex items-center h-7 ${className}`} aria-hidden="true">
      <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[#D6D1C2] z-10" style={{ background: paperBg }} />
      <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[#D6D1C2] z-10" style={{ background: paperBg }} />
      <div className="w-full border-t-2 border-dashed border-[#D6D1C2] mx-7" />
      <div className="sr-only">{children}</div>
    </div>
  );
}

export function TicketPerforationWithContent({ className = "" }: { className?: string }) {
  return (
    <div className={`relative h-7 flex items-center ${className}`}>
      <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#F6F4EE] rounded-full border border-[#D6D1C2]" />
      <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#F6F4EE] rounded-full border border-[#D6D1C2]" />
      <div className="w-full border-t-2 border-dashed border-[#D6D1C2] mx-7" />
    </div>
  );
}
