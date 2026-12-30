import DiccionarioClient, { type TituloDiccionario } from '@/components/diccionario/DiccionarioClient';
import { getDiccionario, getManifest, getRealeza, getTodos } from '@/lib/data';
import { slugsDiccionario } from '@/lib/diccionario';
import { ordenGrupo } from '@/lib/realeza';

export const metadata = {
  title: 'Diccionario Fanning - Proyecto Fanning',
  description: 'Todas las palabras y frases aprendidas en el Proyecto Fanning, con su traducción, dónde aparecieron y en qué tanda se aprendieron.',
};

// Las que vienen con la página; las demás se piden al buscar, filtrar o avanzar.
const PRIMERAS = 30;

export default function DiccionarioPage() {
  const { titulos, tandas, palabras } = getDiccionario();
  const slugs = slugsDiccionario(palabras);
  // Cuántas palabras tiene cada opción del filtro "Tipo".
  const porTipo: Record<string, number> = {};
  for (const p of palabras) {
    for (const clave of new Set((p[6] ?? []).map(x => (x.startsWith('idioma-') ? 'idioma' : x)))) porTipo[clave] = (porTipo[clave] ?? 0) + 1;
  }
  const porTitulo = new Map(getTodos().map(m => [`${m.type ?? 'movie'}:${m.title}`, m]));
  // Los títulos en el mismo orden que los índices del diccionario, con lo poco que muestra cada palabra.
  const lista: TituloDiccionario[] = titulos.map(t => {
    const m = porTitulo.get(`${t.type}:${t.title}`);
    return { title: t.title, type: t.type, poster: m?.posterUrl ?? null, realeza: Object.keys(m?.realeza ?? {}) };
  });
  const enUso = new Set(lista.flatMap(t => t.realeza));
  const artistas = getRealeza()
    .filter(a => enUso.has(a.nombre))
    .sort((a, b) => ordenGrupo(a) - ordenGrupo(b) || a.nombre.localeCompare(b.nombre))
    .map(({ nombre, foto, tipo, rango }) => ({ nombre, foto, tipo, rango }));
  return (
    <DiccionarioClient
      titulos={lista}
      artistas={artistas}
      primeras={palabras.slice(0, PRIMERAS).map((p, i) => ({ i, p, slug: slugs[i] }))}
      tandas={tandas}
      porTipo={porTipo}
      distintas={palabras.length}
      // La cifra oficial del inicio; el diccionario suma lo mismo (ver scripts/metricas/diccionario.py).
      anotaciones={getManifest()?.all?.totalWords ?? palabras.reduce((s, p) => s + p[2], 0)}
      repetidas={palabras.filter(p => p[2] > 1).length}
    />
  );
}
