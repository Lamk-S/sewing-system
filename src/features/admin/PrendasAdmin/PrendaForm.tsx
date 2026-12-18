import { useState, type FormEvent } from 'react';
import { CircleAlert } from 'lucide-react';
import { Switch } from '../../../shared/components/ui/Switch';
import { codigoRepetido, sugerirCodigo } from '../utils/codigos';
import { validarCodigoPrenda, validarNombre, type PrendaAdmin } from '../services/adminService';

interface PrendaFormProps {
  prenda?: PrendaAdmin;
  codigosUsados: string[];
  enviando: boolean;
  errorServidor: string | null;
  onGuardar: (datos: { codigo: string; nombre: string; activo: boolean }) => void;
  onCancelar: () => void;
}

const CAMPO = 'mt-1 h-12 w-full rounded-lg border bg-white px-3 text-[16px] text-foreground';

function mensajeDe(e: unknown): string {
  return e instanceof Error ? e.message : 'Dato no válido.';
}

export function PrendaForm({ prenda, codigosUsados, enviando, errorServidor, onGuardar, onCancelar }: PrendaFormProps) {
  const editando = Boolean(prenda);
  const [codigo, setCodigo] = useState(prenda?.codigo ?? sugerirCodigo('', codigosUsados));
  const [nombre, setNombre] = useState(prenda?.nombre ?? '');
  const [activo, setActivo] = useState(prenda?.activo ?? true);
  const [intento, setIntento] = useState(false);

  const repetido = !editando && codigoRepetido(codigo, codigosUsados);
  let errorCodigo: string | null = repetido ? `Ya existe una prenda con el código ${codigo.trim().toUpperCase()}.` : null;
  let errorNombre: string | null = null;
  if (!editando && !errorCodigo) {
    try { validarCodigoPrenda(codigo); } catch (e) { errorCodigo = mensajeDe(e); }
  }
  if (nombre.trim() === '') errorNombre = 'Escribe el nombre de la prenda.';
  else {
    try { validarNombre(nombre, 'el nombre de la prenda'); } catch (e) { errorNombre = mensajeDe(e); }
  }
  const mostrarNombre = intento ? errorNombre : null;
  const mostrarCodigo = errorCodigo && (intento || repetido) ? errorCodigo : null;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setIntento(true);
    if (errorCodigo || errorNombre) return;
    onGuardar({ codigo: codigo.trim().toUpperCase(), nombre: nombre.trim(), activo });
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div>
        <label htmlFor="prenda-codigo" className="block text-[15px] font-semibold">Código</label>
        <div className="flex gap-2">
          <input
            id="prenda-codigo" value={codigo} readOnly={editando} maxLength={20} autoComplete="off"
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            aria-invalid={Boolean(mostrarCodigo)} aria-describedby="prenda-codigo-ayuda"
            className={`${CAMPO} font-mono ${mostrarCodigo ? 'border-destructive' : 'border-[#94A3B8]'} ${editando ? 'bg-muted' : ''}`}
          />
          {!editando ? (
            <button type="button" onClick={() => setCodigo(sugerirCodigo(nombre, codigosUsados))} className="mt-1 h-12 shrink-0 rounded-lg border border-[#94A3B8] bg-white px-4 text-[15px] font-medium hover:bg-muted">Generar</button>
          ) : null}
        </div>
        <p id="prenda-codigo-ayuda" className={`mt-1 flex items-start gap-1.5 text-sm ${mostrarCodigo ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
          {mostrarCodigo ? <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : null}
          {mostrarCodigo ?? (editando ? 'El código no se cambia: aparece en filtros y reportes.' : 'Identifica la prenda en el taller. No se puede repetir.')}
        </p>
      </div>

      <div>
        <label htmlFor="prenda-nombre" className="block text-[15px] font-semibold">Nombre</label>
        <input
          id="prenda-nombre" value={nombre} maxLength={80} autoComplete="off" placeholder="Ej.: Polo Cuello Redondo M/C"
          onChange={(e) => setNombre(e.target.value)}
          aria-invalid={Boolean(mostrarNombre)} aria-describedby={mostrarNombre ? 'prenda-nombre-error' : undefined}
          className={`${CAMPO} ${mostrarNombre ? 'border-2 border-destructive' : 'border-[#94A3B8]'}`}
        />
        {mostrarNombre ? <p id="prenda-nombre-error" className="mt-1 flex items-center gap-1.5 text-sm font-medium text-destructive"><CircleAlert className="size-4" aria-hidden="true" />{mostrarNombre}</p> : null}
      </div>

      <div className="flex items-center gap-3">
        <Switch id="prenda-activa" checked={activo} onCheckedChange={setActivo} aria-label={editando ? 'Prenda activa' : 'Activa desde el inicio'} />
        <label htmlFor="prenda-activa" className="text-[15px] font-medium">{editando ? 'Activa' : 'Activa desde el inicio'}</label>
      </div>

      {errorServidor ? <p role="alert" className="rounded-md border border-[#F5B5B5] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">{errorServidor}</p> : null}

      <div className="flex gap-3 pt-1">
        <button type="submit" disabled={enviando} className="h-12 flex-1 rounded-lg bg-primary text-[16px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] disabled:opacity-60">
          {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear prenda'}
        </button>
        <button type="button" onClick={onCancelar} className="h-12 rounded-lg border border-[#94A3B8] bg-white px-5 text-[16px] font-medium hover:bg-muted">Cancelar</button>
      </div>
    </form>
  );
}