import { useId } from 'react';

const TALLAS = ['Única', 'XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type Talla = typeof TALLAS[number];

interface Props {
  value: string;
  onChange: (t: string) => void;
  disabled?: boolean;
}

export function TallaSelector({ value, onChange, disabled }: Props) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={`${id}-label`} className="space-y-2">
      <span id={`${id}-label`} className="block text-[15px] font-bold text-[#0F172A]">Talla</span>
      <div className="flex flex-wrap gap-1.5">
        {TALLAS.map((t) => {
          const selected = value === t;
          return (
            <button
              key={t}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(t)}
              className={`h-10 min-w-10 px-3 rounded-lg border text-[14px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/25 focus-visible:ring-offset-2 ${
                selected
                  ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                  : 'bg-white border-[#D6D1C2] text-[#475569] hover:border-[#1E3A5F] hover:text-[#0F172A]'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {t}
            </button>
          );
        })}
      </div>
    </div>
  );
}
