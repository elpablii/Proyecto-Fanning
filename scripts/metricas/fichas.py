"""Fichas de títulos: contenido/titulos/<slug>.json.

Una ficha por película o serie, con todo lo que se edita a mano:

{
  "titulo": "Intensamente",
  "tipo": "pelicula",                      # "pelicula" o "serie"
  "nivel_fijo": "",                       # opcional: fuerza un nivel; si está vacío se usa el calculado
  "clasificacion": "TE",                   # TE, TE+7, +14, +18
  "duracion": 95,                          # minutos (películas); la trae duracion_tmdb.py
  "tmdb": {"tipo": "movie", "id": 150540}, # o null si todavía no se sabe
  "estreno": "2015-06-19", "generos": ["Animación", "Familia"],
                                           # de TMDB (origen_tmdb.py); se pueden corregir a mano
  "analisis": "…",
  "sinopsis": "…", "poster": "https://…", "fondo": "https://…", "fotos": ["https://…"],
                                           # poster y fondo también pueden ser una imagen propia (para lo que
                                           # no está en TMDB): "/posters/<archivo>.jpg", guardada en
                                           # fanning-dashboard/public/posters/
  "realeza": {"Margot Robbie": ["actua", "produce"]},   # quién de contenido/realeza.json participa y cómo
                                                        # (ver PAPELES); lo escribe realeza_tmdb.py
  "realeza_manual": {"Eminem": ["musica"]},             # opcional: lo que TMDB no sabe (se agrega a mano)
  "personajes_manual": {"Ashley Greene": ["Amanda Mason"]},  # opcional: el personaje, si TMDB no lo tiene
  "color": "#e0479e",                      # opcional: el color de la ficha; si no está, sale del póster (colores.py)
  "pdfs": {
    "vocabulario": ["Vocabularios/2024/…pdf"],
    "dialogos": ["Diálogos/…pdf", {"ruta": "Diálogos/…pdf", "episodio": "SP01"},
                 {"ruta": "Diálogos/…srt", "subtitulos": [1, 1241]}]
  },                                       # también sirven .docx (vocabulario) y .srt (diálogos);
                                           # "subtitulos" toma solo esos subtítulos del archivo (por su número)
  "episodios": {                           # solo series; la clave es el código del episodio
    "S01E01": {"nombre": "S01E01 - Pilot", "analisis": "", "duracion": 22,
               "titulo": "Pilot", "foto": "https://…", "sinopsis": "…",
               "tmdb": {"tipo": "movie", "id": 784047}}   # solo si TMDB lo tiene como película aparte
  }
}

Todo lo demás (vocabulario, cantidades, manifest) se genera desde los PDFs y
nunca se edita a mano.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rutas import RAIZ, absoluta  # noqa: E402
from conteo import normalizar  # noqa: E402

CARPETA = os.path.join(RAIZ, 'contenido', 'titulos')
PUBLIC = os.path.join(RAIZ, 'fanning-dashboard', 'public')
REALEZA = os.path.join(RAIZ, 'contenido', 'realeza.json')
TANDAS = os.path.join(RAIZ, 'contenido', 'tandas.json')
NIVELES = {'A1', 'A2', 'B1', 'B2', 'C1', 'C2'}
CLASIFICACIONES = {'TE', 'TE+7', '+14', '+18'}
ORDEN = ['titulo', 'tipo', 'nivel_fijo', 'clasificacion', 'duracion', 'tmdb', 'estreno', 'generos', 'analisis',
         'sinopsis', 'poster', 'fondo', 'fotos', 'color', 'realeza', 'realeza_manual', 'personajes_manual', 'pdfs', 'episodios']


def slug(titulo):
    """Nombre de archivo de la ficha: 'The Big Bang Theory' -> 'the-big-bang-theory'."""
    return normalizar(titulo).replace(' ', '-') or 'sin-titulo'


def ruta_ficha(titulo):
    return os.path.join(CARPETA, slug(titulo) + '.json')


def imagen_local(url):
    """Archivo en disco de una imagen propia ("/posters/…" -> fanning-dashboard/public/posters/…); None si es de TMDB."""
    if url and url.startswith('/'):
        return os.path.join(PUBLIC, *url.strip('/').split('/'))
    return None


def imagen(url):
    """La imagen tal como la usa la página: vacía si es propia y todavía no está en public/."""
    local = imagen_local(url)
    return '' if local and not os.path.isfile(local) else (url or '')


def cargar_realeza():
    """La Realeza del proyecto (contenido/realeza.json): nombre, reina o rey, rango, id de TMDB, foto y nacimiento."""
    if not os.path.exists(REALEZA):
        return []
    return json.load(open(REALEZA, encoding='utf-8'))


# Cómo participa un artista de la Realeza en un título.
PAPELES = ['actua', 'voz', 'aparece', 'musica', 'produce', 'escribe', 'dirige', 'equipo']


def papeles_realeza(ficha):
    """{artista: [papeles]} de un título: lo que trae TMDB más lo agregado a mano."""
    juntos = {}
    for campo in ('realeza', 'realeza_manual'):
        for n, papeles in (ficha.get(campo) or {}).items():
            juntos.setdefault(n, set()).update(papeles)
    return {n: sorted(p, key=lambda x: PAPELES.index(x) if x in PAPELES else len(PAPELES)) for n, p in sorted(juntos.items())}


def realeza_de(ficha):
    """Artistas de la Realeza que participan en un título."""
    return list(papeles_realeza(ficha))


def ruta_dialogo(d):
    return d if isinstance(d, str) else d['ruta']


def episodio_fijo(d):
    return None if isinstance(d, str) else d.get('episodio')


def tramo(d):
    """[desde, hasta]: los subtítulos (por su número en el SRT) que usa la ficha, si toma solo una parte
    del archivo (un juego con todo el walkthrough en un SRT, repartido en partes). None = el archivo entero."""
    return None if isinstance(d, str) else d.get('subtitulos')


def recortar_subtitulos(lineas, desde, hasta):
    """Los renglones de los subtítulos numerados desde..hasta (inclusive), según su número de orden."""
    from conteo import INDICE, TIEMPO
    inicio = fin = None
    for k, s in enumerate(lineas):
        s = s.strip()
        if not INDICE.match(s):
            continue
        siguiente = next((x.strip() for x in lineas[k + 1:k + 4] if x.strip()), '')
        if not TIEMPO.match(siguiente):
            continue
        n = int(s)
        if inicio is None and n >= desde:
            if n != desde:
                break
            inicio = k
        elif inicio is not None and n > hasta:
            fin = k
            break
    if inicio is None:
        raise ValueError(f'no tiene el subtítulo número {desde}')
    return lineas[inicio:fin]


def lineas_dialogo(d):
    """Renglones del archivo de diálogos de una entrada de "pdfs.dialogos" (solo su tramo, si tiene)."""
    from conteo import leer_lineas
    lineas = leer_lineas(absoluta(ruta_dialogo(d)))
    t = tramo(d)
    return recortar_subtitulos(lineas, *t) if t else lineas


def _tramo_valido(t):
    return (isinstance(t, list) and len(t) == 2 and all(isinstance(x, int) for x in t) and 1 <= t[0] <= t[1])


def ordenar(ficha):
    salida = {k: ficha[k] for k in ORDEN if k in ficha}
    salida.update({k: v for k, v in ficha.items() if k not in salida})
    if 'episodios' in salida:
        salida['episodios'] = dict(sorted(salida['episodios'].items(), key=lambda kv: orden_episodio(kv[0])))
    return salida


def orden_episodio(clave):
    if clave.startswith('SP'):
        return (1.5, int(clave[2:]))  # los especiales van después de la temporada 1
    return (int(clave[1:3]), int(clave[4:]))


def guardar(ficha):
    os.makedirs(CARPETA, exist_ok=True)
    with open(ruta_ficha(ficha['titulo']), 'w', encoding='utf-8') as f:
        json.dump(ordenar(ficha), f, ensure_ascii=False, indent=2)
        f.write('\n')


def validar(ficha, archivo):
    """Errores (impiden publicar) y avisos (datos pendientes) de una ficha, en español."""
    errores, avisos = [], []
    nombre = os.path.basename(archivo)
    if not ficha.get('titulo'):
        errores.append(f'{nombre}: falta "titulo".')
        return errores, avisos
    t = ficha['titulo']
    if slug(t) + '.json' != nombre:
        errores.append(f'{nombre}: el archivo debería llamarse "{slug(t)}.json" (según su título "{t}").')
    if ficha.get('tipo') not in ('pelicula', 'serie'):
        errores.append(f'{t}: "tipo" debe ser "pelicula" o "serie".')
    pdfs = ficha.get('pdfs') or {}
    if not pdfs.get('vocabulario'):
        errores.append(f'{t}: no tiene ningún PDF de vocabulario en "pdfs.vocabulario".')
    for r in pdfs.get('vocabulario', []) + [ruta_dialogo(d) for d in pdfs.get('dialogos', [])]:
        if not os.path.exists(absoluta(r)):
            errores.append(f'{t}: no existe el PDF "{r}". Corrige la ruta o quítalo de la ficha.')
    for d in pdfs.get('dialogos', []):
        if tramo(d) is not None and not _tramo_valido(tramo(d)):
            errores.append(f'{t}: "subtitulos" de "{ruta_dialogo(d)}" debe ser [desde, hasta], por ejemplo [1, 1241].')
    for k in ficha.get('episodios') or {}:
        if not re.fullmatch(r'S\d{2}E\d{2}|SP\d{2}', k):
            errores.append(f'{t}: el episodio "{k}" debe tener el formato S01E01 (o SP01 para especiales).')
    if not pdfs.get('dialogos'):
        avisos.append(f'{t}: sin PDF de diálogos (se mostrará con 0 líneas).')
    # El nivel MCER lo calcula nivel.py; "nivel_fijo" solo sirve para forzar uno a mano.
    fijos = [(t, ficha.get('nivel_fijo'))] + [(f'{t} {k}', e.get('nivel_fijo')) for k, e in (ficha.get('episodios') or {}).items()]
    for donde, nivel in fijos:
        if nivel and not set(re.split(r'[/-]', nivel)) <= NIVELES:
            errores.append(f'{donde}: el nivel_fijo "{nivel}" no es válido (usa A1, A2, B1, B2, C1, C2 o rangos como B1-B2).')
    nombres = {a['nombre'] for a in cargar_realeza()}
    for campo in ('realeza', 'realeza_manual'):
        valor = ficha.get(campo)
        if valor is None:
            continue
        if not isinstance(valor, dict):
            errores.append(f'{t}: "{campo}" debe ser {{"Nombre": ["musica", ...]}}.')
            continue
        for n, papeles in valor.items():
            if n not in nombres:
                errores.append(f'{t}: "{n}" (en "{campo}") no está en contenido/realeza.json.')
            for p in papeles if isinstance(papeles, list) else [papeles]:
                if p not in PAPELES:
                    errores.append(f'{t}: el papel "{p}" de {n} no es válido (usa {", ".join(PAPELES)}).')
    for n in ficha.get('personajes_manual') or {}:
        if n not in papeles_realeza(ficha):
            errores.append(f'{t}: "{n}" (en "personajes_manual") no figura en "realeza" ni en "realeza_manual".')
    if not ficha.get('clasificacion'):
        avisos.append(f'{t}: falta "clasificacion" (se mostrará TE).')
    elif ficha['clasificacion'] not in CLASIFICACIONES:
        errores.append(f'{t}: la clasificación "{ficha["clasificacion"]}" no es válida (usa TE, TE+7, +14 o +18).')
    if not ficha.get('tmdb'):
        avisos.append(f'{t}: falta el id de TMDB ("tmdb"); sin él no se pueden actualizar póster ni fotos.')
    if not ficha.get('poster'):
        avisos.append(f'{t}: no tiene póster.')
    for campo in ('poster', 'fondo'):
        local = imagen_local(ficha.get(campo))
        if local and not os.path.isfile(local):
            avisos.append(f'{t}: falta la imagen de "{campo}"; guárdala en {os.path.relpath(local, RAIZ)}.')
    return errores, avisos


def cargar(estricto=True):
    """Lee todas las fichas. Con estricto=True corta con un mensaje claro si alguna tiene errores."""
    fichas, errores, avisos = [], [], []
    vistos = {}
    for nombre in sorted(os.listdir(CARPETA)) if os.path.isdir(CARPETA) else []:
        if not nombre.endswith('.json'):
            continue
        archivo = os.path.join(CARPETA, nombre)
        try:
            ficha = json.load(open(archivo, encoding='utf-8'))
        except json.JSONDecodeError as e:
            errores.append(f'{nombre}: el JSON está mal escrito (línea {e.lineno}, columna {e.colno}): {e.msg}.')
            continue
        e, a = validar(ficha, archivo)
        errores += e
        avisos += a
        t = ficha.get('titulo')
        if t in vistos:
            errores.append(f'{nombre} y {vistos[t]} tienen el mismo título "{t}".')
        vistos[t] = nombre
        fichas.append(ficha)
    usados = {}  # ruta -> [(título, tramo)]
    for f in fichas:
        pdfs = f.get('pdfs') or {}
        for d in pdfs.get('vocabulario', []) + pdfs.get('dialogos', []):
            r, t = ruta_dialogo(d), tramo(d)
            for otro, t2 in usados.get(r, []):
                if otro == f['titulo']:
                    continue
                if t and t2 and _tramo_valido(t) and _tramo_valido(t2):
                    if t[0] <= t2[1] and t2[0] <= t[1]:
                        errores.append(f'"{r}": los subtítulos {t[0]}-{t[1]} de "{f["titulo"]}" se cruzan con '
                                       f'los {t2[0]}-{t2[1]} de "{otro}".')
                else:
                    errores.append(f'El PDF "{r}" está en dos fichas: "{otro}" y "{f["titulo"]}".')
            usados.setdefault(r, []).append((f['titulo'], t))
    # Cada ítem de la línea de tiempo apunta a una ficha: "Título" o {"texto": "…", "titulo": "Título"}
    for tanda in cargar_tandas():
        for item in tanda.get('items', []):
            titulo = item if isinstance(item, str) else item.get('titulo')
            if titulo in vistos and isinstance(item, dict) and item.get('episodios'):
                ficha = next(f for f in fichas if f['titulo'] == titulo)
                faltan = [c for c in item['episodios'] if c not in (ficha.get('episodios') or {})]
                if faltan:
                    errores.append(f'contenido/tandas.json, "{tanda.get("title")}": "{item.get("texto")}" nombra '
                                   f'episodios que no están en la ficha de {titulo}: {", ".join(faltan)}.')
            if titulo not in vistos:
                texto = item if isinstance(item, str) else item.get('texto', titulo)
                errores.append(f'contenido/tandas.json, "{tanda.get("title")}": "{texto}" no corresponde a ninguna ficha. '
                               'Escribe el título exacto de la ficha, o usa {"texto": "…", "titulo": "<título de la ficha>"}.')
    if errores and estricto:
        print('No se puede continuar. Corrige esto en contenido/titulos/:')
        for e in errores:
            print('  -', e)
        sys.exit(1)
    return fichas, errores, avisos


def cargar_tandas():
    if not os.path.exists(TANDAS):
        return []
    return json.load(open(TANDAS, encoding='utf-8'))
