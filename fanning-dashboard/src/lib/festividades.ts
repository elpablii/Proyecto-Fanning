import {
  BookA, Cake, Egg, Flower2, Ghost, Gift, HandHeart, Heart, HeartHandshake, PartyPopper, Sparkles, ToyBrick, TreePine, type LucideIcon,
} from 'lucide-react';
import { pascua } from '@/lib/feriados';
import { tr, trp } from '@/lib/idioma';
import type { Artista } from '@/lib/realeza';

// Las fechas especiales que no son feriado (San Valentín, Halloween, el aniversario del proyecto…) y el
// recuerdo de la Realeza que partió. Las usan el calendario y la portada. Para agregar una, basta con
// una línea más en festividadesDe() y su traducción en textos-en.ts.
export interface Festividad {
  nombre: string;
  detalle: string;
  icono: LucideIcon;
  clase: string;     // color del texto y el ícono
  brillo: string;    // el mismo color, para el resplandor de su tarjeta en la portada
}

const INICIO = 2023;          // el proyecto empezó formalmente el 15/10/2023

const iso = (f: Date) => f.toISOString().slice(0, 10);

// El domingo número n de un mes ("el segundo domingo de mayo").
function domingo(anio: number, mes: number, n: number): string {
  const primero = new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay();
  return iso(new Date(Date.UTC(anio, mes - 1, 1 + ((7 - primero) % 7) + (n - 1) * 7)));
}

// Las festividades de un año, por fecha. Puede haber más de una el mismo día.
export function festividadesDe(anio: number): Record<string, Festividad[]> {
  const f: Record<string, Festividad[]> = {};
  const poner = (fecha: string, nombre: string, detalle: string, icono: LucideIcon, clase: string, brillo: string) => {
    (f[fecha] ??= []).push({ nombre, detalle, icono, clase, brillo });
  };
  poner(`${anio}-02-14`, tr('San Valentín'), tr('El día del amor y la amistad.'), Heart, 'text-pink-300', 'rgba(236,72,153,0.24)');
  poner(`${anio}-02-19`, tr('Cumpleaños de elpabli001'), tr('¡Feliz cumpleaños al creador del Proyecto Fanning!'), Cake, 'text-amber-300', 'rgba(251,191,36,0.24)');
  poner(`${anio}-03-08`, tr('Día Internacional de la Mujer'), tr('Conmemora la lucha de las mujeres por la igualdad.'), Flower2, 'text-violet-300', 'rgba(139,92,246,0.24)');
  poner(iso(pascua(anio)), tr('Domingo de Resurrección'), tr('El día de los huevitos de Pascua.'), Egg, 'text-emerald-300', 'rgba(16,185,129,0.2)');
  poner(`${anio}-04-23`, tr('Día del Idioma Inglés'), tr('Lo celebra la ONU, en la fecha que se asocia a Shakespeare.'), BookA, 'text-cyan-300', 'rgba(6,182,212,0.2)');
  poner(domingo(anio, 5, 2), tr('Día de la Madre'), tr('En Chile, el segundo domingo de mayo.'), HeartHandshake, 'text-pink-300', 'rgba(236,72,153,0.24)');
  poner(domingo(anio, 6, 3), tr('Día del Padre'), tr('En Chile, el tercer domingo de junio.'), HandHeart, 'text-sky-300', 'rgba(14,165,233,0.2)');
  poner(domingo(anio, 8, 2), tr('Día del Niño'), tr('En Chile, el segundo domingo de agosto.'), ToyBrick, 'text-emerald-300', 'rgba(16,185,129,0.2)');
  if (anio >= INICIO) {
    const n = anio - INICIO;
    poner(`${anio}-10-15`, n ? trp`${n} ${n === 1 ? tr('año') : tr('años')} del Proyecto Fanning` : tr('Inicio del Proyecto Fanning'),
      tr('Todo empezó el 15 de octubre de 2023.'), Sparkles, 'text-purple-300', 'rgba(168,85,247,0.28)');
  }
  poner(`${anio}-10-31`, tr('Halloween'), tr('Noche de disfraces, dulces y películas de terror.'), Ghost, 'text-orange-300', 'rgba(249,115,22,0.24)');
  poner(`${anio}-12-24`, tr('Nochebuena'), tr('La víspera de Navidad.'), TreePine, 'text-emerald-300', 'rgba(16,185,129,0.2)');
  poner(`${anio}-12-25`, tr('Navidad'), tr('¡Feliz Navidad!'), Gift, 'text-red-300', 'rgba(239,68,68,0.22)');
  poner(`${anio}-12-31`, tr('Fin de Año'), tr('La última noche del año.'), PartyPopper, 'text-yellow-300', 'rgba(234,179,8,0.22)');
  return f;
}

// El aniversario de la partida de un artista en un año dado, o null si ese año aún vivía.
export function partidaEn({ fallecimiento }: Pick<Artista, 'fallecimiento'>, anio: number): { fecha: string; anios: number } | null {
  if (!fallecimiento) return null;
  const anios = anio - Number(fallecimiento.slice(0, 4));
  return anios < 0 ? null : { fecha: `${anio}${fallecimiento.slice(4)}`, anios };
}

export const textoPartida = (anios: number) => anios === 0 ? tr('Partió este día')
  : anios === 1 ? tr('1 año de su partida') : trp`${anios} años de su partida`;
