import { Check } from 'lucide-react';

interface Props {
  nombre: string;
  hex?: string | null;
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

export function ColorDot({ nombre, hex, selected, size = 'md', showName = true }: Props) {
  const sizeMap = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-8 h-8',
  };
  const bg = hex || '#E2E8F0';

  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`${sizeMap[size]} rounded-full border border-black/10 inline-flex items-center justify-center shrink-0`}
        style={{ backgroundColor: bg }}
        aria-hidden="true"
      >
        {selected && <Check size={size === 'lg' ? 14 : 10} strokeWidth={3} className="text-white drop-shadow" />}
      </span>
      {showName && <span className="text-[13px] text-[#0F172A]">{nombre}</span>}
    </span>
  );
}

interface ColorCardProps {
  nombre: string;
  hex: string;
  activo: boolean;
  selected?: boolean;
  onClick?: () => void;
}

export function ColorCard({ nombre, hex, activo, selected, onClick }: ColorCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-xl border bg-white p-3 transition-all focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/25 ${
        selected ? 'border-[#1E3A5F] ring-1 ring-[#1E3A5F]' : 'border-[#E2E8F0] hover:border-[#D6D1C2]'
      } ${!activo ? 'opacity-60' : ''}`}
    >
      <div className="w-full aspect-4/3 rounded-lg border border-black/5 mb-2 relative overflow-hidden" style={{ background: hex }}>
        {selected && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/20">
            <Check size={20} className="text-white" strokeWidth={2.5} />
          </span>
        )}
      </div>
      <p className="text-[13px] font-semibold text-[#0F172A] leading-tight">{nombre}</p>
      <p className="text-[11px] font-mono text-[#5A6478] mt-0.5">{hex}</p>
    </button>
  );
}
