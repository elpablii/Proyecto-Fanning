"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, Clock, X } from 'lucide-react';
import { idiomaActual, tr } from '@/lib/idioma';
import { cambiarZona, suscribirZona, zonaActual, zonaLegible, ZONA_BASE } from '@/lib/zona';
import SelectorZona from '@/components/ui/SelectorZona';

// Fecha y hora de la zona elegida (por defecto, Santiago de Chile), al segundo. En el build no hay hora (la página es estática),
// así que ahí se deja el espacio vacío y el navegador la pone al cargar. Tocar la zona abre la lista para cambiarla.

const fechaDe = (idioma: string, timeZone: string) => new Intl.DateTimeFormat(idioma, { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const horaDe = (timeZone: string) => new Intl.DateTimeFormat('es', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

function suscribir(aviso: () => void) {
  const id = setInterval(aviso, 1000);
  return () => clearInterval(id);
}
// En segundos: el mismo valor durante todo el segundo, para no volver a pintar de más.
const ahora = () => Math.floor(Date.now() / 1000);
const enBuild = () => null;

export default function RelojActual({ className = '' }: { className?: string }) {
  const segundos = useSyncExternalStore(suscribir, ahora, enBuild);
  const zona = useSyncExternalStore(suscribirZona, zonaActual, () => ZONA_BASE);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);
  const idioma = idiomaActual();
  const [fechas, horas] = useMemo(() => [fechaDe(idioma, zona), horaDe(zona)], [idioma, zona]);
  const momento = segundos === null ? null : new Date(segundos * 1000);
  const fecha = momento ? fechas.format(momento) : '';

  return (
    // Sin backdrop-blur: detrás desfilan los pósters y el desenfoque se recalculaba en cada cuadro
    <div className={`relative inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-gray-950/85 px-4 py-2.5 shadow-lg resplandor-latiendo ${className}`}>
      <Clock size={18} className="text-purple-300 shrink-0" aria-hidden />
      <div className="flex flex-col leading-tight min-w-44">
        <time dateTime={momento?.toISOString()} className="text-xl font-bold tabular-nums text-gray-100">
          {momento ? horas.format(momento) : '--:--:--'}
        </time>
        <span className="text-xs text-gray-400 first-letter:uppercase">{fecha || ' '}</span>
        <button type="button" onClick={() => { setAbierto(true); dialogo.current?.showModal(); }} aria-haspopup="dialog" title={tr('Cambiar la zona horaria')}
          className="mt-0.5 flex w-fit items-center gap-1 text-left text-[11px] text-purple-300 hover:text-purple-200 hover:underline underline-offset-2">
          {zona === ZONA_BASE ? tr('Santiago de Chile') : zonaLegible(zona)}
          <ChevronDown size={12} className="shrink-0" aria-hidden />
          <span className="sr-only">{tr('Cambiar la zona horaria')}</span>
        </button>
      </div>

      {/* Tocar fuera del cuadro lo cierra: el clic en el fondo llega al propio <dialog> */}
      <dialog ref={dialogo} aria-label={tr('Zona horaria')} onClose={() => setAbierto(false)}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-3xl border border-white/10 bg-gray-900 text-sm text-gray-100 shadow-2xl backdrop:bg-black/70">
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">{tr('Cambiar la zona horaria')}</h2>
            <button type="button" onClick={() => dialogo.current?.close()} aria-label={tr('Cerrar')} title={tr('Cerrar')}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition">
              <X size={16} />
            </button>
          </div>
          {abierto && <SelectorZona />}
          {zona !== ZONA_BASE && (
            <button type="button" onClick={() => cambiarZona(ZONA_BASE)} className="mt-3 text-sm font-medium text-purple-300 hover:text-purple-200 underline underline-offset-2">
              {tr('Volver a la hora de Santiago')}
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}
