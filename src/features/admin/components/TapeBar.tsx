interface TapeBarProps {
  valor: number;
  escala: number;
  marca: number;
  etiqueta: string;
}

export function TapeBar({ valor, escala, marca, etiqueta }: TapeBarProps) {
  const ancho = escala > 0 ? Math.min(100, Math.max(0, (valor / escala) * 100)) : 0;
  const paso = escala > 0 ? (marca / escala) * 100 : 100;
  return (
    <div className="w-full">
      <div className="flex items-center gap-2">
        <div className="h-2.5 shrink-0 rounded-[1px] bg-primary" style={{ width: `${ancho}%`, minWidth: valor > 0 ? 3 : 0 }} aria-hidden="true" />
        <span className="shrink-0 font-mono text-[15px] font-medium text-tabular text-foreground">{etiqueta}</span>
      </div>
      <div
        className="mt-1 h-1.5 w-full"
        aria-hidden="true"
        style={{ backgroundImage: 'linear-gradient(to right, #7B8798 1px, transparent 1px)', backgroundSize: `${paso}% 100%` }}
      />
    </div>
  );
}