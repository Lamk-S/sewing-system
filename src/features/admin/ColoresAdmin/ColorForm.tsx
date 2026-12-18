import { useState, type FormEvent } from 'react';
import { CircleAlert } from 'lucide-react';
import { Switch } from '../../../shared/components/ui/Switch';
import { colorSobre, esColorClaro } from '../utils/color';
import { validarColorHex, validarNombre, type ColorAdmin } from '../services/adminService';

interface ColorFormProps {
  color?: ColorAdmin;
  enviando: boolean;
  errorServidor: string | null;
  onGuardar: (datos: { nombre: string; hex: string; activo: boolean }) => void;
  onCancelar: () => void;
}

const CAMPO = 'h-12 w-full rounded-lg border bg-white px-3 text-[16px] text-foreground';

function mensajeDe(e: unknown): string {
  return e instanceof Error ? e.message : 'Dato no válido.';
}

export function ColorForm({ color, enviando, errorServidor, onGuardar, onCancelar }: ColorFormProps) {
  const editando = Boolean(color);
  const [nombre, setNombre] = useState(color?.nombre ?? '');
  const [hex, setHex] = useState((color?.hex ?? '#1E3A5F').toUpperCase());
  const [activo, setActivo] = useState(color?.activo ?? true);
  const [intento, setIntento] = useState(false);

  let errorNombre: string | null = null;
  let errorHex: string | null = null;
  if (nombre.trim() === '') errorNombre = 'Escribe el nombre del color.';
  else { try { validarNombre(nombre, 'el nombre del color', 40); } catch (e) { errorNombre = mensajeDe(e); } }
  let hexValido: string | null = null;
  try { hexValido = validarColorHex(hex); } catch (e) { errorHex = mensajeDe(e); }

  const vista = hexValido ?? '#CCCCCC';
  const textoVista = colorSobre(vista);
  const mostrarNombre = intento ? errorNombre : null;
  const mostrarHex = hex.length >= 7 || intento ? errorHex : null;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setIntento(true);
    if (errorNombre || !hexValido) return;
    onGuardar({ nombre: nombre.trim(), hex: hexValido, activo });
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div className="flex h-24 items-center justify-center rounded-lg border px-3 text-center text-xl font-semibold" style={{ background: vista, color: textoVista, borderColor: esColorClaro(vista) ? '#7B8798' : vista }} aria-hidden="true">
        {nombre.trim() || 'Nombre del color'}
      </div>

      <div>
        <label htmlFor="color-nombre" className="block text-[15px] font-semibold">Nombre</label>
        <input id="color-nombre" value={nombre} maxLength={40} autoComplete="off" placeholder="Ej.: Azul Marino" onChange={(e) => setNombre(e.target.value)} aria-invalid={Boolean(mostrarNombre)} aria-describedby={mostrarNombre ? 'color-nombre-error' : undefined} className={`mt-1 ${CAMPO} ${mostrarNombre ? 'border-2 border-destructive' : 'border-[#94A3B8]'}`} />
        {mostrarNombre ? <p id="color-nombre-error" className="mt-1 flex items-center gap-1.5 text-sm font-medium text-destructive"><CircleAlert className="size-4" aria-hidden="true" />{mostrarNombre}</p> : null}
      </div>

      <div>
        <label htmlFor="color-hex" className="block text-[15px] font-semibold">Código de color</label>
        <div className="mt-1 flex gap-2">
          <input type="color" aria-label="Elegir color con el selector" value={hexValido ?? '#CCCCCC'} onChange={(e) => setHex(e.target.value.toUpperCase())} className="h-12 w-14 shrink-0 cursor-pointer rounded-lg border border-[#94A3B8] bg-white p-1" />
          <input id="color-hex" value={hex} maxLength={7} autoComplete="off" spellCheck={false} onChange={(e) => setHex(e.target.value.toUpperCase())} aria-invalid={Boolean(mostrarHex)} aria-describedby="color-hex-ayuda" className={`${CAMPO} font-mono ${mostrarHex ? 'border-2 border-destructive' : 'border-[#94A3B8]'}`} />
        </div>
        <p id="color-hex-ayuda" className={`mt-1 flex items-start gap-1.5 text-sm ${mostrarHex ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
          {mostrarHex ? <><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{mostrarHex}</> : 'Seis dígitos, con #. Ejemplo: #000080.'}
        </p>
      </div>

      <div>
        <p className="text-[15px] font-semibold">Cómo se ve en la app del operario</p>
        <div className="mt-2 grid grid-cols-2 gap-3" aria-hidden="true">
          <div className="flex h-20 items-center justify-center rounded-lg border border-[#D6D1C2] bg-[#F6F4EE]">
            <span className="flex size-12 items-center justify-center rounded-full ring-4 ring-primary ring-offset-2 ring-offset-[#F6F4EE]" style={{ background: vista, boxShadow: esColorClaro(vista) ? 'inset 0 0 0 1px #7B8798' : undefined }} />
          </div>
          <div className="flex h-20 items-center justify-center gap-2 rounded-lg border border-[#D6D1C2] bg-white px-2 text-sm">
            <span className="size-3 shrink-0 rounded-full border border-[#7B8798]" style={{ background: vista }} />
            <span className="truncate">{nombre.trim() || 'Color'}</span>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">La app siempre escribe el nombre junto al color y marca el elegido con un check, así que no depende solo del tono.</p>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="color-activo" checked={activo} onCheckedChange={setActivo} aria-label="Color activo" />
        <label htmlFor="color-activo" className="text-[15px] font-medium">{activo ? 'Activo' : 'Inactivo'}</label>
      </div>

      {errorServidor ? <p role="alert" className="rounded-md border border-[#F5B5B5] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">{errorServidor}</p> : null}

      <div className="flex gap-3 pt-1">
        <button type="submit" disabled={enviando} className="h-12 flex-1 rounded-lg bg-primary text-[16px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] disabled:opacity-60">
          {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear color'}
        </button>
        <button type="button" onClick={onCancelar} className="h-12 rounded-lg border border-[#94A3B8] bg-white px-5 text-[16px] font-medium hover:bg-muted">Cancelar</button>
      </div>
    </form>
  );
}