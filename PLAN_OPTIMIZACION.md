# Plan de optimización de la página

**Avance:** Next.js 16.5.3 ✅ · Fases 1 a 4 ✅ (29/12/2026) · Falta Lighthouse, pospuesto.

Escrito el 29/12/2026 a partir del build de producción. Las cifras son tamaños de archivos del build; todavía no hay mediciones en un navegador (es la Fase 0).

## Diagnóstico

Lo principal ya está bien: las páginas son estáticas, el diccionario pide sus datos aparte, TMDB entrega cada imagen en un tamaño ajustado y los pósters usan `loading="lazy"`. El problema que queda es la **cantidad de HTML**: varias páginas dibujan todas sus tarjetas de una vez.

| Página | HTML | HTML con gzip |
|---|---|---|
| Línea de tiempo | 1.120 KB | 76 KB |
| Inicio | 1.109 KB | 100 KB |
| Personajes | 912 KB | 52 KB |
| Álbum | 750 KB | 55 KB |
| Salón del Trono | 668 KB | 60 KB |
| Ficha de The Big Bang Theory | 618 KB | 42 KB |

Con gzip se descarga poco, pero el navegador igual tiene que procesar todo ese HTML y React activarlo. Eso se nota sobre todo en celulares.

Los datos no son la causa principal: en Personajes son 86 KB de los 912, y en Inicio 198 KB de 1.109.

Otros pesos:

- **Palabras del diccionario:** 2,4 MB (869 KB con gzip) cada vez que se abre el Diccionario.
- **Palabra del día:** el inicio descarga 366 candidatas (35 KB con gzip) para mostrar una.
- **Fuentes:** se precargan 4 archivos (unos 85 KB) en todas las páginas, aunque Outfit ya es solo de la Realeza y Geist Mono se usa en pocos sitios.
- **Fotos propias:** `public/posters/` tiene JPG de 90 a 212 KB sin versiones pequeñas. `tmdb()` solo cambia el tamaño de las imágenes de TMDB.

## Fase 0. Medir y actualizar Next.js

1. Pasar Lighthouse en modo celular a Inicio, Línea de tiempo, Personajes, Diccionario y una serie. Anotar LCP, INP, CLS y TBT en este archivo.
2. Actualizar Next.js de 16.4.2 a 16.5.3 (con `eslint-config-next`). `npm audit` marca avisos de gravedad moderada hasta la 16.4.4, y `next build` termina con error por eso. Va en un commit aparte.

**Listo cuando:** hay cifras de partida y `npm run build` termina sin error.

## Fase 1. Arreglos rápidos ✅

1. **Fuentes** (`src/app/layout.tsx`): `preload: false` en Outfit y Geist Mono. Quattrocento Sans, la general, sigue precargada. Revisar que los títulos de la Realeza no salten al cargar.
2. **Conexión a TMDB** (`src/app/layout.tsx`): `preconnect` a `https://image.tmdb.org`, para que los primeros pósters lleguen antes.
3. **Ventanas que se abren con un clic**: `SearchModal` y `FlashcardViewer` se cargan con `next/dynamic` al abrirlas. `ImageLightbox` quedó igual: son 24 líneas y no compensa otra descarga.
4. **Fotos propias**: `python fanning.py fotos` genera versiones WebP de 342 y 1280 px, y `actualizar` lo corre solo.

**Listo cuando:** solo se precargan los archivos de Quattrocento Sans y ninguna foto propia pasa de 100 KB en una tarjeta.

## Fase 2. Menos HTML por página (la de mayor efecto) ✅

Mostrar un primer grupo y agregar el resto al acercarse al final, con un botón «Ver más» de respaldo. Conviene un solo componente compartido.

Lo hace `usePorPartes` (`src/components/ui/PorPartes.tsx`). El reverso de las cartas y láminas se dibuja al pasar el mouse o voltearlas (`useReverso`).

| Página | Primer grupo | HTML antes | HTML ahora | Ahora con gzip |
|---|---|---|---|---|
| Inicio | 24 títulos | 1.091 KB | 399 KB | 64 KB |
| Línea de tiempo | 12 tandas | 1.092 KB | 279 KB | 33 KB |
| Personajes | 36 cartas, sin reverso | 894 KB | 198 KB | 22 KB |
| Álbum | 6 páginas del ciclo abierto, sin reverso | 731 KB | 296 KB | 33 KB |
| Salón del Trono | todas las cartas, sin reverso | 659 KB | 324 KB | 37 KB |

Cuidados:

- Los filtros y el buscador deben seguir trabajando sobre la lista completa.
- Al volver de una ficha hay que recuperar la posición, y el póster debe seguir «volando» entre páginas.
- Ctrl+F del navegador solo encontrará lo ya mostrado. El buscador propio (Ctrl+K) lo cubre en los títulos.
- Al recargar (F5) muy abajo en una lista larga, la página puede quedar más arriba que antes.

**Listo cuando:** Inicio, Línea de tiempo y Personajes bajan de 400 KB de HTML.

## Fase 3. Menos datos ✅

1. **Palabra del día**: un JSON por candidata (`/diccionario/del-dia/[n]`) y se pide solo el de hoy. De 35 KB a menos de 1 KB.
2. **Inicio**: la lista completa viaja una vez y cada ciclo la usa por referencia (`PortadaCompacta`). No hizo falta una descarga por ciclo. El HTML bajó de 399 a unos 330 KB.
3. **Diccionario**: abre con las 30 primeras palabras. La lista completa (857 KB con gzip) se pide al tocar el buscador o un filtro, o al avanzar. La idea original, dejar los contextos y otras formas para después, solo ahorraba cerca de 10 %: la palabra y su traducción ya son unos 600 KB.

**Resultado:** el Diccionario abre con 25 KB con gzip, antes unos 870 KB. Quien busca o filtra descarga igual la lista completa, una vez por visita.

## Fase 4. Fluidez ✅

1. **Portada**: el confeti de cumpleaños movía `top` y recalculaba la página en cada cuadro; ahora usa `translate`. El confeti y el brillo de los títulos se detienen después de unos segundos.
2. **Desenfoques**: sin `backdrop-blur` en lo que se repite (episodios, cartas, láminas).
3. **Adornos**: el mosaico y el confeti se pausan cuando no están en pantalla. Las partículas del Salón ocupan siempre la ventana, así que no se pausan, pero en celulares va la mitad.

## Orden

Fase 0 → 1 → 2 → medir → 3 → 4. Un commit por fase, para poder deshacer una sin perder las demás.

## Cómo se comprueba

- `npx eslint src` y `npm run build`.
- `python fanning.py probar` y `python fanning.py validar`.
- Lighthouse en las mismas cinco páginas, comparado con la Fase 0. Metas en celular: LCP menor a 2,5 s, INP menor a 200 ms y CLS menor a 0,1.
- A mano: modo claro y oscuro, filtros, buscador, tarjetas de estudio y volver atrás desde una ficha.

## Lo que no hace falta

- **Pasar los pósters a `next/image`:** TMDB ya los entrega en varios tamaños.
- **Una base de datos:** los datos solo cambian con cada publicación.
- **Reducir el CSS:** son 31 KB con gzip.
