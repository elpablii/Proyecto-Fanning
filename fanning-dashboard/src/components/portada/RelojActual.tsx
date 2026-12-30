"use client";

import { useMemo, useSyncExternalStore } from 'react';
import { Clock } from 'lucide-react';
import { idiomaActual, tr } from '@/lib/idioma';
import { suscribirZona, zonaActual, ZONA_BASE } from '@/lib/zona';

// Fecha y hora de la zona elegida (por defecto, Santiago de Chile), al segundo. En el build no hay hora (la página es estática),
// así que ahí se deja el espacio vacío y el navegador la pone al cargar.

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
  const idioma = idiomaActual();
  const [fechas, horas] = useMemo(() => [fechaDe(idioma, zona), horaDe(zona)], [idioma, zona]);
  const momento = segundos === null ? null : new Date(segundos * 1000);
  const fecha = momento ? fechas.format(momento) : '';

  return (
    // Sin backdrop-blur: detrás desfilan los pósters y el desenfoque se recalculaba en cada cuadro
    <div className={`relative inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-gray-950/85 px-4 py-2.5 shadow-lg resplandor-latiendo ${className}`}>
      <Clock size={18} className="text-purple-300 shrink-0" aria-hidden />
      <div className="flex flex-col leading-tight min-w-44">
        <time dateTime={momento?.toISOString()} className="font-mono text-xl font-bold tabular-nums text-gray-100">
          {momento ? horas.format(momento) : '--:--:--'}
        </time>
        <span className="text-xs text-gray-400 first-letter:uppercase">{fecha || ' '}</span>
        <span className="text-[11px] text-gray-500">{zona === ZONA_BASE ? tr('Santiago de Chile') : zona.replace(/_/g, ' ')}</span>
      </div>
    </div>
  );
}
