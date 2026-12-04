"""Sube todo lo nuevo de una vez: el comando del día a día.

Hace en orden lo que antes eran varios comandos:
  1. nuevo: detecta los PDFs nuevos y crea o completa las fichas (usa contenido/alias.txt).
  2. Agrega a las fichas de series los episodios nuevos (para poder pedir sus fotos).
  3. TMDB, solo si hay clave en fanning-dashboard/.env.local y solo lo que falta:
     póster, fondo, fotos y sinopsis; títulos y fotos de los episodios; duración;
     géneros y estreno; clasificación por edad (la de EE.UU. convertida a la chilena);
     la Realeza de cada título y sus personajes; el color de cada ficha.
  4. actualizar: cuenta todo y genera la página.
  5. Resumen: qué falta completar a mano en las fichas nuevas o cambiadas, con el
     comando exacto para cada cosa (por ejemplo, el id de TMDB con sus candidatos).

Si un paso falla (sin internet, sin clave de TMDB), avisa y sigue con los demás.

Uso:  python fanning.py subir [--probar] [--sin-tmdb] [--sin-actualizar]
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fichas as F  # noqa: E402

FALLAS = []


def correr(modulo, *argumentos):
    viejo = sys.argv
    sys.argv = [modulo.__name__ + '.py', *argumentos]
    try:
        modulo.main()
    finally:
        sys.argv = viejo


def paso(nombre, funcion, *argumentos):
    """Corre un paso; si falla lo anota y sigue."""
    print(f'\n=== {nombre} ===', flush=True)
    try:
        funcion(*argumentos)
        return True
    except SystemExit as e:
        if e.code in (None, 0):
            return True
        print(f'!! {nombre}: {e.code}' if isinstance(e.code, str) else f'!! {nombre}: terminó con error.')
    except Exception as e:  # noqa: BLE001 — un paso roto no debe impedir los demás
        print(f'!! {nombre} falló: {type(e).__name__}: {e}')
    FALLAS.append(nombre)
    return False


def hay_clave_tmdb():
    from episodios_tmdb import _clave_tmdb
    try:
        _clave_tmdb()
        return True
    except SystemExit:
        return False


def fotografia():
    """{título: contenido} de todas las fichas, para saber cuáles cambió 'nuevo'."""
    return {f['titulo']: json.dumps(f, sort_keys=True) for f in F.cargar(estricto=False)[0]}


def pdfs_sin_ficha():
    from nuevos_titulos import misma_lista, pdfs
    lista, _, _ = F.cargar(estricto=False)
    usados = set()
    for f in lista:
        usados |= set(f['pdfs']['vocabulario']) | {F.ruta_dialogo(d) for d in f['pdfs'].get('dialogos', [])}
    listas = {misma_lista(r) for r in usados if r.startswith('Vocabularios/')}
    return [r for carpeta in ('Vocabularios', 'Diálogos') for r in pdfs(carpeta)
            if r not in usados and not (carpeta == 'Vocabularios' and misma_lista(r) in listas)]


def episodios_nuevos(titulos):
    """Agrega a las fichas de series los episodios de sus PDFs nuevos (lo mismo que hace 'actualizar')."""
    from actualizar import completar_episodios, procesar_titulo
    for f in F.cargar(estricto=False)[0]:
        if f['titulo'] in titulos and f['tipo'] == 'serie':
            if completar_episodios(f, procesar_titulo(f, [])):
                F.guardar(f)
                print(f'{f["titulo"]}: episodios agregados a la ficha.')


def incompleta(f):
    """Tiene id de TMDB pero le falta algo que TMDB puede dar."""
    if not f.get('tmdb'):
        return False
    if not f.get('poster') or not f.get('duracion') and f['tipo'] == 'pelicula':
        return True
    return any(not e.get('foto') and not e.get('titulo') for e in (f.get('episodios') or {}).values())


def imagenes(titulos):
    import posters_tmdb
    import episodios_tmdb
    import duracion_tmdb
    for f in F.cargar(estricto=False)[0]:
        if not f.get('tmdb') or (f['titulo'] not in titulos and not incompleta(f)):
            continue
        if not f.get('poster') or not f.get('sinopsis'):
            posters_tmdb.aplicar(f)  # guarda la ficha
        if f['tipo'] == 'serie':
            correr(episodios_tmdb, '--serie', f['titulo'])
        correr(duracion_tmdb, '--titulo', f['titulo'])


def clasificaciones():
    from clasificacion_tmdb import a_chile, clasificaciones as por_pais
    for f in F.cargar(estricto=False)[0]:
        if f.get('clasificacion') or not f.get('tmdb'):
            continue
        propuesta = a_chile(por_pais(f).get('US', []))
        if propuesta:
            f['clasificacion'] = propuesta
            F.guardar(f)
            print(f'{f["titulo"]}: clasificación {propuesta} (según EE.UU.)')
        else:
            print(f'{f["titulo"]}: TMDB no tiene clasificación de EE.UU.; complétala a mano (TE, TE+7, +14 o +18).')


def realeza():
    import realeza_tmdb
    import personajes
    correr(realeza_tmdb)
    correr(personajes)


def candidatos_tmdb(ficha, n=4):
    """[(tipo, id, nombre, año)] posibles para una ficha sin id."""
    from buscar_ids_tmdb import consultas
    from episodios_tmdb import tmdb
    tipos = ['tv', 'movie'] if ficha['tipo'] == 'serie' else ['movie', 'tv']
    vistos, salida = set(), []
    for q in consultas(ficha)[:4]:
        for tipo in tipos:
            for r in ((tmdb(f'search/{tipo}', query=q) or {}).get('results') or [])[:3]:
                if (tipo, r['id']) in vistos:
                    continue
                vistos.add((tipo, r['id']))
                salida.append((tipo, r['id'], r.get('title') or r.get('name'),
                               (r.get('release_date') or r.get('first_air_date') or '')[:4]))
        if len(salida) >= n:
            break
    return salida[:n]


def resumen(titulos, con_tmdb):
    lista, errores, avisos = F.cargar(estricto=False)
    print('\n' + '=' * 60)
    if errores:
        print('Errores que impiden publicar (corrígelos y vuelve a correr "subir"):')
        for e in errores:
            print('  -', e)
    por_ficha = {f['titulo']: f for f in lista}
    tocadas = sorted(t for t in titulos if t in por_ficha)
    if tocadas:
        print(f'Fichas nuevas o con PDFs nuevos: {", ".join(tocadas)}')
    falta = False
    for t in tocadas:
        f = por_ficha[t]
        cosas = [a.partition(': ')[2] for a in avisos if a.startswith(t + ': ')]
        if not f.get('tmdb'):
            falta = True
            print(f'\n{t}: falta el id de TMDB.')
            if con_tmdb:
                cands = candidatos_tmdb(f)
                for tipo, i, nombre, anio in cands:
                    print(f'   {nombre} ({anio or "¿?"})  https://www.themoviedb.org/{tipo}/{i}')
                    print(f'      python fanning.py imagenes "{t}" --id {i}')
                if not cands:
                    print('   TMDB no encontró nada: búscalo en themoviedb.org o usa una imagen propia (ver COMANDOS.md).')
            else:
                print(f'   Búscalo en themoviedb.org y luego: python fanning.py imagenes "{t}" --id <número>')
            print('   Después vuelve a correr: python fanning.py subir')
            cosas = [c for c in cosas if 'TMDB' not in c and 'póster' not in c]
        for c in cosas:
            falta = True
            print(f'{t}: {c}')
        if not f.get('analisis'):
            print(f'{t}: sin análisis (opcional). Borrador: python fanning.py analisis "{t}"')
    if FALLAS:
        print(f'\nPasos que fallaron: {", ".join(FALLAS)}. Revisa los mensajes de arriba (¿internet? ¿clave de TMDB?).')
    if not falta and not errores and not FALLAS:
        print('Todo listo. Para publicar: git add -A, git commit -m "…" y git push (ver COMANDOS.md).')


def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--probar', action='store_true', help='solo muestra los PDFs nuevos, sin cambiar nada')
    ap.add_argument('--sin-tmdb', action='store_true', help='no consulta TMDB')
    ap.add_argument('--sin-actualizar', action='store_true', help='no regenera la página al final')
    args = ap.parse_args()

    if args.probar:
        nuevos = pdfs_sin_ficha()
        print(f'{len(nuevos)} PDFs sin ficha:' if nuevos else 'No hay PDFs nuevos.')
        for r in nuevos:
            print('  ', r)
        return

    antes = fotografia()
    import nuevos_titulos
    paso('PDFs nuevos', correr, nuevos_titulos)
    despues = fotografia()
    titulos = {t for t, v in despues.items() if antes.get(t) != v}
    if titulos:
        paso('Episodios nuevos de las series', episodios_nuevos, titulos)

    con_tmdb = not args.sin_tmdb and hay_clave_tmdb()
    if con_tmdb:
        import origen_tmdb
        import colores
        paso('Imágenes, episodios y duración (TMDB)', imagenes, titulos)
        paso('Géneros y estreno (TMDB)', correr, origen_tmdb)
        paso('Clasificación por edad (TMDB)', clasificaciones)
        if titulos:
            paso('Realeza y personajes (TMDB)', realeza)
        paso('Colores de las fichas', correr, colores)
    elif not args.sin_tmdb:
        print('\nSin clave de TMDB (fanning-dashboard/.env.local con TMDB_API_KEY=...): se saltan imágenes, '
              'géneros, clasificación y Realeza. El conteo y la página se actualizan igual.')

    if not args.sin_actualizar:
        import actualizar
        paso('Actualizar la página (cuenta todo; puede tardar varios minutos)', correr, actualizar, '--escribir')
    resumen(titulos, con_tmdb)
    sys.exit(1 if FALLAS else 0)


if __name__ == '__main__':
    main()
