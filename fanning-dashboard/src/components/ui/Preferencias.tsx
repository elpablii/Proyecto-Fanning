"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Globe } from 'lucide-react';
import { cambiarIdioma, idiomaActual, tr, trp, type Idioma } from '@/lib/idioma';
import { cambiarZona, suscribirZona, zonaActual, ZONA_BASE } from '@/lib/zona';

const IDIOMAS: [Idioma, string][] = [['es', 'Español'], ['en', 'English']];
const USADAS = ['America/Buenos_Aires', 'America/Bogota', 'America/Mexico_City', 'America/New_York', 'America/Los_Angeles', 'Europe/Madrid', 'Europe/London', 'UTC'];
const legible = (zona: string) => zona.replace(/_/g, ' ');

// Botón de idioma y zona horaria, junto al del tema. Las dos elecciones quedan en el navegador.
export default function Preferencias() {
  const [abierto, setAbierto] = useState(false);
  const [fallo, setFallo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const zona = useSyncExternalStore(suscribirZona, zonaActual, () => ZONA_BASE);
  const idioma = idiomaActual();   // al cambiarlo, ProveedorIdioma vuelve a dibujar esto

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); boton.current?.focus(); } };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierto]);

  // Solo al abrir: son más de 400 zonas.
  const { propia, todas } = useMemo(() => abierto
    ? { propia: Intl.DateTimeFormat().resolvedOptions().timeZone, todas: Intl.supportedValuesOf('timeZone') }
    : { propia: ZONA_BASE, todas: [] as string[] }, [abierto]);
  const primeras = [ZONA_BASE, propia, ...USADAS];
  const resto = [...new Set([...todas, zona])].filter(z => !primeras.includes(z)).sort();

  const elegir = (i: Idioma) => {
    setFallo(false);
    cambiarIdioma(i).catch(() => setFallo(true));
  };

  return (
    <div ref={caja} className="relative">
      {abierto && (
        <div role="dialog" aria-label={tr('Idioma y zona horaria')}
          className="absolute bottom-full right-0 mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-gray-900 p-4 text-sm text-gray-200 shadow-2xl space-y-4">
          <fieldset>
            <legend className="text-xs font-semibold text-gray-400 mb-1.5">{tr('Idioma')}</legend>
            <div className="grid grid-cols-2 gap-2">
              {IDIOMAS.map(([i, nombre]) => (
                <button key={i} type="button" lang={i} aria-pressed={idioma === i} onClick={() => elegir(i)}
                  className={`rounded-lg border px-3 py-2 font-medium transition ${idioma === i ? 'border-purple-400 bg-purple-600 text-white' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
                  {nombre}
                </button>
              ))}
            </div>
            {fallo && <p role="alert" className="mt-1.5 text-xs text-rose-300">{tr('No se pudo cargar · Reintentar')}</p>}
            {idioma === 'en' && <p className="mt-1.5 text-xs text-gray-400">{tr('Las sinopsis, los análisis y las traducciones del vocabulario siguen en español.')}</p>}
          </fieldset>
          <label className="block">
            <span className="block text-xs font-semibold text-gray-400 mb-1.5">{tr('Zona horaria')}</span>
            <select value={zona} onChange={e => cambiarZona(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-gray-800 px-3 py-2 text-gray-100">
              <optgroup label={tr('Más usadas')}>
                <option value={ZONA_BASE}>{tr('Santiago de Chile')}</option>
                {propia !== ZONA_BASE && <option value={propia}>{trp`La de este dispositivo (${legible(propia)})`}</option>}
                {USADAS.filter(z => z !== propia).map(z => <option key={z} value={z}>{legible(z)}</option>)}
              </optgroup>
              <optgroup label={tr('Todas las zonas')}>
                {resto.map(z => <option key={z} value={z}>{legible(z)}</option>)}
              </optgroup>
            </select>
            <span className="block mt-1.5 text-xs text-gray-400">{tr('La fecha y la hora de la página usan esta zona.')}</span>
          </label>
        </div>
      )}
      <button ref={boton} type="button" onClick={() => setAbierto(a => !a)} aria-expanded={abierto} aria-haspopup="dialog"
        title={tr('Idioma y zona horaria')} aria-label={tr('Idioma y zona horaria')}
        className="flex items-center gap-2 rounded-full border border-white/15 bg-gray-900/95 px-3 py-2 text-sm text-gray-200 shadow-lg hover:bg-gray-800 transition">
        <Globe size={16} aria-hidden />
        <span className="font-semibold">{idioma.toUpperCase()}</span>
      </button>
    </div>
  );
}
