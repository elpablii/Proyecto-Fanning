// El idioma de la página: español (el de siempre) o inglés. El código está escrito en español y tr()
// cambia cada texto por su versión en inglés (ver textos-en.ts, que se descarga solo si hace falta).
// El HTML del build sale en español; al cambiar de idioma, ProveedorIdioma vuelve a dibujar la página.
export type Idioma = 'es' | 'en';
export const CLAVE_IDIOMA = 'idioma';

let actual: Idioma = 'es';
let textos: Record<string, string> = {};
let porPatron: (texto: string) => string = x => x;
const avisos = new Set<() => void>();

export const idiomaActual = (): Idioma => actual;

export function suscribirIdioma(aviso: () => void) {
  avisos.add(aviso);
  return () => { avisos.delete(aviso); };
}

export function idiomaGuardado(): Idioma {
  try { return localStorage.getItem(CLAVE_IDIOMA) === 'en' ? 'en' : 'es'; } catch { return 'es'; }
}

export async function cambiarIdioma(idioma: Idioma) {
  if (idioma === 'en') {
    const en = await import('./textos-en');
    textos = en.TEXTOS_EN;
    porPatron = en.porPatron;
  }
  try { localStorage.setItem(CLAVE_IDIOMA, idioma); } catch { /* sin almacenamiento: solo por esta visita */ }
  actual = idioma;
  document.documentElement.lang = idioma;
  avisos.forEach(a => a());
}

// Traduce un texto y conserva sus espacios de los extremos. Lo que no tiene traducción queda igual.
export function tr(texto: string): string {
  if (actual === 'es') return texto;
  const limpio = texto.trim();
  const en = textos[limpio];
  return en === undefined ? porPatron(texto) : texto.replace(limpio, () => en);
}

// Lo mismo para una plantilla: trp`${n} palabras` busca "{0} palabras".
export function trp(partes: TemplateStringsArray, ...valores: unknown[]): string {
  const clave = partes.reduce((s, p, i) => `${s}{${i - 1}}${p}`);
  return tr(clave).replace(/\{(\d+)\}/g, (_, i) => String(valores[Number(i)]));
}
