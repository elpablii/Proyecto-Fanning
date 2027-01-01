"use client";

import { useState, useSyncExternalStore } from 'react';
import { tr, trp } from '@/lib/idioma';
import { cambiarZona, suscribirZona, zonaActual, zonaLegible, ZONA_BASE } from '@/lib/zona';

const USADAS = ['America/Buenos_Aires', 'America/Bogota', 'America/Mexico_City', 'America/New_York', 'America/Los_Angeles', 'Europe/Madrid', 'Europe/London', 'UTC'];

// La lista de zonas horarias, para el reloj de la portada y el botón de preferencias. Se monta solo al
// abrir cualquiera de los dos: son más de 400 zonas.
export default function SelectorZona() {
  const zona = useSyncExternalStore(suscribirZona, zonaActual, () => ZONA_BASE);
  const [{ propia, todas }] = useState(() => ({
    propia: Intl.DateTimeFormat().resolvedOptions().timeZone, todas: Intl.supportedValuesOf('timeZone'),
  }));
  const primeras = [ZONA_BASE, propia, ...USADAS];
  const resto = [...new Set([...todas, zona])].filter(z => !primeras.includes(z)).sort();

  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-400 mb-1.5">{tr('Zona horaria')}</span>
      <select value={zona} onChange={e => cambiarZona(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-gray-800 px-3 py-2 text-gray-100">
        <optgroup label={tr('Más usadas')}>
          <option value={ZONA_BASE}>{tr('Santiago de Chile')}</option>
          {propia !== ZONA_BASE && <option value={propia}>{trp`La de este dispositivo (${zonaLegible(propia)})`}</option>}
          {USADAS.filter(z => z !== propia).map(z => <option key={z} value={z}>{zonaLegible(z)}</option>)}
        </optgroup>
        <optgroup label={tr('Todas las zonas')}>
          {resto.map(z => <option key={z} value={z}>{zonaLegible(z)}</option>)}
        </optgroup>
      </select>
      <span className="block mt-1.5 text-xs text-gray-400">{tr('La fecha y la hora de la página usan esta zona.')}</span>
    </label>
  );
}
