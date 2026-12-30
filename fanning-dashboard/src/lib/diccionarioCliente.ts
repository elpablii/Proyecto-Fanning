import type { PalabraDiccionario } from '@/lib/data';
import { slugsDiccionario } from '@/lib/diccionario';

// La lista completa del Diccionario en el navegador. Pesa cerca de 1 MB comprimida: la página abre
// con las primeras palabras y esto se pide recién al buscar, filtrar o avanzar. Se guarda durante la
// visita, así al volver al Diccionario ya está.
export interface EntradaVisible {
  i: number;       // posición en el diccionario (clave única)
  p: PalabraDiccionario;
  slug: string;    // su página: /diccionario/<slug>
}

export interface Entrada extends EntradaVisible {
  texto: string;   // palabra, traducción y otras formas, en plano, para buscar
  letra: string;
}

// Sin mayúsculas ni tildes: "Café" y "cafe" se encuentran igual.
export const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// La letra con que se ordena: sin signos al comienzo ("'Cause" va en la C). "#" si empieza con un número.
function letraDe(palabra: string): string {
  const c = plano(palabra).replace(/^[^a-z0-9]+/, '')[0]?.toUpperCase() ?? '#';
  return /[A-Z]/.test(c) ? c : '#';
}

let listas: Entrada[] | null = null;
let enCamino: Promise<Entrada[]> | null = null;

export const entradasListas = () => listas;

export function cargarEntradas(): Promise<Entrada[]> {
  enCamino ??= fetch('/diccionario/datos')
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<{ palabras: PalabraDiccionario[] }>; })
    .then(({ palabras }) => {
      const slugs = slugsDiccionario(palabras);
      listas = palabras.map((p, i) => ({
        i, p, slug: slugs[i], texto: plano([p[0], p[1], ...(p[5] ?? [])].join(' ')), letra: letraDe(p[0]),
      }));
      return listas;
    })
    .catch(e => { enCamino = null; throw e; });   // para poder reintentar
  return enCamino;
}
