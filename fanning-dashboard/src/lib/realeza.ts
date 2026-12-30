// La Realeza del proyecto (ver Reglas 5, 7 y 8). La lista está en contenido/realeza.json;
// `python fanning.py realeza` le pone la foto y el nacimiento desde TMDB y marca en cada
// ficha qué artistas aparecen. Los rangos superiores van aparte: una persona está en un solo grupo.
import { tr, trp } from '@/lib/idioma';
import { comprension } from '@/lib/stats';
import type { MovieStats } from '@/types/manifest';

export interface Artista {
  nombre: string;
  tipo: 'reina' | 'rey';
  rango?: 'supremo' | 'platonico';
  tmdb?: number;
  foto?: string;
  nacimiento?: string;        // "1952-06-07"
  fallecimiento?: string;
  origen?: OrigenArtista;
  citas?: CitaArtista[];      // la primera es la principal (su página, la Casa Fanning)
}

// De dónde es (lo trae scripts/metricas/origen_realeza.py). Los países, con su código de dos letras.
export interface OrigenArtista {
  lugar?: string;             // "Filadelfia, Pensilvania"
  lugar_en?: string;          // solo si en inglés se escribe distinto
  pais?: string;
  nacionalidades?: string[];
  nombre_completo?: string;
}

// Una línea de diálogo del artista, elegida a mano y verificada contra los subtítulos
// (python fanning.py citas, que anota el episodio y el segundo).
export interface CitaArtista {
  texto: string;
  titulo: string;             // título de la ficha
  personaje: string;
  episodio?: string;          // series: "S01E01"
  segundo?: number;           // desde el comienzo del título o del episodio
}

// Cómo participa en un título (lo trae `python fanning.py realeza` de TMDB, o se pone a mano).
export type Papel = 'actua' | 'voz' | 'aparece' | 'musica' | 'produce' | 'escribe' | 'dirige' | 'equipo';

export const PAPELES: Record<Papel, string> = {
  get actua() { return tr('Actúa'); }, get voz() { return tr('Pone la voz'); }, get aparece() { return tr('Aparece'); }, get musica() { return tr('Su música'); }, get produce() { return tr('Produce'); },
  get escribe() { return tr('Escribe'); }, get dirige() { return tr('Dirige'); }, get equipo() { return tr('En el equipo'); },
};

export type IdGrupo = 'supremos' | 'platonicos' | 'reinas' | 'reyes';

export interface GrupoRealeza {
  id: IdGrupo;
  nombre: string;
  descripcion: string;
  miembros: Artista[];
}

const GRUPOS: Omit<GrupoRealeza, 'miembros'>[] = [
  { id: 'supremos', get nombre() { return tr('Reyes Supremos'); }, get descripcion() { return tr('El rango más alto entre los reyes.'); } },
  { id: 'platonicos', get nombre() { return tr('Amores Platónicos'); }, get descripcion() { return tr('El rango más alto entre las reinas.'); } },
  { id: 'reinas', get nombre() { return tr('Reinas'); }, descripcion: '' },
  { id: 'reyes', get nombre() { return tr('Reyes'); }, descripcion: '' },
];

export function grupoDe(a: Artista): IdGrupo {
  if (a.rango === 'supremo') return 'supremos';
  if (a.rango === 'platonico') return 'platonicos';
  return a.tipo === 'reina' ? 'reinas' : 'reyes';
}

export function agrupar<T extends Artista>(artistas: T[]): (Omit<GrupoRealeza, 'miembros'> & { miembros: T[] })[] {
  return GRUPOS.map(g => ({ ...g, miembros: artistas.filter(a => grupoDe(a) === g.id) }));
}

// Ancla de cada artista en /realeza: "Anya Taylor-Joy" -> "anya-taylor-joy".
export function slugArtista(nombre: string): string {
  return nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// ---------- Estadísticas de cada artista ----------
// Salen de los mismos títulos que cuenta el inicio (getTodos()), sin recalcular nada.

export type TituloArtista = Pick<MovieStats, 'title' | 'type' | 'posterUrl' | 'count' | 'dialogues' | 'duration' | 'level'> & {
  papeles: Papel[];
};

export interface EstadisticasArtista {
  titulos: TituloArtista[];
  palabras: number;
  lineas: number;
  minutos: number;
  comprension: number | null;
  nivel: string | null;       // promedio de los niveles MCER, pesado por las líneas de diálogo
}

const NIVELES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// "B1-B2" o "B2/C1" cuentan como el punto medio entre los dos.
function valorNivel(nivel: string | undefined): number | null {
  const partes = (nivel ?? '').split(/[-/]/).map(n => NIVELES.indexOf(n.trim().toUpperCase())).filter(i => i >= 0);
  return partes.length ? partes.reduce((s, i) => s + i, 0) / partes.length : null;
}

export function estadisticas(nombre: string, todos: MovieStats[]): EstadisticasArtista {
  const titulos = todos
    .filter(m => m.realeza?.[nombre])
    .map(({ title, type, posterUrl, count, dialogues, duration, level, realeza }) =>
      ({ title, type, posterUrl, count, dialogues, duration, level, papeles: realeza![nombre] }));
  const palabras = titulos.reduce((s, t) => s + t.count, 0);
  const lineas = titulos.reduce((s, t) => s + (t.dialogues ?? 0), 0);
  let peso = 0, suma = 0;
  for (const t of titulos) {
    const v = valorNivel(t.level);
    if (v === null) continue;
    const p = t.dialogues || 1;
    peso += p;
    suma += v * p;
  }
  return {
    titulos,
    palabras,
    lineas,
    minutos: titulos.reduce((s, t) => s + (t.duration ?? 0), 0),
    comprension: comprension(lineas, palabras),
    nivel: peso ? NIVELES[Math.round(suma / peso)] : null,
  };
}

export function hrefTitulo(t: Pick<MovieStats, 'title' | 'type'>): string {
  return `/${t.type === 'series' ? 'series' : 'peliculas'}/${encodeURIComponent(t.title)}`;
}

// ---------- Próximamente ----------
// Lo que viene según la planificación (información para proyección 2027.txt), donde participa
// alguien de la Realeza. Lo genera scripts/metricas/proyeccion.py en data/proximamente.json.
export interface Proximo {
  titulo: string;
  tipo: 'pelicula' | 'serie';
  temporada: number | null;
  anio: string | null;        // año tentativo, o "remanente" (sin año)
  tandas: string[];           // ["75", "85"] si ya tiene tanda en el txt
  fecha: string | null;       // fecha de la primera de esas tandas
  poster: string | null;
}

// "Tanda 74 · 14/01/2027", "Tandas 75–93 · desde el 28/01/2027", "Tentativo 2028" o "Algún día".
export function cuandoLlega(p: Proximo): string {
  if (p.tandas.length && p.fecha) {
    const [a, m, d] = p.fecha.split('-');
    const fecha = `${d}/${m}/${a}`;
    if (p.tandas.length === 1) return trp`Tanda ${p.tandas[0]} · ${fecha}`;
    return trp`Tandas ${p.tandas[0]}–${p.tandas[p.tandas.length - 1]} · desde el ${fecha}`;
  }
  if (p.anio && /^\d{4}$/.test(p.anio)) return trp`Tentativo ${p.anio}`;
  return tr('Algún día');
}

export function nombreProximo(p: Proximo): string {
  return p.temporada ? trp`${p.titulo} (temporada ${p.temporada})` : p.titulo;
}

// ---------- Página de cada artista (/realeza/margot-robbie) ----------

export const NOMBRE_RANGO: Record<IdGrupo, string> = {
  get supremos() { return tr('Rey Supremo'); }, get platonicos() { return tr('Amor Platónico'); }, get reinas() { return tr('Reina'); }, get reyes() { return tr('Rey'); },
};

// Un miembro de la Realeza tal como aparece en la ficha de un título.
export type ArtistaEnTitulo = Pick<Artista, 'nombre' | 'foto' | 'tipo' | 'rango'> & { papeles: Papel[] };

export function hrefArtista(nombre: string): string {
  return `/realeza/${slugArtista(nombre)}`;
}

// Orden de la Realeza en un título: primero los rangos superiores, como en el Salón del Trono.
export function ordenGrupo(a: Artista): number {
  return GRUPOS.findIndex(g => g.id === grupoDe(a));
}

// Con quién comparte títulos: los demás miembros que aparecen en alguno de los suyos.
export interface Conexion {
  nombre: string;
  titulos: string[];
}

export function conexiones(nombre: string, todos: MovieStats[]): Conexion[] {
  const comun = new Map<string, string[]>();
  for (const m of todos) {
    if (!m.realeza?.[nombre]) continue;
    for (const otro of Object.keys(m.realeza)) {
      if (otro !== nombre) comun.set(otro, [...(comun.get(otro) ?? []), m.title]);
    }
  }
  return [...comun.entries()]
    .map(([n, titulos]) => ({ nombre: n, titulos }))
    .sort((a, b) => b.titulos.length - a.titulos.length || a.nombre.localeCompare(b.nombre));
}

// ---------- Reina o Rey del día ----------
// Si alguien de la Realeza está de cumpleaños, es su día (si son varios, salen todos). Si no, se turnan quienes tienen
// títulos en el proyecto: cada día avanza un paso fijo, así pasan todos antes de repetir.

export function cumpleHoy(a: Artista, hoy: string): boolean {
  return !!a.nacimiento && !a.fallecimiento && a.nacimiento.slice(5) === hoy.slice(5);
}

function mcd(a: number, b: number): number {
  return b ? mcd(b, a % b) : a;
}

// El número del día (días desde 1970), igual en el build y en el navegador.
export function numeroDeDia(hoy: string): number {
  const [a, m, d] = hoy.split('-').map(Number);
  return Math.floor(Date.UTC(a, m - 1, d) / 86_400_000);
}

// Quiénes salen hoy: todos los cumpleañeros o, si no hay, quien está de turno. También, cuántas veces le ha tocado antes (vuelta): a cada uno le toca una vez
// cada turno.length días, así que con la vuelta sus citas se van turnando de a una.
export function delDia<T extends Artista>(artistas: T[], hoy: string, conTitulos: (a: T) => boolean): { artistas: T[]; vuelta: number } {
  const dia = numeroDeDia(hoy);
  const cumpleaneros = artistas.filter(x => cumpleHoy(x, hoy));
  if (cumpleaneros.length) return { artistas: cumpleaneros, vuelta: Number(hoy.slice(0, 4)) };   // otra cita cada año
  const turno = artistas.filter(conTitulos);
  if (!turno.length) return { artistas: [], vuelta: 0 };
  // Un paso que no divida al total, para que el turno no se salte a nadie.
  const paso = [7, 11, 13, 17, 19, 23].find(p => mcd(p, turno.length) === 1) ?? 1;
  return { artistas: [turno[(dia * paso) % turno.length]], vuelta: Math.floor(dia / turno.length) };
}
