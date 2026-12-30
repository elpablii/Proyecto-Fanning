import { tr } from '@/lib/idioma';
// Etiquetas del Diccionario Fanning: la nota entre paréntesis de cada entrada ("Rely (verbo)"),
// ordenada en claves fijas por scripts/metricas/etiquetas.py. Aquí están sus nombres y definiciones,
// que usan el filtro del diccionario, la página de cada palabra y el glosario de la Constitución.
// Si se agrega una clave allá, se agrega aquí.

export type GrupoEtiqueta = 'gramatica' | 'traduccion' | 'registro' | 'idioma';

export const GRUPOS_ETIQUETA: Record<GrupoEtiqueta, string> = {
  get gramatica() { return tr('Qué es'); },
  get traduccion() { return tr('Cómo se traduce'); },
  get registro() { return tr('Registro'); },
  get idioma() { return tr('Variante e idioma'); },
};

export interface Etiqueta {
  nombre: string;
  grupo: GrupoEtiqueta;
  definicion: string;
}

export const ETIQUETAS: Record<string, Etiqueta> = {
  'verbo': { get nombre() { return tr('Verbo'); }, grupo: 'gramatica', get definicion() { return tr('Una acción. Se anota para distinguirla de la misma palabra con otro uso ("play": jugar / obra).'); } },
  'verbo-frasal': { get nombre() { return tr('Verbo frasal'); }, grupo: 'gramatica', get definicion() { return tr('Phrasal verb: un verbo con una partícula (up, down, out…) que juntos significan otra cosa, como "wind up".'); } },
  'sustantivo': { get nombre() { return tr('Sustantivo'); }, grupo: 'gramatica', get definicion() { return tr('Una persona, cosa, lugar o idea.'); } },
  'adjetivo': { get nombre() { return tr('Adjetivo'); }, grupo: 'gramatica', get definicion() { return tr('Describe a un sustantivo (también sus formas comparativa y superlativa).'); } },
  'adverbio': { get nombre() { return tr('Adverbio'); }, grupo: 'gramatica', get definicion() { return tr('Dice cómo, cuándo o dónde pasa algo.'); } },
  'interjeccion': { get nombre() { return tr('Interjección'); }, grupo: 'gramatica', get definicion() { return tr('Una exclamación que se dice sola.'); } },
  'preposicion': { get nombre() { return tr('Preposición'); }, grupo: 'gramatica', get definicion() { return tr('Une palabras e indica relación (lugar, tiempo, causa…).'); } },
  'pregunta': { get nombre() { return tr('Pregunta'); }, grupo: 'gramatica', get definicion() { return tr('La entrada es una pregunta completa.'); } },
  'expresion': { get nombre() { return tr('Expresión'); }, grupo: 'gramatica', get definicion() { return tr('Una expresión hecha, un modismo o un refrán, que se usa tal cual.'); } },
  'acotacion': { get nombre() { return tr('Acotación'); }, grupo: 'gramatica', get definicion() { return tr('Palabras o frases que indican acciones o cosas que no son diálogos, como [blows raspberry].'); } },
  'sigla': { get nombre() { return tr('Sigla'); }, grupo: 'gramatica', get definicion() { return tr('Una abreviatura hecha con iniciales, como ER o FBI.'); } },
  'frase-no-literal': { get nombre() { return tr('Frase no literal'); }, grupo: 'traduccion', get definicion() { return tr('Más del 50 % de la frase se traduce de forma no literal.'); } },
  'parcialmente-no-literal': { get nombre() { return tr('Parcialmente no literal'); }, grupo: 'traduccion', get definicion() { return tr('Menos del 50 % es no literal; el resto se traduce de forma literal.'); } },
  'no-literal': { get nombre() { return tr('No literal'); }, grupo: 'traduccion', get definicion() { return tr('Frases cortas que se traducen de forma no literal.'); } },
  'literal': { get nombre() { return tr('Literal'); }, grupo: 'traduccion', get definicion() { return tr('Se aclara que se traduce palabra por palabra.'); } },
  'traduccion-aproximada': { get nombre() { return tr('Traducción aproximada'); }, grupo: 'traduccion', get definicion() { return tr('Su traducción no es muy precisa y puede tener distintas interpretaciones.'); } },
  'informal': { get nombre() { return tr('Informal'); }, grupo: 'registro', get definicion() { return tr('Coloquial o jerga: se dice entre conocidos, no en un contexto formal.'); } },
  'despectivo': { get nombre() { return tr('Despectivo'); }, grupo: 'registro', get definicion() { return tr('Ofensivo o con intención de menospreciar.'); } },
  'ingles-antiguo': { get nombre() { return tr('Inglés antiguo'); }, grupo: 'idioma', get definicion() { return tr('Inglés arcaico o de época, como "thou" o "be-eth".'); } },
  'ingles-britanico': { get nombre() { return tr('Inglés británico'); }, grupo: 'idioma', get definicion() { return tr('Una palabra o un uso propio del Reino Unido.'); } },
};

// Otros idiomas: "idioma-frances", "idioma-aleman"... (la clave dice cuál).
const IDIOMAS: Record<string, string> = {
  get frances() { return tr('Francés'); }, get aleman() { return tr('Alemán'); }, get latin() { return tr('Latín'); }, get italiano() { return tr('Italiano'); }, get espanol() { return tr('Español'); }, get japones() { return tr('Japonés'); },
  get ruso() { return tr('Ruso'); }, get chino() { return tr('Chino'); }, get portugues() { return tr('Portugués'); }, get hebreo() { return tr('Hebreo'); }, get yiddish() { return tr('Ídish'); }, get griego() { return tr('Griego'); },
  get coreano() { return tr('Coreano'); }, get arabe() { return tr('Árabe'); }, get hawaiano() { return tr('Hawaiano'); },
};

export const OTRO_IDIOMA: Etiqueta = {
  get nombre() { return tr('Otro idioma'); }, grupo: 'idioma', get definicion() { return tr('La entrada no está en inglés: francés, alemán, latín…'); },
};

export function etiqueta(clave: string): Etiqueta {
  if (clave.startsWith('idioma-')) {
    return { ...OTRO_IDIOMA, nombre: IDIOMAS[clave.slice(7)] ?? clave.slice(7) };
  }
  return ETIQUETAS[clave] ?? { nombre: clave, grupo: 'gramatica', definicion: '' };
}

// El filtro "idioma" junta todos los idiomas que no son inglés.
export function tieneEtiqueta(etiquetas: string[] | null | undefined, filtro: string): boolean {
  if (!etiquetas) return false;
  return filtro === 'idioma' ? etiquetas.some(e => e.startsWith('idioma-')) : etiquetas.includes(filtro);
}

// Colores de cada grupo, para las etiquetas de las tarjetas.
export const COLOR_GRUPO: Record<GrupoEtiqueta, string> = {
  gramatica: 'bg-sky-500/10 border-sky-400/30 text-sky-200',
  traduccion: 'bg-amber-500/10 border-amber-400/30 text-amber-200',
  registro: 'bg-rose-500/10 border-rose-400/30 text-rose-200',
  idioma: 'bg-teal-500/10 border-teal-400/30 text-teal-200',
};
