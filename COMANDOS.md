# Comandos del Proyecto Fanning

Recetas para copiar y pegar, sin IA. Todo se corre en una terminal (PowerShell o la del editor) **abierta en la carpeta del proyecto**.

- `python fanning.py …` y `.\fanning …` son lo mismo. `.\fanning` busca Python solo; úsalo si `python` abre la Microsoft Store.
- Casi todos los comandos aceptan `--probar`, que muestra qué haría sin cambiar nada.
- Si un comando encuentra un error, dice **«No se hizo nada»** y explica qué corregir.
- Para ver la ayuda de cualquier comando: `python fanning.py tanda --help`.

---

## Lo de todos los días

### Vi una película o episodios nuevos de una serie

1. Copia los PDFs a su carpeta:
   - Vocabulario: `Vocabularios/2027/Palabras desconocidas de <Título> (lista definitiva).pdf`
     (en series: `… de <Serie> (S03EP5-6) (lista definitiva).pdf`)
   - Diálogos: `Diálogos/Diálogos pelis 2027/Dialogues from <Title> to improve the vocabulary in English.pdf`
   - También sirve el **Word** (`.docx`) del vocabulario y un **`.srt`** de diálogos, sin pasarlos a PDF. Si más tarde subes el PDF «(lista definitiva)» de esa misma lista, reemplaza al Word solo (nunca se cuentan los dos).
2. Corre:
   ```
   python fanning.py subir
   ```
   O haz doble clic en **`subir.bat`**.

`subir` hace todo en orden: crea o completa las fichas, agrega los episodios nuevos, trae de TMDB lo que falte (póster, fotos, episodios, duración, géneros, clasificación, Realeza), cuenta todo y actualiza la página. Tarda varios minutos porque lee todos los PDFs.

Al final muestra **qué falta hacer a mano, con el comando exacto para cada cosa**. Lo más común:

- **Falta el id de TMDB** (título nuevo): muestra los candidatos con su enlace. Abre el enlace, confirma que es la película o serie correcta y copia el comando que aparece debajo:
  ```
  python fanning.py imagenes "Cold Pursuit" --id 438650
  python fanning.py subir
  ```
- **Un PDF de diálogos no se asignó** (el PDF está en inglés y la ficha en español): `subir` sugiere el comando `asignar` (ver más abajo).

Para ver solo qué PDFs nuevos hay, sin cambiar nada: `python fanning.py subir --probar`

### Hice una tanda

```
python fanning.py tanda --fecha 16/01/2027 "Cold Pursuit" "Euphoria: T3 EP 5-6" "Pan Am: EP 12-14"
```

- Cada título va entre comillas, escrito como en su ficha (no importan mayúsculas ni tildes; si está mal escrito, sugiere el correcto).
- **Series:** `"Serie: T3 EP 5-6"`. Si la serie tiene una sola temporada basta con `"Serie: EP 5-6"`. También sirven `"S03E05-06"`, `"T1 EP 17 + T2 EP 1-3"` y `"T1 EP 8 + Especial"`.
- **Mostrarlo con otro nombre:** `"Lilo and Stitch II | Lilo y Stitch II: Stitch has a Glitch"` (a la izquierda el título de la ficha; a la derecha, cómo se ve en la línea de tiempo).
- El número (`74° Tanda`), el id y el día de la semana se calculan solos.

Opciones:

| Opción | Qué hace |
|---|---|
| `--fecha hoy` | usa la fecha de hoy |
| `--gala` / `--navidad` / `--fin-de-anio` | agrega «(Gala)», «(Navidad)» o «(Fin de Año)» al título |
| `--parte` | es la parte siguiente de la última tanda (73a, 73b, 73c…) |
| `--ciclo 2026` | una tanda de comienzos de enero que cierra el ciclo anterior |
| `--probar` | la muestra sin guardarla |
| `--deshacer` | quita la última tanda (si te equivocaste) |

La línea de tiempo y el diccionario se regeneran solos (unos 30 segundos).

---

## Realeza (reyes y reinas)

```
python fanning.py realeza agregar "Florence Pugh" --reina
python fanning.py realeza agregar "Pedro Pascal" --rey --rango supremo
python fanning.py realeza agregar "Ana de Armas" --reina --rango platonico
```

Busca a la persona en TMDB y trae su foto, su cumpleaños, en qué títulos del proyecto participa y qué personaje hace. Si hay varias personas con el mismo nombre, muestra las otras opciones; para elegir otra:

```
python fanning.py realeza cambiar "Florence Pugh" --tmdb 1373737
```

Otros cambios:

```
python fanning.py realeza lista                                   # todos, con su rango y cuántas citas tienen
python fanning.py realeza cambiar "Nombre" --rango supremo        # o platonico, o ninguno
python fanning.py realeza cambiar "Nombre" --rey                  # o --reina
python fanning.py realeza cambiar "Nombre" --nacimiento 29/07/1989 # si TMDB no tiene su cumpleaños
python fanning.py realeza cambiar "Nombre" --foto /realeza/nombre.jpg   # o un enlace https://…
python fanning.py realeza cambiar "Nombre" --lugar "Londres, Inglaterra | London, England" --pais GB --nacionalidades "GB, US"
python fanning.py realeza cambiar "Nombre" --nombre-completo "Nombre Segundo Apellido"
python fanning.py realeza origen                                  # completa lo que falte (y las banderas)
python fanning.py realeza quitar "Nombre"                         # lo quita también de las fichas
python fanning.py realeza papel "Eminem" "8 Mile" musica          # lo que TMDB no sabe (una canción, un cameo)
python fanning.py realeza papel "Eminem" "8 Mile" --quitar
python fanning.py realeza papel "Ashley Greene" "Pan Am" actua --personaje "Amanda Mason"   # el personaje, si TMDB no lo tiene
python fanning.py realeza                                          # vuelve a pedir a TMDB los títulos de todos
```

**De dónde es:** el lugar de nacimiento, las nacionalidades y el nombre completo se traen solos de TMDB y Wikidata al agregar a la persona. Se corrigen con `cambiar`: los países van con su código de dos letras (CL, US, GB) y el lugar puede llevar su versión en inglés después de `|`. Lo corregido a mano no se vuelve a tocar.

**Foto propia** (si TMDB no tiene foto de la persona): guarda la imagen en `fanning-dashboard/public/realeza/` y usa `--foto /realeza/<archivo>.jpg`; si la sacaste de internet con licencia libre, anota el autor en `fanning-dashboard/public/realeza/CREDITOS.txt`. TMDB nunca reemplaza la foto ni el cumpleaños que pusiste a mano.

Papeles posibles: `actua`, `voz`, `aparece`, `musica`, `produce`, `escribe`, `dirige`, `equipo`.

Para que se vea en la página: `python fanning.py actualizar` (o el próximo `subir`).

### Citas

```
python fanning.py cita "Liam Neeson" "I don't know who you are." --titulo "Taken I"
```

- Busca la frase en los subtítulos de ese título y anota sola el minuto, el episodio y el personaje. Si no la encuentra tal cual, **no la guarda** y muestra las líneas más parecidas para que copies la exacta.
- `--principal`: la pone primera (es la que sale en su página).
- `--personaje "Bryan Mills"`: si el personaje no sale solo.
- `python fanning.py cita "Liam Neeson" --lista` muestra sus citas numeradas, y `--quitar 3` quita la número 3.

---

## PDFs y fichas

### Un PDF de diálogos no se asignó solo

Pasa cuando el PDF tiene el nombre en inglés y la ficha en español (por ejemplo, *Inside Out* e *Intensamente*). `subir` muestra el comando listo:

```
python fanning.py asignar "Diálogos/Diálogos pelis 2024/Dialogues from Inside Out to improve the vocabulary in English.pdf" "Intensamente"
python fanning.py subir
```

El nombre queda guardado en `contenido/alias.txt` (`Inside Out = Intensamente`) y la próxima vez se asigna solo. También sirve para un PDF de vocabulario que cayó en la ficha equivocada. Si el PDF es un solo episodio especial: `--episodio SP01`.

### Un juego con todos los diálogos en un solo `.srt` (por partes)

Cuando un `.srt` trae el juego entero (un *longplay*) y lo ves por partes, a cada parte se le asigna su tramo de subtítulos, por su número en el `.srt`:

```
python fanning.py asignar "Diálogos/Diálogos pelis 2027/Grand Theft Auto San Andreas … .srt" "GTA San Andreas Part I (In the Beginning - The Green Sabre)" --subtitulos 1-1241
python fanning.py asignar "Diálogos/Diálogos pelis 2027/Grand Theft Auto San Andreas … .srt" "GTA San Andreas Part II (Badlands - Puncture Wounds)" --subtitulos 1242-2488
```

Escribe la ruta completa del `.srt` (aquí está acortada con «…»). Dice cuántas líneas cuentan en ese tramo. Para la parte siguiente, el tramo empieza en el número que sigue al último (aquí, `2489-…`). Si dos tramos se cruzan, no deja hacerlo. El `.srt` queda «sin ficha» en los avisos de `subir` hasta que se asigna la primera parte.

### Cambiar el título de una ficha

Los títulos nuevos salen del nombre del archivo. Para corregir uno:

```
python fanning.py renombrar "Stitch_ The Movie" "Stitch! The Movie"
```

Lo cambia en la ficha, en las tandas, en las citas de la Realeza y en `contenido/alias.txt`.

### Buscar el id de TMDB de un título

```
python fanning.py buscar "Cold Pursuit"
```

Muestra los candidatos, cada uno con su enlace y el comando `imagenes … --id N` para elegirlo.

### Un título que no está en TMDB (una entrevista, una radio de un juego)

Guarda la imagen en `fanning-dashboard/public/posters/` y en la ficha (`contenido/titulos/<titulo>.json`) escribe `"poster": "/posters/<archivo>.jpg"` (y `"fondo"` si quieres). Después: `python fanning.py actualizar`. Sirve también para usar una imagen propia en un título que sí está en TMDB: TMDB nunca reemplaza una imagen `/posters/…`. Todo lo de GTA San Andreas usa la carátula del juego: `"poster": "/posters/gta-san-andreas.jpg"`. Las fotos de la galería (`"fotos"`) también pueden ser propias: las del juego están en `fanning-dashboard/public/posters/gta-san-andreas/` (`"fotos": ["/posters/gta-san-andreas/lowrider.jpg"]`). Anota de dónde salieron en `fanning-dashboard/public/posters/CREDITOS.txt`.

De cada imagen propia la página usa dos copias livianas (`…-342.webp` y `…-1280.webp`). `actualizar` las hace solo; para hacerlas al tiro: `python fanning.py fotos`.

### Clasificación por edad

`subir` la pone sola cuando TMDB tiene la de EE.UU. Si no, edita `"clasificacion"` en la ficha: `TE`, `TE+7`, `+14` o `+18`.

### Análisis del inglés de un título

```
python fanning.py analisis "Cold Pursuit"              # muestra un borrador hecho con las métricas
python fanning.py analisis "Cold Pursuit" --guardar    # lo guarda en la ficha (solo si no tiene análisis)
```

El borrador dice el nivel, el ritmo, la cantidad de palabras desconocidas, los temas y algunas expresiones. Corrígelo o complétalo en `"analisis"` de la ficha y corre `actualizar`.

### Quitar un título

```
python fanning.py quitar "Título"                  # borra la ficha y actualiza la página
python fanning.py quitar "Título" --retirar-pdfs   # además mueve sus PDFs a Retirados/
```

---

## Varias cosas de una vez: `por_subir.txt`

Escribe en `por_subir.txt` un comando por línea (como en esta guía, con o sin `python fanning.py` adelante):

```
# sábado 16/01
tanda --fecha 16/01/2027 "Cold Pursuit" "Euphoria: T3 EP 5-6"
realeza agregar "Florence Pugh" --reina
cita "Liam Neeson" "There's always a bigger fish." --titulo "Star Wars Episodio I The Phantom Menace"
subir
```

Y córrelo:

```
python fanning.py lote por_subir.txt --probar    # muestra qué va a hacer
python fanning.py lote por_subir.txt             # lo hace
```

O doble clic en **`lote.bat`**.

- Las líneas con `#` no se ejecutan.
- Si una línea falla, se detiene ahí y dice cuál. Las anteriores ya se hicieron: bórralas del archivo, corrige la que falló y vuelve a correrlo.
- Al terminar bien, el archivo se copia a `lotes/hechos/<fecha>.txt` (queda el historial) y `por_subir.txt` vuelve a quedar vacío. Con `--conservar` no se vacía.

---

## Una vez al año

### Empieza el año

```
python fanning.py ciclo 2028 --nombre "Fase …" --descripcion "…"
```

Crea `Vocabularios/2028/` y `Diálogos/Diálogos pelis 2028/` y agrega el ciclo a la línea de tiempo. Para cambiar el nombre o la descripción de un ciclo, corre lo mismo con el texto nuevo.

---

## Diccionario

Si dos traducciones de una palabra quedaron en grupos distintos y van juntas:

```
python fanning.py agrupar juntar "Kick in" "entrar en acción" "hacer efecto"
```

Si quedaron juntas y no van juntas:

```
python fanning.py agrupar separar "Mend fences" "valla/cerca reparada"
```

Para quitar una corrección: `python fanning.py agrupar juntar "Kick in" --quitar`. Después: `python fanning.py actualizar`.

Faltas de ortografía en los vocabularios: `python fanning.py revisar ortografia`. Se corrigen en el PDF y después `subir`.

---

## Publicar en la página (GitHub y Vercel)

```
git add -A
git commit -m "Tanda 74 y vocabulario de Cold Pursuit"
git push
```

GitHub revisa que todo esté bien (las pruebas y que las fichas sean válidas) y Vercel publica la página. Para revisarlo antes en tu computador:

```
python fanning.py probar
python fanning.py validar
```

---

## Si algo sale mal

| Qué pasa | Qué hacer |
|---|---|
| `python` abre la Microsoft Store | Usa `.\fanning` en vez de `python fanning.py`, o instala Python (abajo) |
| «Falta la clave de TMDB» o no llegan fotos | `python fanning.py clave TU_CLAVE` (ver «La clave de TMDB» abajo). `python fanning.py clave` solo revisa la que ya está |
| Un paso de `subir` dice «falló» | Los demás pasos se hicieron igual. Suele ser internet o TMDB: vuelve a correr `subir` más tarde |
| Una ficha está mal (JSON roto, PDF que no existe) | `python fanning.py validar` dice cuál y qué corregir |
| Qué datos faltan en las fichas | `python fanning.py pendientes` |
| Un conteo de diálogos raro | `python fanning.py revisar dialogos "Diálogos/…/archivo.pdf"` |
| Me equivoqué en la última tanda | `python fanning.py tanda --deshacer` |
| Quiero deshacer todo lo que no he publicado | `git status` para ver qué cambió y `git restore <archivo>` para volver atrás (con cuidado: se pierde lo no guardado en git) |

---

## Computador nuevo (una sola vez)

1. Instalar Python: `winget install Python.Python.3.13` (o desde python.org, marcando «Add python.exe to PATH»).
2. Instalar lo que usan los scripts: `python -m pip install -r scripts/requirements.txt`
3. La clave de TMDB: `python fanning.py clave TU_CLAVE` (ver abajo).
4. Para ver la página en tu computador: ver `fanning-dashboard/README.md` (necesita Node.js).

---

## La clave de TMDB

Sin ella todo funciona, pero no llegan fotos, pósters, episodios ni los títulos de los reyes y reinas.

1. Entra a [themoviedb.org](https://www.themoviedb.org) con tu cuenta (si no tienes, créala gratis).
2. Arriba a la derecha, tu foto → **Ajustes** → **API** (en el menú de la izquierda). Si nunca la pediste: «Crear» → «Developer», acepta y llena el formulario (uso personal, sitio: el de Vercel).
3. Copia la **Clave de la API** (32 letras y números). **No** el «Token de acceso de lectura», que es largo y empieza con `eyJ`.
4. Pégala en la terminal:
   ```
   python fanning.py clave TU_CLAVE
   ```
   La guarda en `fanning-dashboard/.env.local` (Git no sube ese archivo) y le pregunta a TMDB si sirve.
5. Con la clave puesta, completa lo que faltó mientras no estaba:
   ```
   python fanning.py realeza
   python fanning.py subir
   ```

Para ver si la clave sigue sirviendo: `python fanning.py clave`. La clave no se comparte ni se escribe en ningún otro archivo.

---

## Todos los comandos

```
python fanning.py subir [--probar] [--sin-tmdb]
python fanning.py tanda --fecha DD/MM/AAAA "Título" "Serie: T1 EP 1-3" … [--gala|--navidad|--fin-de-anio] [--parte] [--probar] [--deshacer]
python fanning.py realeza [agregar|cambiar|quitar|papel|lista|origen] "Nombre" [--reina|--rey] [--rango supremo|platonico|ninguno] [--tmdb N] [--nacimiento DD/MM/AAAA] [--foto RUTA] [--lugar "…"] [--pais XX] [--nacionalidades "XX, YY"] [--nombre-completo "…"] [--personaje "…"]
python fanning.py cita "Nombre" "texto" --titulo "Título" [--principal] [--personaje "…"]  |  --lista  |  --quitar N
python fanning.py asignar "ruta.pdf" "Título" [--episodio SP01]
python fanning.py buscar "Título"
python fanning.py clave [TU_CLAVE]
python fanning.py renombrar "Título" "Título nuevo"
python fanning.py asignar "ruta.srt" "Título" --subtitulos DESDE-HASTA
python fanning.py imagenes "Título" [--id N] [--rehacer]
python fanning.py analisis "Título" [--guardar]
python fanning.py ciclo AAAA --nombre "…" --descripcion "…"
python fanning.py agrupar juntar|separar "Palabra" "traducción" … [--quitar]
python fanning.py lote por_subir.txt [--probar] [--conservar]
python fanning.py nuevo
python fanning.py actualizar [--probar]
python fanning.py tandas
python fanning.py quitar "Título" [--retirar-pdfs]
python fanning.py pendientes
python fanning.py ids [--guardar]
python fanning.py origen [--rehacer]
python fanning.py fotos
python fanning.py colores [--rehacer]
python fanning.py personajes
python fanning.py citas
python fanning.py contextos
python fanning.py validar
python fanning.py probar
python fanning.py revisar ortografia
python fanning.py revisar dialogos "ruta.pdf" [--serie]
```
