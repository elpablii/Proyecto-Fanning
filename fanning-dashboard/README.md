# Dashboard del Proyecto Fanning

La página web del proyecto (Next.js + React + TypeScript).

## Usarla en tu computador

```
npm install
npm run dev
```

Se abre en http://localhost:3000.

## Publicar

```
npm run build
```

Vercel la publica sola al subir los cambios a `main`.

## De dónde salen los datos

Todo lo que muestra la página está en `data/` y lo genera `python fanning.py actualizar` desde la raíz del repositorio, a partir de las fichas de `contenido/` y los PDFs. **No se edita a mano**: el próximo `actualizar` lo vuelve a escribir.

Para agregar o quitar películas y series, ver el `README.md` de la raíz.

## Estructura

| Archivo | Qué es |
|---|---|
| `src/app/page.tsx` | Portada (métricas, ranking, catálogo y buscador) |
| `src/app/peliculas/[slug]/` | Página de cada película |
| `src/app/series/[slug]/` | Página de cada serie |
| `src/app/timeline/` | Línea de tiempo de tandas |
| `src/app/reglas/` | Reglas del proyecto |
| `src/components/` | Componentes de cada página y `ui/` (tarjetas, flashcards, buscador) |
| `src/lib/formato.ts` | Formato de números (punto de miles) |
| `src/lib/clima.ts` | El clima de la portada, de donde estás o de la ciudad que busques: se pide solo al tocar el botón, a Open-Meteo y BigDataCloud (sin clave) |
| `src/lib/feriados.ts` | Los feriados nacionales de Chile, calculados para cada año (calendario y portada) |
| `src/lib/festividades.ts` | Las demás fechas especiales (San Valentín, Halloween, aniversario del proyecto…) y el recuerdo de la Realeza que partió |
| `src/types/manifest.ts` | Tipos de los datos de `data/manifest.json` |

## Idioma y zona horaria

- El código se escribe en español y los textos visibles van con `tr('…')` o, con valores, ``trp`${n} palabras` `` (`src/lib/idioma.ts`). En componentes de servidor: `<T>…</T>`.
- La versión en inglés de cada texto va en `src/lib/textos-en.ts`. Si falta, se ve en español.
- Para saber qué día es hoy: `useHoy` en el navegador y `hoyEn()` en el servidor (`src/lib/zona.ts`), nunca `new Date()` directo.
