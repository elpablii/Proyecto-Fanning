"""Ediciones de contenido/ sin abrir los JSON a mano.

Cada función valida lo que recibe y escribe el archivo con el mismo formato de
siempre, para no romperlo. Las usa fanning.py (tanda, realeza, cita, ciclo,
agrupar, asignar); aquí no hay nada que se ejecute solo.

Si algo no cuadra (un título que no existe, un episodio que no está en la
ficha) se lanza ErrorFanning con un mensaje que explica qué corregir.
"""
import datetime
import difflib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fichas as F  # noqa: E402
from conteo import normalizar  # noqa: E402
from rutas import DATA, RAIZ, absoluta, rel  # noqa: E402

CICLOS = os.path.join(RAIZ, 'contenido', 'ciclos.json')
AGRUPACIONES = os.path.join(RAIZ, 'contenido', 'agrupaciones.json')
ALIAS = os.path.join(RAIZ, 'contenido', 'alias.txt')
DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
GALAS = {'gala': 'Gala', 'navidad': 'Navidad', 'fin_de_anio': 'Fin de Año'}
RANGOS = ('supremo', 'platonico')


ENV_LOCAL = os.path.join(RAIZ, 'fanning-dashboard', '.env.local')
NOMBRES_CLAVE = ('TMDB_API_KEY', 'NEXT_PUBLIC_TMDB_API_KEY')


class ErrorFanning(Exception):
    """Un dato mal escrito en un comando: el mensaje dice cómo corregirlo."""


# ------------------------------------------------------------------ clave de TMDB

def probar_clave(clave):
    """True si TMDB acepta la clave, False si la rechaza; None si no hay conexión."""
    import urllib.error
    import urllib.parse
    import urllib.request
    url = 'https://api.themoviedb.org/3/configuration?' + urllib.parse.urlencode({'api_key': clave})
    try:
        with urllib.request.urlopen(url, timeout=20):
            return True
    except urllib.error.HTTPError as e:
        return False if e.code in (401, 403) else None
    except OSError:
        return None


def guardar_clave(clave, ruta=ENV_LOCAL):
    """Escribe TMDB_API_KEY=clave en .env.local, sin tocar las demás líneas del archivo."""
    clave = clave.strip().strip('"').strip("'")
    if clave.startswith('eyJ'):
        raise ErrorFanning('Esa es el "Token de acceso de lectura" (empieza con eyJ…). '
                           'Copia la otra, la "Clave de la API" (32 letras y números).')
    if not re.fullmatch(r'[0-9a-fA-F]{32}', clave):
        raise ErrorFanning('La clave de TMDB tiene 32 letras y números (0-9, a-f). '
                           'Revisa que la copiaste entera, sin espacios.')
    otras = []
    if os.path.exists(ruta):
        with open(ruta, encoding='utf-8-sig') as f:
            otras = [l.rstrip('\r\n') for l in f
                     if l.strip().partition('=')[0].strip() not in NOMBRES_CLAVE]
    with open(ruta, 'w', encoding='utf-8', newline='\n') as f:  # sin BOM
        f.write('\n'.join([*otras, f'TMDB_API_KEY={clave}']) + '\n')
    return clave


def leer_json(ruta):
    with open(ruta, encoding='utf-8') as f:
        return json.load(f)


def escribir_json(ruta, datos):
    with open(ruta, 'w', encoding='utf-8') as f:
        json.dump(datos, f, ensure_ascii=False, indent=2)
        f.write('\n')


# ------------------------------------------------------------------ títulos

def buscar_ficha(texto, lista):
    """La ficha cuyo título es `texto` (sin importar mayúsculas, tildes ni signos) o el nombre de su archivo."""
    texto = texto.strip()
    for f in lista:
        if texto in (f['titulo'], F.slug(f['titulo'])) or normalizar(texto) == normalizar(f['titulo']):
            return f
    raise ErrorFanning(f'No hay ninguna ficha con el título "{texto}".' + sugerencias(texto, [f['titulo'] for f in lista]))


def sugerencias(texto, opciones):
    por_norma = {normalizar(o): o for o in opciones}
    n = normalizar(texto)
    parecidas = [por_norma[p] for p in difflib.get_close_matches(n, list(por_norma), n=5, cutoff=0.6)]
    parecidas += [o for p, o in por_norma.items() if n and n in p and o not in parecidas]
    if not parecidas:
        return ''
    return ' ¿Quisiste decir: ' + ', '.join(f'"{p}"' for p in parecidas[:5]) + '?'


# ------------------------------------------------------------------ episodios

def temporadas_de(ficha):
    return sorted({int(k[1:3]) for k in (ficha.get('episodios') or {}) if re.fullmatch(r'S\d{2}E\d{2}', k)})


def leer_episodios(spec, ficha):
    """'S06E01-03', 'T6 EP 1-3', 'EP 12-14', 'SP01', 'Especial', 'T1 EP 17 + T2 EP 1-3' -> ['S06E01', ...]."""
    disponibles = ficha.get('episodios') or {}
    temporadas = temporadas_de(ficha)
    claves = []
    for parte in re.split(r'\s*[+,;]\s*', spec.strip()):
        if not parte:
            continue
        p = parte.upper().replace('TEMP.', 'T').replace('TEMP', 'T')
        m = re.fullmatch(r'S(\d+)\s*E(\d+)(?:\s*-\s*(?:S\d+\s*E)?(\d+))?', p)
        if m:
            t, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3) or m.group(2))
        else:
            m = re.fullmatch(r'(?:[TS]\s*(\d+)\s*)?EP?\s*(\d+)(?:\s*-\s*(\d+))?', p)
            if m:
                if m.group(1):
                    t = int(m.group(1))
                elif len(temporadas) <= 1:
                    t = temporadas[0] if temporadas else 1
                else:
                    raise ErrorFanning(f'"{parte}": {ficha["titulo"]} tiene varias temporadas; indica cuál, por ejemplo '
                                       f'"T{temporadas[-1]} EP 1-3" o "S{temporadas[-1]:02d}E01-03".')
                a, b = int(m.group(2)), int(m.group(3) or m.group(2))
            else:
                m = re.fullmatch(r'(?:SP|ESPECIAL(?:ES)?)\s*(\d+)?(?:\s*-\s*(\d+))?', p)
                if not m:
                    raise ErrorFanning(f'No entiendo los episodios "{parte}". Ejemplos: "S06E01-03", "T6 EP 1-3", '
                                       '"EP 12-14", "SP01", "T1 EP 17 + T2 EP 1-3".')
                if m.group(1):
                    a, b = int(m.group(1)), int(m.group(2) or m.group(1))
                    claves += [f'SP{n:02d}' for n in range(a, b + 1)]
                else:
                    claves += sorted(k for k in disponibles if k.startswith('SP'))
                continue
        if b < a:
            raise ErrorFanning(f'"{parte}": el rango de episodios está al revés.')
        claves += [f'S{t:02d}E{n:02d}' for n in range(a, b + 1)]
    claves = list(dict.fromkeys(claves))
    if not claves:
        raise ErrorFanning(f'"{spec}" no nombra ningún episodio.')
    faltan = [c for c in claves if c not in disponibles]
    if faltan:
        hay = ', '.join(rangos_texto(sorted(disponibles, key=F.orden_episodio))) or 'ninguno'
        raise ErrorFanning(f'{ficha["titulo"]} no tiene los episodios {", ".join(faltan)} en su ficha (tiene: {hay}). '
                           '¿Ya copiaste su PDF de vocabulario y corriste "python fanning.py subir"?')
    return sorted(claves, key=F.orden_episodio)


def tramos(numeros):
    """[1, 2, 3, 5] -> ['1-3', '5']."""
    salida, inicio, previo = [], None, None
    for n in sorted(numeros):
        if previo is not None and n == previo + 1:
            previo = n
            continue
        if inicio is not None:
            salida.append(f'{inicio}-{previo}' if previo != inicio else f'{inicio}')
        inicio = previo = n
    if inicio is not None:
        salida.append(f'{inicio}-{previo}' if previo != inicio else f'{inicio}')
    return salida


def rangos_texto(claves):
    """['S01E01', 'S01E02', 'S02E05'] -> ['S01E01-02', 'S02E05'] (para mensajes)."""
    por_t = {}
    for c in claves:
        if not c.startswith('SP'):
            por_t.setdefault(int(c[1:3]), []).append(int(c[4:]))
    salida = []
    for t, ns in sorted(por_t.items()):
        for tramo in tramos(ns):
            a, _, b = tramo.partition('-')
            salida.append(f'S{t:02d}E{int(a):02d}' + (f'-{int(b):02d}' if b else ''))
    return salida + [c for c in claves if c.startswith('SP')]


def texto_episodios(titulo, claves, ficha):
    """Cómo se muestra en la línea de tiempo: 'Pan Am (EP 12-14)', 'The Big Bang Theory (T1 EP 17 + T2 EP 1-3)'."""
    varias = len(temporadas_de(ficha)) > 1
    por_t = {}
    for c in claves:
        if not c.startswith('SP'):
            por_t.setdefault(int(c[1:3]), []).append(int(c[4:]))
    partes = [(f'T{t} ' if varias else '') + 'EP ' + ', '.join(tramos(ns)) for t, ns in sorted(por_t.items())]
    especiales = [c for c in claves if c.startswith('SP')]
    if especiales:
        partes.append('Especial' if len(especiales) == 1 else f'{len(especiales)} Especiales')
    return f'{titulo} ({" + ".join(partes)})'


# ------------------------------------------------------------------ tandas

def leer_item(texto, lista):
    """Un ítem de tanda escrito en la consola:
         "Barbie"
         "The Big Bang Theory: T6 EP 1-3"            (episodios de una serie)
         "Lilo and Stitch II | Lilo y Stitch II"     (título de la ficha | cómo se muestra)
       Devuelve lo que va en "items" de contenido/tandas.json."""
    mostrar = None
    if '|' in texto:
        texto, mostrar = (x.strip() for x in texto.split('|', 1))
    episodios = None
    try:
        ficha = buscar_ficha(texto, lista)
    except ErrorFanning:
        if ':' not in texto:
            raise
        titulo, _, spec = texto.rpartition(':')
        ficha = buscar_ficha(titulo, lista)
        if ficha['tipo'] != 'serie':
            raise ErrorFanning(f'"{ficha["titulo"]}" es una película: no lleva episodios.')
        episodios = leer_episodios(spec, ficha)
    if episodios:
        return {'texto': mostrar or texto_episodios(ficha['titulo'], episodios, ficha),
                'titulo': ficha['titulo'], 'episodios': episodios}
    if mostrar and mostrar != ficha['titulo']:
        return {'texto': mostrar, 'titulo': ficha['titulo']}
    return ficha['titulo']


def leer_fecha(texto):
    t = texto.strip().lower()
    if t == 'hoy':
        return datetime.date.today()
    for formato in ('%d/%m/%Y', '%d-%m-%Y', '%Y-%m-%d', '%d/%m/%y'):
        try:
            return datetime.datetime.strptime(t, formato).date()
        except ValueError:
            pass
    raise ErrorFanning(f'No entiendo la fecha "{texto}". Escríbela como 16/01/2027.')


def fecha_texto(fecha):
    return f'{DIAS[fecha.weekday()]}, {fecha:%d/%m/%Y}'


def fecha_de_tanda(tanda):
    m = re.search(r'(\d{2}/\d{2}/\d{4})', tanda.get('date', ''))
    return datetime.datetime.strptime(m.group(1), '%d/%m/%Y').date() if m else None


def numero_de(titulo):
    """'73b° Tanda (Navidad)' -> (73, 'b')."""
    m = re.match(r'(\d+)([a-z]?)°', titulo)
    if not m:
        raise ErrorFanning(f'No entiendo el número de la tanda "{titulo}".')
    return int(m.group(1)), m.group(2)


def nueva_tanda(tandas, fecha, items, gala=None, parte=False, ciclo=None):
    """Arma la tanda que sigue a la última. Con parte=True es la siguiente parte (b, c…) de la última.
    Devuelve (tanda, renombrada): renombrada es el título nuevo de la anterior si pasó a ser la parte 'a'."""
    if not items:
        raise ErrorFanning('La tanda no tiene ningún título.')
    ultima = tandas[-1] if tandas else None
    renombrada = None
    if ultima is None:
        numero, letra = 1, ''
    else:
        n, l = numero_de(ultima['title'])
        if parte:
            if not l:
                renombrada = re.sub(r'^(\d+)°', r'\g<1>a°', ultima['title'])
                l = 'a'
            numero, letra = n, chr(ord(l) + 1)
        else:
            numero, letra = n + 1, ''
    titulo = f'{numero}{letra}° Tanda' + (f' ({GALAS[gala]})' if gala else '')
    tanda = {'id': max((t['id'] for t in tandas), default=0) + 1, 'title': titulo, 'date': fecha_texto(fecha)}
    if ciclo:
        tanda['ciclo'] = str(ciclo)
    tanda['items'] = items
    return tanda, renombrada


def agregar_tanda(fecha, textos, gala=None, parte=False, ciclo=None, probar=False):
    lista, _, _ = F.cargar(estricto=False)
    tandas = F.cargar_tandas()
    items = [leer_item(t, lista) for t in textos]
    fecha = leer_fecha(fecha)
    tanda, renombrada = nueva_tanda(tandas, fecha, items, gala, parte, ciclo)
    previa = fecha_de_tanda(tandas[-1]) if tandas else None
    if previa and fecha < previa:
        print(f'Aviso: la fecha {fecha:%d/%m/%Y} es anterior a la de la última tanda ({previa:%d/%m/%Y}).')
    if renombrada:
        print(f'La tanda anterior pasa a llamarse "{renombrada}".')
    print(json.dumps(tanda, ensure_ascii=False, indent=2))
    if probar:
        print('\n(--probar: no se guardó nada)')
        return None
    if renombrada:
        tandas[-1]['title'] = renombrada
    tandas.append(tanda)
    escribir_json(F.TANDAS, tandas)
    print(f'\nGuardada "{tanda["title"]}" en contenido/tandas.json.')
    return tanda


def deshacer_tanda():
    tandas = F.cargar_tandas()
    if not tandas:
        raise ErrorFanning('No hay tandas.')
    quitada = tandas.pop()
    n, l = numero_de(quitada['title'])
    # si quedó sola una parte "a", vuelve a ser una tanda normal
    if l == 'b' and tandas and numero_de(tandas[-1]['title']) == (n, 'a'):
        tandas[-1]['title'] = re.sub(r'^(\d+)a°', r'\g<1>°', tandas[-1]['title'])
    escribir_json(F.TANDAS, tandas)
    print(f'Quitada "{quitada["title"]}" ({quitada["date"]}).')


# ------------------------------------------------------------------ Realeza

def guardar_realeza(realeza):
    escribir_json(F.REALEZA, realeza)
    # la página lee la copia de data/ (la misma que deja "actualizar")
    with open(os.path.join(DATA, 'realeza.json'), 'w', encoding='utf-8') as f:
        json.dump(realeza, f, ensure_ascii=False, indent=2)


def artista(realeza, nombre):
    for a in realeza:
        if normalizar(a['nombre']) == normalizar(nombre):
            return a
    raise ErrorFanning(f'"{nombre}" no está en la Realeza.' + sugerencias(nombre, [a['nombre'] for a in realeza]))


def buscar_persona(nombre):
    """Candidatos de TMDB para un nombre: [(id, nombre, conocido por, popularidad)], el más popular primero."""
    from episodios_tmdb import tmdb
    resultados = (tmdb('search/person', query=nombre) or {}).get('results', [])
    salida = []
    for p in sorted(resultados, key=lambda p: -p.get('popularity', 0))[:6]:
        obras = ', '.join((o.get('title') or o.get('name') or '') for o in p.get('known_for', [])[:3])
        salida.append((p['id'], p['name'], obras, p.get('popularity', 0)))
    return salida


def agregar_artista(nombre, tipo, rango=None, tmdb_id=None, buscar=True):
    realeza = F.cargar_realeza()
    for a in realeza:
        if normalizar(a['nombre']) == normalizar(nombre):
            raise ErrorFanning(f'"{a["nombre"]}" ya está en la Realeza. Para cambiar su tipo, rango o id de TMDB: '
                               f'python fanning.py realeza cambiar "{a["nombre"]}" --rango supremo')
    nuevo = {'nombre': nombre.strip(), 'tipo': tipo}
    if rango:
        nuevo['rango'] = rango
    if tmdb_id:
        nuevo['tmdb'] = int(tmdb_id)
    elif buscar:
        candidatos = buscar_persona(nombre)
        if candidatos:
            nuevo['tmdb'] = candidatos[0][0]
            print(f'TMDB: {candidatos[0][1]} (id {candidatos[0][0]}), conocido por: {candidatos[0][2]}')
            if len(candidatos) > 1:
                print('Si no es esa persona, otras con ese nombre:')
                for c in candidatos[1:]:
                    print(f'   id {c[0]}: {c[1]} ({c[2]})')
                print(f'   y corrige con: python fanning.py realeza cambiar "{nombre}" --tmdb <id>')
        else:
            print(f'TMDB no encontró a "{nombre}". Busca su id en themoviedb.org y ponlo con:'
                  f' python fanning.py realeza cambiar "{nombre}" --tmdb <id>')
    realeza.append(nuevo)
    guardar_realeza(realeza)
    print(f'Agregado a la Realeza: {nombre} ({tipo}{", " + rango if rango else ""}).')
    return nuevo


def leer_nacimiento(texto):
    """'29/07/1989' o '1989-07-29' -> '1989-07-29' (como lo guarda TMDB)."""
    t = texto.strip()
    for formato in ('%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y'):
        try:
            return datetime.datetime.strptime(t, formato).date().isoformat()
        except ValueError:
            pass
    raise ErrorFanning(f'Fecha no válida: "{texto}". Escríbela como DD/MM/AAAA, por ejemplo 29/07/1989.')


PUBLICO = os.path.join(RAIZ, 'fanning-dashboard', 'public')


def leer_foto(texto):
    """Un enlace https://… o una imagen guardada en fanning-dashboard/public (por ejemplo /realeza/nombre.jpg)."""
    t = texto.strip().replace('\\', '/')
    if re.match(r'https://\S+$', t):
        return t
    if t.startswith('fanning-dashboard/public/'):
        t = t[len('fanning-dashboard/public'):]
    if not t.startswith('/'):
        t = '/' + t
    if not os.path.isfile(os.path.join(PUBLICO, *t.strip('/').split('/'))):
        raise ErrorFanning(f'No encuentro la imagen "{texto}". Guárdala en fanning-dashboard/public/realeza/ '
                           'y escribe la ruta desde /realeza/…, o pega un enlace https://…')
    return t


def leer_paises(texto):
    """'us, GB' -> ['US', 'GB'] (códigos de dos letras, como en las direcciones de internet: CL, US, GB)."""
    codigos = [c.upper() for c in re.split(r'[\s,]+', texto.strip()) if c]
    malos = [c for c in codigos if not re.fullmatch(r'[A-Z]{2}', c)]
    if malos or not codigos:
        raise ErrorFanning(f'País no válido: {", ".join(malos) or "(ninguno)"}. Usa códigos de dos letras: CL, US, GB, MX…')
    return list(dict.fromkeys(codigos))


def cambiar_origen(a, lugar=None, pais=None, nacionalidades=None, nombre_completo=None):
    """De dónde es: "origen" de un artista (ver origen_realeza.py). El lugar puede ser "Londres | London"."""
    origen = dict(a.get('origen') or {})
    if lugar:
        es, _, en = (p.strip() for p in lugar.partition('|'))
        origen['lugar'] = es
        origen.pop('lugar_en', None)
        if en and en != es:
            origen['lugar_en'] = en
    if pais:
        codigos = leer_paises(pais)
        if len(codigos) != 1:
            raise ErrorFanning('--pais lleva un solo código; las demás van en --nacionalidades.')
        origen['pais'] = codigos[0]
    if nacionalidades:
        origen['nacionalidades'] = leer_paises(nacionalidades)
    if nombre_completo:
        origen['nombre_completo'] = nombre_completo.strip()
    orden = ['lugar', 'lugar_en', 'pais', 'nacionalidades', 'nombre_completo']
    a['origen'] = {k: origen[k] for k in orden if k in origen}


def cambiar_artista(nombre, tipo=None, rango=None, tmdb_id=None, nacimiento=None, foto=None, **origen):
    realeza = F.cargar_realeza()
    a = artista(realeza, nombre)
    nacimiento = leer_nacimiento(nacimiento) if nacimiento else None
    foto = leer_foto(foto) if foto else None
    if tipo:
        a['tipo'] = tipo
    if rango == 'ninguno':
        a.pop('rango', None)
    elif rango:
        a['rango'] = rango
    if tmdb_id:
        if a.get('tmdb') != int(tmdb_id):
            for campo in ('foto', 'nacimiento', 'fallecimiento', 'origen'):
                a.pop(campo, None)  # eran de la persona equivocada
        a['tmdb'] = int(tmdb_id)
    # Lo escrito a mano queda: TMDB solo completa la foto y el cumpleaños que faltan.
    if nacimiento:
        a['nacimiento'] = nacimiento
    if foto:
        a['foto'] = foto
    if any(origen.values()):
        cambiar_origen(a, **origen)
    # mismo orden de campos que el resto
    orden = ['nombre', 'tipo', 'rango', 'tmdb', 'foto', 'nacimiento', 'fallecimiento', 'origen', 'citas']
    i = realeza.index(a)
    realeza[i] = {k: a[k] for k in orden if k in a} | {k: v for k, v in a.items() if k not in orden}
    guardar_realeza(realeza)
    r = realeza[i]
    print(f'{r["nombre"]}: {r["tipo"]}' + (f', {r["rango"]}' if r.get('rango') else '') +
          (f', TMDB {r["tmdb"]}' if r.get('tmdb') else '') +
          (f', nació el {r["nacimiento"]}' if nacimiento else '') + (f', foto {r["foto"]}' if foto else '') +
          (f', origen {r["origen"]}' if any(origen.values()) else ''))


def quitar_artista(nombre):
    realeza = F.cargar_realeza()
    a = artista(realeza, nombre)
    realeza.remove(a)
    guardar_realeza(realeza)
    lista, _, _ = F.cargar(estricto=False)
    for f in lista:
        cambio = False
        for campo in ('realeza', 'realeza_manual'):
            if a['nombre'] in (f.get(campo) or {}):
                del f[campo][a['nombre']]
                if not f[campo]:
                    del f[campo]
                cambio = True
        if cambio:
            F.guardar(f)
            print(f'   quitado de la ficha de {f["titulo"]}')
    print(f'{a["nombre"]} ya no está en la Realeza.')


def papel_manual(nombre, titulo, papeles, quitar=False, personaje=None):
    """Lo que TMDB no sabe: "realeza_manual" de una ficha (por ejemplo, una canción suya en la película)."""
    a = artista(F.cargar_realeza(), nombre)
    lista, _, _ = F.cargar(estricto=False)
    ficha = buscar_ficha(titulo, lista)
    manual = ficha.setdefault('realeza_manual', {})
    if quitar:
        manual.pop(a['nombre'], None)
        (ficha.get('personajes_manual') or {}).pop(a['nombre'], None)
    else:
        malos = [p for p in papeles if p not in F.PAPELES]
        if malos or not papeles:
            raise ErrorFanning(f'Papel no válido: {", ".join(malos) or "(ninguno)"}. Usa: {", ".join(F.PAPELES)}.')
        manual[a['nombre']] = sorted(set(manual.get(a['nombre'], [])) | set(papeles), key=F.PAPELES.index)
        if personaje:
            ficha.setdefault('personajes_manual', {})[a['nombre']] = [p.strip() for p in personaje.split(' / ')]
    if not manual:
        del ficha['realeza_manual']
    if not ficha.get('personajes_manual'):
        ficha.pop('personajes_manual', None)
    F.guardar(ficha)
    actual = F.papeles_realeza(ficha).get(a['nombre'])
    print(f'{ficha["titulo"]}: {a["nombre"]} ' + (f'({", ".join(actual)})' if actual else 'ya no figura'))


def listar_realeza():
    realeza = F.cargar_realeza()
    for tipo in ('reina', 'rey'):
        grupo = [a for a in realeza if a.get('tipo') == tipo]
        print(f'\n{"Reinas" if tipo == "reina" else "Reyes"} ({len(grupo)}):')
        for a in grupo:
            extra = [a['rango']] if a.get('rango') else []
            extra += [f'TMDB {a["tmdb"]}'] if a.get('tmdb') else ['sin TMDB']
            extra += [f'{len(a.get("citas") or [])} citas']
            print(f'   {a["nombre"]}  ({", ".join(extra)})')


# ------------------------------------------------------------------ citas

def reloj(segundos):
    """4004 -> '1:06:44'; 1709 -> '28:29'."""
    s = int(segundos)
    return f'{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}' if s >= 3600 else f'{s // 60}:{s % 60:02d}'


def personaje_de(nombre, titulo):
    ruta = os.path.join(DATA, 'personajes.json')
    if not os.path.exists(ruta):
        return None
    for t in leer_json(ruta).get(nombre, []):
        if t.get('titulo') == titulo and t.get('personajes'):
            return t['personajes'][0]
    return None


def agregar_cita(nombre, texto, titulo, personaje=None, principal=False):
    import citas
    realeza = F.cargar_realeza()
    a = artista(realeza, nombre)
    lista, _, _ = F.cargar(estricto=False)
    ficha = buscar_ficha(titulo, lista)
    if not ficha['pdfs'].get('dialogos'):
        raise ErrorFanning(f'{ficha["titulo"]} no tiene PDF de diálogos: no se puede verificar la cita.')
    if any(citas.plano(c['texto']) == citas.plano(texto) for c in a.get('citas') or []):
        raise ErrorFanning(f'{a["nombre"]} ya tiene esa cita.')
    print(f'Buscando la cita en los subtítulos de {ficha["titulo"]}…')
    subs = citas.subtitulos(ficha)
    lugar = citas.ubicar(texto, subs)
    if not lugar:
        buscada = citas.plano(texto)
        puntaje = sorted(((difflib.SequenceMatcher(None, buscada, citas.plano(t)).ratio(), e, s, t)
                          for e, s, t in subs), reverse=True)[:5]
        mensaje = f'La cita no está tal cual en los subtítulos de {ficha["titulo"]}. Las líneas más parecidas:\n'
        for _, e, s, t in puntaje:
            donde = (f'{e} ' if e else '') + (reloj(s) if s is not None else '')
            mensaje += f'   [{donde.strip()}] {" ".join(t.split())}\n'
        raise ErrorFanning(mensaje + 'Copia el texto exacto de una de ellas (puede ser solo una parte) y vuelve a intentarlo.')
    episodio, segundo = lugar
    if a['nombre'] not in F.papeles_realeza(ficha):
        print(f'Aviso: {a["nombre"]} no figura en la ficha de {ficha["titulo"]}. Si participa y TMDB no lo sabe: '
              f'python fanning.py realeza papel "{a["nombre"]}" "{ficha["titulo"]}" actua')
    cita = {'texto': texto.strip(), 'titulo': ficha['titulo']}
    personaje = personaje or personaje_de(a['nombre'], ficha['titulo'])
    if personaje:
        cita['personaje'] = personaje
    if episodio:
        cita['episodio'] = episodio
    if segundo is not None:
        cita['segundo'] = int(segundo)
    a.setdefault('citas', [])
    if principal:
        a['citas'].insert(0, cita)
    else:
        a['citas'].append(cita)
    guardar_realeza(realeza)
    print(f'Cita guardada para {a["nombre"]}: "{cita["texto"]}" ({ficha["titulo"]}'
          + (f', {episodio}' if episodio else '') + (f', {reloj(segundo)}' if segundo is not None else '')
          + (f', {personaje}' if personaje else ', sin personaje: agrégalo con --personaje') + ')')


def listar_citas(nombre):
    a = artista(F.cargar_realeza(), nombre)
    citas_a = a.get('citas') or []
    if not citas_a:
        print(f'{a["nombre"]} no tiene citas.')
    for i, c in enumerate(citas_a, 1):
        print(f'  {i}. "{c["texto"]}" ({c["titulo"]}' + (f', {c["personaje"]}' if c.get('personaje') else '') + ')'
              + ('  <- principal' if i == 1 else ''))


def quitar_cita(nombre, numero):
    realeza = F.cargar_realeza()
    a = artista(realeza, nombre)
    citas_a = a.get('citas') or []
    if not 1 <= numero <= len(citas_a):
        raise ErrorFanning(f'{a["nombre"]} tiene {len(citas_a)} citas: usa un número del 1 al {len(citas_a)}.')
    c = citas_a.pop(numero - 1)
    if not citas_a:
        a.pop('citas', None)
    guardar_realeza(realeza)
    print(f'Quitada: "{c["texto"]}"')


# ------------------------------------------------------------------ ciclos

def agregar_ciclo(anio, nombre=None, descripcion=None):
    anio = str(anio)
    if not re.fullmatch(r'\d{4}', anio):
        raise ErrorFanning(f'"{anio}" no es un año.')
    ciclos = leer_json(CICLOS)
    ciclo = next((c for c in ciclos if c['anio'] == anio), None)
    if ciclo is None and not nombre:
        raise ErrorFanning(f'Falta el nombre del ciclo {anio}: --nombre "Fase …" --descripcion "…"')
    for carpeta in (os.path.join(RAIZ, 'Vocabularios', anio), os.path.join(RAIZ, 'Diálogos', f'Diálogos pelis {anio}')):
        if not os.path.isdir(carpeta):
            os.makedirs(carpeta)
            print(f'Carpeta creada: {rel(carpeta)}/')
    if ciclo is None:
        ciclo = {'anio': anio, 'nombre': nombre, 'descripcion': descripcion or ''}
        ciclos.append(ciclo)
        ciclos.sort(key=lambda c: c['anio'])
    else:
        if nombre:
            ciclo['nombre'] = nombre
        if descripcion:
            ciclo['descripcion'] = descripcion
    escribir_json(CICLOS, ciclos)
    print(f'Ciclo {anio}: {ciclo["nombre"]}. {ciclo["descripcion"]}')


# ------------------------------------------------------------------ agrupaciones

def escribir_agrupaciones(datos):
    """Mismo formato del archivo: una agrupación por línea."""
    lineas = ['{', f'  "_leeme": {json.dumps(datos["_leeme"], ensure_ascii=False)},']
    for i, clave in enumerate(('juntar', 'separar')):
        grupos = datos.get(clave, [])
        lineas.append(f'  "{clave}": [')
        lineas += [f'    {json.dumps(g, ensure_ascii=False)}' + (',' if j < len(grupos) - 1 else '') for j, g in enumerate(grupos)]
        lineas.append('  ]' + (',' if i == 0 else ''))
    lineas.append('}')
    with open(AGRUPACIONES, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lineas) + '\n')


def agrupar(accion, palabra, traducciones, quitar=False):
    datos = leer_json(AGRUPACIONES)
    grupos = datos.setdefault(accion, [])
    if quitar:
        antes = len(grupos)
        grupos[:] = [g for g in grupos if normalizar(g['palabra']) != normalizar(palabra)]
        if len(grupos) == antes:
            raise ErrorFanning(f'"{palabra}" no está en "{accion}".')
        print(f'Quitadas {antes - len(grupos)} agrupaciones de "{palabra}" en "{accion}".')
    else:
        if accion == 'juntar' and len(traducciones) < 2:
            raise ErrorFanning('Para juntar hacen falta al menos dos traducciones.')
        if not traducciones:
            raise ErrorFanning('Indica al menos una traducción.')
        grupos.append({'palabra': palabra, 'traducciones': traducciones})
        print(f'{accion.capitalize()}: {palabra} -> {", ".join(traducciones)}')
    escribir_agrupaciones(datos)


# ------------------------------------------------------------------ alias y PDFs

def cargar_alias():
    """{nombre normalizado del PDF de diálogos: título de la ficha} de contenido/alias.txt."""
    alias = {}
    if os.path.exists(ALIAS):
        for linea in open(ALIAS, encoding='utf-8'):
            linea = linea.strip()
            if linea and not linea.startswith('#') and '=' in linea:
                nombre, _, titulo = linea.partition('=')
                alias[normalizar(nombre)] = titulo.strip()
    return alias


def agregar_alias(nombre, titulo):
    if normalizar(nombre) in cargar_alias() or normalizar(nombre) == normalizar(titulo):
        return
    nuevo = not os.path.exists(ALIAS)
    with open(ALIAS, 'a', encoding='utf-8') as f:
        if nuevo:
            f.write('# Nombre en el PDF de diálogos = Título de la ficha\n'
                    '# "python fanning.py nuevo" (y "subir") usan esta lista para asignar los PDFs de diálogos\n'
                    '# cuyo nombre no coincide con la ficha. "asignar" agrega líneas solo.\n')
        f.write(f'{nombre} = {titulo}\n')
    print(f'Alias guardado en contenido/alias.txt: {nombre} = {titulo}')


def renombrar(viejo, nuevo):
    """Cambia el título de una ficha y todo lo que lo nombra: tandas, citas de la Realeza y alias."""
    nuevo = nuevo.strip()
    lista, _, _ = F.cargar(estricto=False)
    ficha = buscar_ficha(viejo, lista)
    viejo = ficha['titulo']
    if not nuevo or nuevo == viejo:
        raise ErrorFanning('El título nuevo es igual al actual.')
    if re.search(r'[<>:"/\\|?*]', nuevo):
        # el título es también el nombre de su archivo en data/pelis/, y Windows no acepta esos caracteres
        raise ErrorFanning('El título no puede llevar < > : " / \\ | ? *. En vez de ":" usa " - ".')
    if any(f['titulo'] == nuevo for f in lista if f is not ficha):
        raise ErrorFanning(f'Ya hay una ficha con el título "{nuevo}".')
    archivo_viejo, archivo_nuevo = F.ruta_ficha(viejo), F.ruta_ficha(nuevo)
    if archivo_nuevo != archivo_viejo and os.path.exists(archivo_nuevo):
        raise ErrorFanning(f'Ya existe {rel(archivo_nuevo)}.')
    ficha['titulo'] = nuevo
    F.guardar(ficha)
    if archivo_nuevo != archivo_viejo:
        os.remove(archivo_viejo)
    print(f'Ficha: {viejo} -> {nuevo} ({rel(archivo_nuevo)})')

    tandas, n = F.cargar_tandas(), 0
    for tanda in tandas:
        for i, item in enumerate(tanda.get('items', [])):
            if item == viejo:
                tanda['items'][i] = nuevo
                n += 1
            elif isinstance(item, dict) and item.get('titulo') == viejo:
                item['titulo'] = nuevo
                if item.get('texto', '').startswith(viejo):
                    item['texto'] = nuevo + item['texto'][len(viejo):]
                n += 1
    if n:
        escribir_json(F.TANDAS, tandas)
        print(f'   {n} ítems en contenido/tandas.json')

    realeza, n = F.cargar_realeza(), 0
    for a in realeza:
        for c in a.get('citas') or []:
            if c.get('titulo') == viejo:
                c['titulo'] = nuevo
                n += 1
    if n:
        guardar_realeza(realeza)
        print(f'   {n} citas en contenido/realeza.json')

    if os.path.exists(ALIAS):
        with open(ALIAS, encoding='utf-8') as f:
            lineas = f.read().splitlines()
        cambiadas = [re.sub(rf'=\s*{re.escape(viejo)}\s*$', f'= {nuevo}', l) if not l.startswith('#') else l
                     for l in lineas]
        if cambiadas != lineas:
            with open(ALIAS, 'w', encoding='utf-8') as f:
                f.write('\n'.join(cambiadas) + '\n')
            print('   alias en contenido/alias.txt')


def leer_tramo(texto):
    """'1-1241' -> [1, 1241] (subtítulos de un SRT, por su número)."""
    m = re.fullmatch(r'\s*(\d+)\s*-\s*(\d+)\s*', texto or '')
    if not m or not 1 <= int(m.group(1)) <= int(m.group(2)):
        raise ErrorFanning(f'"{texto}": escribe los subtítulos como desde-hasta, por ejemplo 1-1241.')
    return [int(m.group(1)), int(m.group(2))]


def asignar_pdf(ruta, titulo, episodio=None, subtitulos=None):
    from actualizar import base_dialogo
    from conteo import contar_dialogos
    ruta = rel(os.path.abspath(ruta)) if os.path.isabs(ruta) or os.path.exists(ruta) else ruta.replace('\\', '/')
    if not os.path.exists(absoluta(ruta)):
        raise ErrorFanning(f'No existe el archivo "{ruta}".')
    clase = 'vocabulario' if ruta.startswith('Vocabularios/') else 'dialogos' if ruta.startswith('Diálogos/') else None
    if not clase:
        raise ErrorFanning('El archivo debe estar dentro de Vocabularios/ o de Diálogos/.')
    tramo = leer_tramo(subtitulos) if subtitulos else None
    if tramo and clase != 'dialogos':
        raise ErrorFanning('--subtitulos es solo para archivos de diálogos (Diálogos/…srt).')
    lista, _, _ = F.cargar(estricto=False)
    ficha = buscar_ficha(titulo, lista)
    if tramo:
        # un SRT repartido entre varias fichas (un juego por partes): cada una con su tramo
        entrada = {'ruta': ruta, 'subtitulos': tramo}
        try:
            n = contar_dialogos(F.lineas_dialogo(entrada))['total']
        except ValueError as e:
            raise ErrorFanning(f'"{ruta}" {e}.')
        for otra in lista:
            for d in otra['pdfs'].get('dialogos', []):
                t = F.tramo(d)
                if F.ruta_dialogo(d) == ruta and otra is not ficha and (not t or (t[0] <= tramo[1] and tramo[0] <= t[1])):
                    raise ErrorFanning(f'Esos subtítulos se cruzan con los de {otra["titulo"]}'
                                       f' ({"el archivo entero" if not t else f"{t[0]}-{t[1]}"}).')
        actuales = [d for d in ficha['pdfs'].get('dialogos', []) if F.ruta_dialogo(d) != ruta]
        ficha['pdfs']['dialogos'] = sorted(actuales + [entrada], key=F.ruta_dialogo)
        F.guardar(ficha)
        print(f'{ficha["titulo"]}: subtítulos {tramo[0]}-{tramo[1]} de {os.path.basename(ruta)} '
              f'({n} líneas de diálogo que cuentan).')
        return
    for otra in lista:
        if otra is ficha:
            continue
        antes = otra['pdfs'].get(clase, [])
        quedan = [d for d in antes if F.ruta_dialogo(d) != ruta]
        if len(quedan) != len(antes):
            otra['pdfs'][clase] = quedan
            F.guardar(otra)
            print(f'Quitado de la ficha de {otra["titulo"]}.')
            if clase == 'vocabulario' and not quedan:
                print(f'   Ojo: {otra["titulo"]} quedó sin vocabulario. Si se creó por error, bórrala con:'
                      f' python fanning.py quitar "{otra["titulo"]}"')
    actuales = ficha['pdfs'].setdefault(clase, [])
    if any(F.ruta_dialogo(d) == ruta for d in actuales):
        print(f'{ficha["titulo"]} ya tenía ese PDF.')
        return
    actuales.append({'ruta': ruta, 'episodio': episodio} if episodio else ruta)
    actuales.sort(key=F.ruta_dialogo)
    F.guardar(ficha)
    print(f'PDF agregado a {ficha["titulo"]} ({clase}): {ruta}')
    if clase == 'dialogos':
        agregar_alias(base_dialogo(ruta), ficha['titulo'])


def sugerir_pdfs(ficha, rutas, n=3):
    """Para una ficha sin diálogos, los PDFs de diálogos sin dueño más probables: los de nombre
    más parecido y del mismo año primero."""
    from actualizar import base_dialogo
    nombres = [normalizar(ficha['titulo'])] + [normalizar(os.path.basename(v)) for v in ficha['pdfs']['vocabulario']]
    anios = {a for v in ficha['pdfs']['vocabulario'] for a in re.findall(r'/(\d{4})/', v)}

    def puntaje(ruta):
        base = normalizar(base_dialogo(ruta))
        parecido = max(difflib.SequenceMatcher(None, base, x).ratio() for x in nombres)
        return parecido + (0.3 if any(a in ruta for a in anios) else 0)
    return sorted(rutas, key=puntaje, reverse=True)[:n]
