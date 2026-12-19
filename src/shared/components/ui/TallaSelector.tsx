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
    <div role="group" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="block text-[14px] font-medium text-[#0F172A]">Talla</span>
      <div className="mt-1.5 grid grid-cols-4 gap-2">
        {TALLAS.map((t) => {
          const selected = value === t;
          return (
            <button
              key={t}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(t)}
              className={`h-12 rounded-lg border text-[16px] font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
                selected
                  ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                  : 'border-[#7B8798] bg-white text-[#0F172A] hover:border-[#1E3A5F] disabled:border-[#D6D1C2] disabled:bg-[#EFEBE0] disabled:text-[#5A6478]'
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>
    </div>
  );
}