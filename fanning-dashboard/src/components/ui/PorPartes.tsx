"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { trp } from '@/lib/idioma';

// Listas largas por partes: el HTML trae solo el primer grupo y el resto se agrega al acercarse al
// final. Los filtros y buscadores trabajan siempre sobre la lista completa; aquí solo se decide
// cuántos se dibujan.
//
//   const { cuantos, verMas } = usePorPartes(lista.length, 36, `personajes:${filtro}`);
//   lista.slice(0, cuantos) … {verMas}
//
// `clave` dice qué lista es: si cambia (otro filtro), se parte de nuevo desde el primer grupo.

// Cuántos se alcanzaron a mostrar de cada lista en esta visita. Al volver de una ficha se dibujan
// los mismos de entrada: así la página recupera su posición y el póster vuela de vuelta.
const mostrados = new Map<string, number>();

export function usePorPartes(total: number, paso: number, clave: string) {
  const [estado, setEstado] = useState(() => ({ clave, n: mostrados.get(clave) ?? paso }));
  const n = estado.clave === clave ? estado.n : mostrados.get(clave) ?? paso;
  const cuantos = Math.min(n, total);

  const agregar = useCallback(() => {
    mostrados.set(clave, n + paso);
    setEstado({ clave, n: n + paso });
  }, [clave, n, paso]);

  return {
    cuantos,
    verMas: cuantos < total ? <VerMas quedan={total - cuantos} agregar={agregar} /> : null,
  };
}

function VerMas({ quedan, agregar }: { quedan: number; agregar: () => void }) {
  const boton = useRef<HTMLButtonElement>(null);
  // `agregar` cambia con cada grupo: se vuelve a observar, y si el botón sigue cerca se agrega otro.
  useEffect(() => {
    if (!boton.current) return;
    const vigia = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) agregar(); }, { rootMargin: '1200px 0px' });
    vigia.observe(boton.current);
    return () => vigia.disconnect();
  }, [agregar]);

  return (
    <div className="mt-8 text-center">
      <button ref={boton} onClick={agregar}
        className="inline-flex items-center gap-2 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-200 px-5 py-2 text-sm font-medium transition">
        {trp`Ver más (${quedan})`} <ChevronDown size={16} aria-hidden />
      </button>
    </div>
  );
}
