# Datos de la página

Hay dos zonas que no se mezclan:

| Zona | Qué hay | ¿Se edita a mano? |
|---|---|---|
| `contenido/titulos/*.json` | Una **ficha** por película o serie: clasificación, id de TMDB, análisis, imágenes, PDFs y datos de cada episodio (el nivel de inglés se calcula, no se escribe) | **Sí** |
| `contenido/tandas.json` | La línea de tiempo (tandas y fechas) | **Sí** |
| `Vocabularios/` y `Diálogos/` | Los PDFs, la fuente de verdad de las palabras y las líneas | Sí (se corrigen los PDFs) |
| `fanning-dashboard/data/` | Todo lo que lee la página | **No**: se genera |

Las palabras y las líneas se cuentan con los criterios de `Metodología/`:

- `Criterio de conteo de líneas de diálogo.txt`
- `Criterio de conteo de palabras y frases.txt`

## Atajos del día a día (`fanning.py`)

Lo de esta página se hace con un comando; las recetas están en `COMANDOS.md` (raíz). Resumen:

| Comando | Script | Qué hace |
|---|---|---|
| `subir` | `subir.py` | `nuevo` + episodios nuevos + TMDB (solo lo que falta) + `actualizar` + resumen de lo pendiente |
| `tanda`, `realeza agregar/cambiar/quitar/papel`, `cita`, `ciclo`, `agrupar`, `asignar`, `renombrar`, `clave` | `editar.py` | Editan `contenido/` validando y con el formato de siempre (errores: `ErrorFanning`) |
| `analisis` | `borrador_analisis.py` | Borrador del análisis con las métricas de `data/pelis/` |
| `lote` | `fanning.py` | Corre los comandos de un `.txt` (`por_subir.txt`) y lo archiva en `lotes/hechos/` |

`contenido/alias.txt` (`Nombre del PDF de diálogos = Título de la ficha`) lo usa `nuevos_titulos.py` para asignar PDFs de diálogos con otro nombre; `asignar` lo completa solo. Las pruebas de `editar.py` están en `test_editar.py` (corren con `python fanning.py probar`).

Lo que sigue explica cada paso por separado.

## Agregar una película o serie

Lo normal es `python fanning.py subir`, que hace estos pasos en orden. Por separado:

1. Copia los PDFs a `Vocabularios/<año>/` y `Diálogos/...`.
2. Corre:
   ```
   python scripts/metricas/nuevos_titulos.py
   ```
   Crea la ficha en `contenido/titulos/` (o agrega los PDFs a la ficha que ya existe, por ejemplo episodios nuevos de una serie). Si avisa que un PDF de diálogos no coincide con ninguna ficha, agrega su ruta a mano en `"pdfs"` → `"dialogos"` de la ficha que corresponde.
3. Abre la ficha y completa `clasificacion` (`TE`, `TE+7`, `+14` o `+18`) y `analisis`. Pon el id de TMDB y trae las imágenes:
   ```
   python scripts/metricas/posters_tmdb.py "Título" --id 12345            # película
   python scripts/metricas/posters_tmdb.py "Título" --id 12345 --serie    # serie
   python scripts/metricas/episodios_tmdb.py --serie "Título"             # fotos de episodios (solo series)
   ```
4. Actualiza la página:
   ```
   python scripts/metricas/actualizar.py              # muestra qué cambiaría, no escribe
   python scripts/metricas/actualizar.py --escribir
   ```

## Quitar una película o serie

Borra su ficha de `contenido/titulos/` y corre `actualizar.py --escribir`. Sus datos generados se borran solos. Los PDFs se pueden dejar o borrar; si se dejan, `nuevos_titulos.py` volverá a ofrecer una ficha para ellos.

## La Realeza

La lista está en `contenido/realeza.json` (nombre, `reina` o `rey`, `rango` `supremo` o `platonico` y el id de TMDB). Para sumar a alguien: `python fanning.py realeza agregar "Nombre" --reina` (busca el id en TMDB y corre lo de abajo). Por separado:
```
python fanning.py realeza       # foto, nacimiento y en qué títulos participa (créditos de TMDB)
python fanning.py personajes    # solo los personajes (realeza ya lo corre)
python fanning.py actualizar
```
Cada ficha queda con `"realeza": {"Margot Robbie": ["actua", "produce"]}`: quién participa y cómo, según todos sus créditos en TMDB (actuación, voz, apariciones como sí mismo, producción, música, guion, dirección). Ese campo se reescribe en cada corrida. Además deja `fanning-dashboard/data/personajes.json`, con el nombre de cada personaje que interpreta (para la Galería de Personajes, `/realeza/personajes`); lo escribe `personajes.py`.

TMDB casi nunca registra las canciones que suenan en una película. Esas, y cualquier otra cosa que TMDB no sepa, van en `"realeza_manual"` de la ficha (`python fanning.py realeza papel "Eminem" "8 Mile" musica`), con el mismo formato:
```json
"realeza_manual": {"Eminem": ["musica"]}
```

### Citas

Cada artista puede tener varias citas (líneas de diálogo de sus personajes). La primera es la principal: la que muestran su página (con un botón "Otra cita" para ver las demás) y la Casa Fanning; la Reina o Rey del día las va rotando, una distinta cada vez que le toca. Se escriben a mano en `contenido/realeza.json`, con el título exacto de la ficha:
```json
"citas": [
  {"texto": "You guys ever think about dying?", "titulo": "Barbie", "personaje": "Barbie"},
  {"texto": "We're bad guys. It's what we do.", "titulo": "Escuadrón Suicida", "personaje": "Harley Quinn"}
]
```
Los subtítulos no dicen quién habla, así que la frase se elige a mano. Lo cómodo es `python fanning.py cita "Nombre" "texto" --titulo "Título"`, que la verifica antes de guardarla y completa personaje, episodio y segundo. Si se escriben a mano, después se corre `python fanning.py citas`, que confirma que la frase está en los subtítulos de ese título (sin importar mayúsculas ni puntuación) y anota `episodio` y `segundo`. Si no la encuentra, lo avisa y termina con error.
Los papeles posibles son `actua`, `voz`, `aparece`, `musica` (canta, compone o es coautor de una canción que suena), `produce`, `escribe`, `dirige` y `equipo`.

## Agregar una tanda

`python fanning.py tanda --fecha 16/01/2027 "Título" "Serie: T1 EP 1-3"` agrega el bloque al final de `contenido/tandas.json` (número, id y día de la semana se calculan) y regenera la línea de tiempo. A mano: agrega un bloque igual a los anteriores y corre `python fanning.py tandas`.

## Si algo está mal

`actualizar.py` revisa las fichas antes de publicar. Si una tiene un error (un PDF que no existe, una clasificación o un `nivel_fijo` que no es válido, un JSON mal escrito), se detiene y explica en español qué corregir y en qué archivo. Los datos que faltan (por ejemplo, el id de TMDB) no detienen nada: aparecen al final del reporte.

Cada actualización deja `reporte_ultima_actualizacion.md` con el antes y el después.

## Formato de una ficha

```json
{
  "titulo": "Intensamente",
  "tipo": "pelicula",
  "nivel_fijo": "",
  "clasificacion": "TE",
  "tmdb": { "tipo": "movie", "id": 150540 },
  "analisis": "…",
  "sinopsis": "…",
  "poster": "https://…",
  "fondo": "https://…",
  "fotos": ["https://…"],
  "pdfs": {
    "vocabulario": ["Vocabularios/2024/Palabras desconocidas de Intensamente (lista definitiva).pdf"],
    "dialogos": ["Diálogos/Diálogos pelis 2024/Dialogues from Inside Out to improve the vocabulary in English.pdf"]
  }
}
```

Las series tienen además `"episodios"`, con un bloque por código de episodio (`S01E01`, o `SP01` para especiales):

```json
"episodios": {
  "S01E01": { "nombre": "S01E01 - Pilot", "titulo": "Pilot", "foto": "https://…", "sinopsis": "…" }
}
```

Un PDF de diálogos que es un episodio completo sin marcadores adentro se indica así: `{ "ruta": "Diálogos/…pdf", "episodio": "SP01" }`.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `fichas.py` | Lee, valida y guarda las fichas. `lineas_dialogo(d)` lee un archivo de diálogos de la ficha; si la entrada tiene `"subtitulos": [desde, hasta]`, solo ese tramo del `.srt` (un juego entero repartido en partes; los tramos de un mismo archivo no se pueden cruzar). |
| `conteo.py` `leer_lineas` | Lee PDF (PyMuPDF), Word `.docx` (es un zip con XML: no necesita instalar nada) y `.srt`/`.txt`. En un Word cada párrafo es una entrada, así que `leer_vocabulario(..., parrafos=True)` no une renglones en minúscula y avisa de los párrafos sin «:». |
| `nuevos_titulos.py` | Agrega los PDFs nuevos a las fichas. |
| `actualizar.py` | Cuenta y genera todo lo que lee la página. |
| `buscar_ids_tmdb.py` | Busca el id de TMDB de las fichas que no lo tienen (`python fanning.py ids`). |
| `posters_tmdb.py` / `episodios_tmdb.py` | Traen imágenes y sinopsis de TMDB a las fichas. La clave va en `fanning-dashboard/.env.local`. |
| `conteo.py` / `ranking.py` | Reglas de conteo y de "palabras más repetidas". `ranking.py` también decide qué entradas son la misma palabra (plurales, conjugaciones y traducciones en el mismo sentido); lo que no ve solo se corrige a mano en `contenido/agrupaciones.json` (`juntar` sinónimos, `separar` lo que se juntó por parecido). |
| `nivel.py` + `datos_nivel/` | Nivel de inglés (MCER) de cada título y episodio. `datos_nivel/` tiene las listas CEFR-J y Octanove (con su licencia) y `temas.json`, las áreas especializadas, que se puede editar. Criterio en `Metodología/Criterio de nivel de inglés (MCER).txt`. `nivel_fijo` en una ficha fuerza un nivel a mano. |
| `citas.py` | Verifica las citas de la Realeza contra los subtítulos (`python fanning.py citas`, ver "Citas"). |
| `origen_realeza.py` | Lugar de nacimiento, nacionalidades, nombre completo y banderas de la Realeza, desde TMDB y Wikidata (`python fanning.py realeza origen`). |
| `fotos.py` | Copias livianas en WebP de las imágenes propias (`python fanning.py fotos`). Corre solo en `actualizar`. |
| `colores.py` | El color de cada título, sacado de su póster, para teñir su ficha (`python fanning.py colores`). La ficha puede traer `"color"` a mano, que manda. |
| `origen_tmdb.py` | Géneros y fecha de estreno de cada título, desde TMDB (`python fanning.py origen`). Quedan en la ficha (`"generos"`, `"estreno"`) y se pueden corregir a mano. Los usa "Géneros y Épocas". |
| `diccionario.py` | El Diccionario Fanning (`data/diccionario.json`): todas las palabras, agrupadas como en `ranking.py`, con sus títulos, la tanda en que se aprendieron y sus etiquetas; y `data/diccionario_frases.json`, la línea de los subtítulos de cada una (para la página de cada palabra). Lo corren `actualizar`, `tandas` y `contextos`. |
| `etiquetas.py` | Convierte la nota del final de cada entrada ("(verbo)", "(frase no literal)") en etiquetas y contexto. Los nombres y definiciones están en `fanning-dashboard/src/lib/etiquetas.ts`. Solo, lista las notas que no reconoce: `python scripts/metricas/etiquetas.py`. |
| `contexto.py` | La frase original: busca cada entrada del vocabulario en los subtítulos de su título (`data/contextos.json`), siguiendo el orden del vocabulario (si se dice varias veces, la vez que cae entre sus vecinas) y aceptando frases anotadas con otras palabras. Lo corre `actualizar`; solo, relee todos los diálogos: `python fanning.py contextos`. |
| `verificar_dialogos.py` / `revisar_ortografia.py` | Revisiones: diálogos página por página, ortografía de los vocabularios. Escriben en `verificaciones/` (no se guarda en Git). |
| `test_conteo.py` / `test_nivel.py` | Pruebas: `python fanning.py probar`. |

## Proyección de tandas futuras

`python scripts/metricas/proyeccion.py` lee `información para proyección 2027.txt` (la planificación de 2027 en adelante) y deja en `reporte_proyeccion.md`:
- la proyección de cada tanda: palabras, líneas, duración y reglas incumplidas;
- una propuesta de reacomodo hecha por `planificador.py`;
- la capacidad de los años siguientes.

También deja `fanning-dashboard/data/proximamente.json`: lo planificado donde participa alguien de la Realeza (según el elenco de TMDB y `realeza_manual` de `ajustes.json`), que la página muestra como "Próximamente" en cada artista. Los pósters se piden a TMDB una vez y quedan en `datos_proyeccion/posters.json`. Además deja `fanning-dashboard/data/tandas_futuras.json`: las tandas del txt que todavía no están en la línea de tiempo, tal como están escritas, con el póster de cada título (las usan el Álbum Fanning y el Calendario Real). Hay que volver a correrlo cuando cambie el txt.

Las correcciones al txt van en `datos_proyeccion/ajustes.json`. El plan completo está en `PLAN_PROYECCIONES_2027.md`.
