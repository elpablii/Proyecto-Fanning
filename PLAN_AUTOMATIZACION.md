# Plan de Automatización: subir contenido sin depender de la IA

> **Estado (04/12/2026): implementado.** Las fases 1, 2, 3, 5, 6 y 7 están hechas, junto con el borrador del análisis (opción b). El uso diario está en [COMANDOS.md](COMANDOS.md).
> **Fase 4 descartada:** el proyecto ya no usa Obsidian. Las notas de `Contenidos/` se archivaron sin cambios en `Archivo/Notas Obsidian/` y el comando `notas` se quitó.
> Lo único que sigue siendo a mano: elegir el id de TMDB cuando hay varios candidatos, corregir el análisis y las imágenes propias.
> Diferencias con lo planeado: el alias de diálogos no consulta TMDB; sugiere los PDFs más parecidos para cada ficha sin diálogos y recuerda la elección en `contenido/alias.txt`. Los accesos directos son `fanning.bat` (busca Python solo), `subir.bat` y `lote.bat`.

Objetivo: que agregar vocabularios, diálogos, títulos, tandas, reyes y reinas, citas y ciclos se haga **con scripts** y no con la IA. Los comandos quedan guardados en archivos de texto. La IA solo se usa para lo que de verdad necesita criterio (cambiar reglas o el código) y, cuando se use, que lea poco.

## Diagnóstico: qué ya está automatizado y qué no

| Tarea | Hoy | Qué falta |
|---|---|---|
| Vocabulario nuevo (PDF) | `nuevo` + `actualizar` | Nada: ya es solo un script |
| Diálogos (PDF) | `nuevo` los asigna **si el nombre coincide** | Si el PDF está en inglés y la ficha en español, hay que editar la ficha a mano (o pedírselo a la IA) |
| Ficha nueva | `nuevo` la crea; `ids`, `imagenes`, `origen` la completan | Son 5 o 6 comandos seguidos que hay que recordar; `clasificacion` y `analisis` quedan vacíos (33 fichas sin análisis) |
| Tanda nueva | Editar `contenido/tandas.json` a mano + `tandas` | Escribir el JSON es fácil de romper (comas, ids, episodios `S06E01`…) |
| Rey o reina nuevo | Editar `contenido/realeza.json` a mano + `realeza` + `personajes` | Sin comando para agregarlos; los datos de TMDB ya salen solos |
| Cita de la Realeza | Editar `realeza.json` + `citas` | Sin comando para agregarlas |
| Notas `Contenidos/<Artista>.md` | Las escribe la IA (por eso llevan `[cite: 1]`) | **Se pueden generar completas** con `realeza.json`, las fichas y `tandas.json` |
| Ciclo (año) nuevo | Crear carpetas + editar `ciclos.json` | Sin comando |
| Agrupaciones del diccionario | Editar `agrupaciones.json` | Sin comando |

Conclusión: el conteo y TMDB ya están resueltos. Lo que se le pide a la IA es **editar JSON a mano** y **escribir textos que se pueden armar con los datos**. Este plan reemplaza las dos cosas con comandos.

---

## Fase 1. Un solo comando para subir todo (`subir`)

Nuevo comando que hace en orden lo que hoy son 6 comandos separados:

```
python fanning.py subir            # todo lo nuevo
python fanning.py subir --probar   # muestra qué haría sin escribir
```

Pasos internos (todos ya existen; solo se encadenan):

1. `nuevo`: detecta los PDFs nuevos y crea o completa las fichas.
2. `ids --guardar`: busca en TMDB el id de las fichas nuevas.
3. `imagenes` en las fichas que tienen id y les falta póster (también trae episodios y duración).
4. `origen`, `realeza`, `personajes` y `colores`, solo para las fichas que cambiaron.
5. `actualizar`: cuenta y genera la página.
6. `pendientes --nuevas`: al final, lista **solo** lo que queda por hacer a mano (por ejemplo, «elegir id de TMDB: hay 3 candidatos»).

Si un paso falla (sin internet, sin clave de TMDB), se salta, lo avisa y los demás siguen.

**Archivos:** `fanning.py` (nuevo `cmd_subir`, que llama a las funciones que ya existen).

---

## Fase 2. Alias para los diálogos con otro nombre

Problema: `Dialogues from Inside Out…` no coincide con la ficha `Intensamente`, así que hay que editar la ficha a mano.

Solución, en dos capas:

1. **Automática:** `nuevo` compara también con el **título original de TMDB** (`origen` ya lo trae). Si la ficha tiene id de TMDB, «Inside Out» se encuentra solo.
2. **Manual, sin abrir JSON:** un archivo `contenido/alias.txt`, una línea por alias:
   ```
   Inside Out = Intensamente
   Inside Out II = Intensamente 2
   ```
   Y un comando para asignar un PDF puntual:
   ```
   python fanning.py asignar "Diálogos/Diálogos pelis 2024/Dialogues from Inside Out….pdf" "Intensamente"
   ```

**Archivos:** `scripts/metricas/nuevos_titulos.py`, `fanning.py`, `contenido/alias.txt` (nuevo).

---

## Fase 3. Comandos para lo que hoy se edita a mano

Cada comando valida lo que recibe (que el título tenga ficha, que la fecha sea válida, que el episodio exista) y escribe el JSON con el formato correcto, para no romperlo.

### Tandas
```
python fanning.py tanda --fecha 16/01/2027 "Barbie" "The Big Bang Theory: S06E01-03"
python fanning.py tanda --fecha 23/01/2027 --gala "Love Actually"
python fanning.py tanda --deshacer          # quita la última tanda agregada
```
- Calcula sola el `id` y el número (`75° Tanda`) y escribe el día de la semana.
- `"Serie: S06E01-03"` se convierte en `{"texto": "The Big Bang Theory (T6 EP 1-3)", "titulo": …, "episodios": [...]}`.
- Busca el título aunque se escriba con otras mayúsculas o sin tildes; si hay dudas, muestra las opciones.
- Al final corre `tandas` sola.

### Reyes y reinas
```
python fanning.py realeza agregar "Florence Pugh" --reina
python fanning.py realeza agregar "Pedro Pascal" --rey --rango supremo
python fanning.py realeza agregar "Ana de Armas" --reina --rango platonico
python fanning.py realeza quitar "Nombre"
```
- Agrega la entrada a `realeza.json` y en seguida corre `realeza` y `personajes` (TMDB pone id, foto, nacimiento, títulos y personajes).
- Si TMDB encuentra a varias personas con ese nombre, muestra las opciones con su obra más conocida, y se elige con `--tmdb <id>`.

### Citas
```
python fanning.py cita "Liam Neeson" "There's always a bigger fish." --titulo "Star Wars Episodio I"
```
- La busca en los subtítulos (con lo que ya hace `citas.py`) y anota personaje, episodio y segundo. Si no la encuentra, no la guarda y muestra las líneas más parecidas.

### Ciclo nuevo
```
python fanning.py ciclo 2028 --nombre "Fase …" --descripcion "…"
```
- Crea `Vocabularios/2028/` y `Diálogos/Diálogos pelis 2028/` y lo agrega a `ciclos.json`.

### Agrupaciones del diccionario
```
python fanning.py agrupar juntar "Kick in" "entrar en acción" "hacer efecto"
python fanning.py agrupar separar "Get over" "superar" "pasar por encima"
```

### Clasificación por edad
`clasificacion_tmdb.py` ya existe. Se suma a `subir`: si TMDB tiene la clasificación de Chile (o una equivalente), se escribe sola. Las demás quedan en `pendientes`.

**Archivos:** `fanning.py` (subcomandos), un módulo nuevo `scripts/metricas/editar.py` con las funciones que leen, validan y guardan cada JSON con formato fijo.

---

## ~~Fase 4. Notas de `Contenidos/` generadas por script~~ (descartada: ya no se usa Obsidian)

Hoy la IA escribe cada `Contenidos/<Artista>.md`. Casi todo se puede sacar de los datos:

| Sección de la nota | De dónde sale |
|---|---|
| Encabezado (`Categoría`, `Tipo`, `Estado`, `Amores_Platónicos`) | `realeza.json` (`tipo`, `rango`) |
| Contenido procesado (título, año, tandas) | Fichas con `"realeza"` + `tandas.json` |
| Contenido proyectado | `tandas_futuras.json` / `proximamente.json` |
| Co-protagonistas | Otros miembros de la Realeza en los mismos títulos |
| Palabras, horas y nivel MCER | `fanning-dashboard/data/` |

```
python fanning.py notas              # regenera todas las notas
python fanning.py notas "Zendaya"    # solo una
```

- Plantilla en `scripts/plantillas/artista.md`: se edita la plantilla, no el código.
- Lo escrito a mano va entre `<!-- manual -->` y `<!-- /manual -->` y el script no lo toca. Así se conservan comentarios propios y directores/estudios asociados.
- Sin `[cite: 1]`: las notas quedan limpias para Obsidian.

**Archivos:** `scripts/metricas/notas.py` (nuevo), `scripts/plantillas/artista.md` (nuevo).

---

## Fase 5. Lotes en un archivo de texto (`por_subir.txt`)

Para escribir todo lo de una sesión en un `.txt` y ejecutarlo de una vez:

`por_subir.txt` (ejemplo):
```
# Tanda del sábado
tanda --fecha 16/01/2027 "Cold Pursuit" "Euphoria: S03E05-06"
realeza agregar "Florence Pugh" --reina
cita "Florence Pugh" "…" --titulo "Midsommar"
subir
```

```
python fanning.py lote por_subir.txt           # ejecuta línea por línea
python fanning.py lote por_subir.txt --probar  # muestra qué haría
```

- Las líneas con `#` son comentarios.
- Si una línea falla, se detiene y dice cuál, para no dejar datos a medias.
- Al terminar bien, mueve el archivo a `lotes/hechos/AAAA-MM-DD.txt`: queda un historial de lo que se subió y cuándo.

**Archivos:** `fanning.py` (`cmd_lote`), carpeta `lotes/`.

---

## Fase 6. `COMANDOS.md`: la chuleta

Un archivo corto en la raíz con **recetas para copiar y pegar**, ordenadas por tarea (no por comando):

- «Vi una película nueva» → copiar PDFs + `python fanning.py subir`
- «Vi episodios nuevos de una serie» → lo mismo
- «Hice una tanda» → `python fanning.py tanda …`
- «Nueva reina o nuevo rey» → `python fanning.py realeza agregar …`
- «Una cita» → `python fanning.py cita …`
- «Empieza el año» → `python fanning.py ciclo …`
- «Algo salió mal» → `revisar`, `validar`, `pendientes`, `--probar`
- «Publicar» → `git add -A && git commit -m "…" && git push`

Además, accesos directos opcionales para hacer doble clic en Windows: `subir.bat` y `lote.bat`, que corren el comando y dejan la ventana abierta para leer el resultado.

El README conserva la explicación y remite a `COMANDOS.md` para el día a día.

---

## Fase 7. Que la IA gaste poco cuando sí se use

Un `CLAUDE.md` en la raíz con reglas cortas:

- Para subir contenido, **correr los comandos de `COMANDOS.md`**: no editar JSON a mano ni escribir scripts nuevos de un solo uso.
- **No leer** `fanning-dashboard/data/`, los PDFs ni `scripts/archive/` (son grandes y se generan solos). Para ver datos, usar `pendientes`, `validar` o `actualizar --probar`.
- Para revisar un cambio basta con el `reporte_ultima_actualizacion.md`.
- Con esto, si se le pide «sube lo nuevo», la IA corre un comando y lee un resumen en vez de recorrer cientos de archivos.

---

## Lo que queda a mano (a propósito)

- **`analisis`**: es opinión propia. Opciones:
  - a) Dejarlo opcional: la página oculta la sección si está vacía.
  - b) `python fanning.py analisis "Título"` abre un borrador **armado con datos** (nivel MCER, palabras por minuto, palabras más difíciles, comparación con títulos parecidos, a partir de `revisar_analisis.py`) para completarlo a mano.
  - Recomendado: b), que no necesita IA.
- Elegir el id de TMDB cuando hay varios candidatos (el script muestra las opciones).
- Imágenes propias de títulos que no están en TMDB.

---

## Orden sugerido

| # | Fase | Por qué en este orden | Esfuerzo |
|---|---|---|---|
| 1 | `subir` (Fase 1) + `COMANDOS.md` (Fase 6) + `CLAUDE.md` (Fase 7) | Es lo que más se usa; casi todo es encadenar código que ya existe | Bajo |
| 2 | Tandas y Realeza (Fase 3) | Son las ediciones a mano más frecuentes | Medio |
| 3 | Alias de diálogos (Fase 2) | Quita el aviso más común de `nuevo` | Bajo |
| 4 | Lotes (Fase 5) | Necesita que los comandos de las fases 1 a 3 ya existan | Bajo |
| 5 | Notas de `Contenidos/` (Fase 4) | Es lo que más texto le ahorra a la IA, pero hay que definir bien la plantilla | Medio |
| 6 | Citas, ciclos, agrupaciones, borrador de análisis | Se usan poco | Bajo |

## Cómo se comprueba

- Cada comando nuevo tiene `--probar` y una prueba en `python fanning.py probar` (por ejemplo: `tanda` con una serie produce exactamente el JSON del ejemplo del README).
- `python fanning.py validar` en la revisión automática de GitHub (`.github/workflows/ci.yml`) ya detecta los JSON rotos. Se le suma la validación de `realeza.json`, `tandas.json` y `alias.txt`.
- Prueba final: subir una película, una tanda y una reina nuevas usando **solo** `por_subir.txt` + `lote`, sin abrir ningún JSON.
