"""Comando único del Proyecto Fanning para manejar el contenido de la página.

Recetas para el día a día: COMANDOS.md.

  python fanning.py subir                          TODO lo nuevo de una vez: fichas, TMDB y página
  python fanning.py tanda --fecha 16/01/2027 "Barbie" "The Big Bang Theory: T6 EP 1-3"
  python fanning.py realeza agregar "Nombre" --reina [--rango supremo|platonico]
  python fanning.py cita "Nombre" "texto exacto" --titulo "Título"
  python fanning.py asignar "Diálogos/…/archivo.pdf" "Título"   PDF a una ficha (y lo recuerda en alias.txt)
  python fanning.py asignar "Diálogos/…/juego.srt" "Título" --subtitulos 1-1241   parte de un SRT
  python fanning.py renombrar "Título" "Título nuevo"   cambia el título (también en tandas, citas y alias)
  python fanning.py buscar "Título"                candidatos de TMDB (id) para una ficha
  python fanning.py ciclo 2028 --nombre "Fase …" --descripcion "…"
  python fanning.py agrupar juntar|separar "Palabra" "traducción 1" "traducción 2"
  python fanning.py analisis "Título"              borrador del análisis, armado con las métricas
  python fanning.py lote por_subir.txt [--probar]  corre los comandos escritos en un .txt

  python fanning.py nuevo                          detecta PDFs nuevos y crea o completa fichas
  python fanning.py actualizar [--probar]          cuenta todo y actualiza la página
  python fanning.py tandas                         regenera la línea de tiempo y el diccionario (rápido)
  python fanning.py quitar "Título" [--retirar-pdfs]
  python fanning.py imagenes "Título" [--id N]     póster, fondo, fotos y duración desde TMDB (y episodios en series)
  python fanning.py pendientes                     qué datos faltan completar en las fichas
  python fanning.py ids [--guardar]                busca en TMDB el id de las fichas que no lo tienen
  python fanning.py realeza [--rehacer]            fotos de la Realeza y en qué títulos participa cada artista (TMDB)
  python fanning.py citas                          verifica las citas de la Realeza contra los subtítulos
  python fanning.py contextos                      la frase original de cada palabra del diccionario (relee los diálogos)
  python fanning.py fotos                          versiones livianas de las imágenes propias
  python fanning.py colores [--rehacer]            el color de cada título, sacado de su póster
  python fanning.py origen [--rehacer]             géneros y fecha de estreno de cada título (TMDB)
  python fanning.py revisar ortografia             faltas de ortografía y puntuación de los vocabularios
  python fanning.py revisar dialogos "ruta.pdf"    conteo de un PDF de diálogos, página por página
  python fanning.py probar                         corre las pruebas del conteo
  python fanning.py validar                        revisa las fichas (sin contar nada); falla si hay errores

Los detalles de cada paso están en README.md.
"""
import argparse
import os
import shutil
import sys
from collections import defaultdict

RAIZ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(RAIZ, 'scripts', 'metricas'))

import fichas as F  # noqa: E402
import editar as E  # noqa: E402
from conteo import normalizar  # noqa: E402
from rutas import absoluta  # noqa: E402


def correr(modulo, *argumentos):
    """Ejecuta el main() de un script de scripts/metricas con esos argumentos."""
    viejo = sys.argv
    sys.argv = [modulo.__name__ + '.py', *argumentos]
    try:
        modulo.main()
    finally:
        sys.argv = viejo


def buscar_ficha(titulo, lista):
    """Ficha por título exacto, sin importar mayúsculas ni tildes, o por nombre de archivo."""
    for f in lista:
        if titulo in (f['titulo'], F.slug(f['titulo'])) or normalizar(titulo) == normalizar(f['titulo']):
            return f
    parecidas = [f['titulo'] for f in lista if normalizar(titulo) in normalizar(f['titulo'])]
    mensaje = f'No hay ninguna ficha con el título "{titulo}".'
    if parecidas:
        mensaje += ' ¿Quisiste decir: ' + ', '.join(f'"{p}"' for p in parecidas[:5]) + '?'
    sys.exit(mensaje)


# ------------------------------------------------------------------ comandos

def cmd_nuevo(args):
    import nuevos_titulos
    correr(nuevos_titulos)
    cmd_pendientes(args, solo_nuevas=True)


def cmd_actualizar(args):
    import actualizar
    correr(actualizar, *([] if args.probar else ['--escribir']))


def cmd_tandas(args):
    import linea_tiempo
    import diccionario
    correr(linea_tiempo)
    correr(diccionario)  # la tanda en que se aprendió cada palabra sale de las tandas


def cmd_quitar(args):
    lista, _, _ = F.cargar(estricto=False)
    ficha = buscar_ficha(args.titulo, lista)
    pdfs = ficha['pdfs']['vocabulario'] + [F.ruta_dialogo(d) for d in ficha['pdfs'].get('dialogos', [])]
    print(f'Se va a quitar "{ficha["titulo"]}" ({ficha["tipo"]}) de la página.')
    if args.retirar_pdfs:
        print(f'Sus {len(pdfs)} PDFs se moverán a Retirados/ (no se borran).')
    else:
        print('Sus PDFs se quedan donde están. Si corres "nuevo", volverá a ofrecer una ficha para ellos;'
              ' usa --retirar-pdfs para que no pase.')
    if not args.si and input('¿Continuar? (s/n) ').strip().lower() not in ('s', 'si', 'sí'):
        print('No se quitó nada.')
        return
    if args.retirar_pdfs:
        for r in pdfs:
            origen = absoluta(r)
            if os.path.exists(origen):
                destino = os.path.join(RAIZ, 'Retirados', *r.split('/'))
                os.makedirs(os.path.dirname(destino), exist_ok=True)
                shutil.move(origen, destino)
    os.remove(F.ruta_ficha(ficha['titulo']))
    print(f'Ficha borrada: contenido/titulos/{F.slug(ficha["titulo"])}.json')
    import actualizar
    correr(actualizar, '--escribir')


def cmd_imagenes(args):
    import posters_tmdb
    lista, _, _ = F.cargar()
    ficha = buscar_ficha(args.titulo, lista)
    argumentos = [ficha['titulo']]
    if args.id:
        argumentos += ['--id', str(args.id)]
        if ficha['tipo'] == 'serie':
            argumentos.append('--serie')
    if args.rehacer:
        argumentos.append('--rehacer')
    correr(posters_tmdb, *argumentos)
    if ficha['tipo'] == 'serie':
        import episodios_tmdb
        correr(episodios_tmdb, '--serie', ficha['titulo'], *(['--rehacer'] if args.rehacer else []))
    import duracion_tmdb
    correr(duracion_tmdb, '--titulo', ficha['titulo'], *(['--rehacer'] if args.rehacer else []))
    print('\nPara verlo en la página: python fanning.py actualizar')


def cmd_ids(args):
    import buscar_ids_tmdb
    correr(buscar_ids_tmdb, *(['--guardar'] if args.guardar else []))


def cmd_realeza(args):
    accion = args.accion
    if accion not in ('actualizar', 'lista', 'origen') and not args.nombre:
        sys.exit(f'Indica el nombre: python fanning.py realeza {accion} "Nombre"')
    tipo = 'reina' if args.reina else 'rey' if args.rey else None
    if accion == 'lista':
        E.listar_realeza()
        return
    if accion == 'origen':
        import origen_realeza
        correr(origen_realeza)
        return
    if accion == 'agregar':
        if not tipo:
            sys.exit('Indica si es --reina o --rey.')
        E.agregar_artista(args.nombre, tipo, args.rango, args.tmdb, buscar=tienes_tmdb())
    elif accion == 'cambiar':
        E.cambiar_artista(args.nombre, tipo, args.rango, args.tmdb, args.nacimiento, args.foto, lugar=args.lugar,
                          pais=args.pais, nacionalidades=args.nacionalidades, nombre_completo=args.nombre_completo)
        import origen_realeza
        if any((args.lugar, args.pais, args.nacionalidades, args.nombre_completo)):
            correr(origen_realeza)
        if not args.tmdb:
            return
    elif accion == 'quitar':
        E.quitar_artista(args.nombre)
        print('\nPara verlo en la página: python fanning.py actualizar')
        return
    elif accion == 'papel':
        if not args.extra:
            sys.exit('Uso: python fanning.py realeza papel "Nombre" "Título" musica [actua …]  (o --quitar)')
        E.papel_manual(args.nombre, args.extra[0], args.extra[1:], args.quitar, args.personaje)
        if (args.personaje or args.quitar) and tienes_tmdb():
            import personajes
            correr(personajes)
        print('\nPara verlo en la página: python fanning.py actualizar')
        return
    # 'actualizar', o después de agregar o de cambiar el id: foto, nacimiento, títulos y personajes desde TMDB
    if not tienes_tmdb():
        print('\nSin clave de TMDB: la foto, el cumpleaños y sus títulos se completarán cuando corras'
              ' "python fanning.py realeza" con la clave puesta.')
        return
    import realeza_tmdb
    correr(realeza_tmdb, *(['--rehacer'] if args.rehacer else []))
    import personajes
    import origen_realeza
    correr(origen_realeza)
    correr(personajes)  # la Galería de Personajes usa los mismos créditos


def tienes_tmdb():
    from subir import hay_clave_tmdb
    return hay_clave_tmdb()


def cmd_subir(args):
    import subir
    correr(subir, *[f for f, v in (('--probar', args.probar), ('--sin-tmdb', args.sin_tmdb),
                                   ('--sin-actualizar', args.sin_actualizar)) if v])


def cmd_tanda(args):
    if args.deshacer:
        E.deshacer_tanda()
    else:
        if not args.fecha or not args.items:
            sys.exit('Uso: python fanning.py tanda --fecha 16/01/2027 "Título" "Serie: T1 EP 1-3" …')
        gala = 'gala' if args.gala else 'navidad' if args.navidad else 'fin_de_anio' if args.fin_de_anio else None
        if not E.agregar_tanda(args.fecha, args.items, gala, args.parte, args.ciclo, args.probar):
            return
    cmd_tandas(args)


def cmd_cita(args):
    if args.lista:
        E.listar_citas(args.nombre)
    elif args.quitar:
        E.quitar_cita(args.nombre, args.quitar)
    else:
        if not args.texto or not args.titulo:
            sys.exit('Uso: python fanning.py cita "Nombre" "texto exacto de la línea" --titulo "Título"')
        E.agregar_cita(args.nombre, args.texto, args.titulo, args.personaje, args.principal)


def cmd_asignar(args):
    E.asignar_pdf(args.pdf, args.titulo, args.episodio, args.subtitulos)
    print('\nPara verlo en la página: python fanning.py subir')


def cmd_renombrar(args):
    E.renombrar(args.titulo, args.nuevo)
    print('\nPara verlo en la página: python fanning.py subir')


def cmd_clave(args):
    from episodios_tmdb import _clave_tmdb
    if args.clave:
        clave = E.guardar_clave(args.clave)
        print(f'Guardada en {os.path.relpath(E.ENV_LOCAL, RAIZ)} (Git no la sube).')
    elif tienes_tmdb():
        clave = _clave_tmdb()
    else:
        sys.exit('No hay clave de TMDB. Pégala así:  python fanning.py clave TU_CLAVE\n'
                 '(se saca gratis en themoviedb.org: Ajustes → API → "Clave de la API").')
    ok = E.probar_clave(clave)
    if ok:
        print(f'TMDB acepta la clave (…{clave[-4:]}). Ya puedes usar subir, realeza, imagenes y buscar.')
    elif ok is None:
        print('No se pudo conectar con TMDB (¿hay internet?). La clave quedó guardada; prueba de nuevo con: '
              'python fanning.py clave')
    else:
        sys.exit(f'TMDB rechazó la clave (…{clave[-4:]}). Cópiala de nuevo desde themoviedb.org → Ajustes → API '
                 'y vuelve a correr: python fanning.py clave TU_CLAVE')


def cmd_buscar(args):
    from subir import candidatos_tmdb
    lista, _, _ = F.cargar(estricto=False)
    try:
        ficha = E.buscar_ficha(args.titulo, lista)
    except E.ErrorFanning:
        ficha = {'titulo': args.titulo, 'tipo': 'serie' if args.serie else 'pelicula', 'pdfs': {}}
    if not tienes_tmdb():
        sys.exit('Falta la clave de TMDB en fanning-dashboard/.env.local (TMDB_API_KEY=...).')
    cands = candidatos_tmdb(ficha, n=8)
    if not cands:
        sys.exit('TMDB no encontró nada con ese nombre. Prueba con el título en inglés.')
    for tipo, i, nombre, anio in cands:
        print(f'{nombre} ({anio or "¿?"}) [{"serie" if tipo == "tv" else "película"}]  https://www.themoviedb.org/{tipo}/{i}')
        print(f'    python fanning.py imagenes "{ficha["titulo"]}" --id {i}')


def cmd_ciclo(args):
    E.agregar_ciclo(args.anio, args.nombre, args.descripcion)


def cmd_agrupar(args):
    E.agrupar(args.accion, args.palabra, args.traducciones, args.quitar)
    print('\nPara verlo en la página: python fanning.py actualizar')


def cmd_analisis(args):
    import borrador_analisis
    correr(borrador_analisis, args.titulo, *(['--guardar'] if args.guardar else []))


def cmd_lote(args):
    """Corre, una por una, las líneas de un .txt con comandos de fanning.py."""
    import datetime
    import shlex
    import subprocess
    ruta = args.archivo
    if not os.path.exists(ruta):
        sys.exit(f'No existe "{ruta}".')
    comandos = []
    for n, linea in enumerate(open(ruta, encoding='utf-8-sig'), 1):
        linea = linea.strip()
        if not linea or linea.startswith('#'):
            continue
        for prefijo in ('python fanning.py ', 'python3 fanning.py ', 'py fanning.py ', 'fanning '):
            if linea.startswith(prefijo):
                linea = linea[len(prefijo):]
        try:
            # las rutas de Windows (con \) se pasan a / para que shlex no las tome como escapes
            partes = shlex.split(linea.replace('\\', '/'), posix=True)
        except ValueError as e:
            sys.exit(f'Línea {n}: {e} (¿falta cerrar unas comillas?)')
        if partes and partes[0] == 'lote':
            sys.exit(f'Línea {n}: un lote no puede llamar a otro lote.')
        comandos.append((n, linea, partes))
    if not comandos:
        print(f'"{ruta}" no tiene comandos (las líneas con # son comentarios).')
        return
    for n, linea, _ in comandos:
        print(f'  línea {n}: python fanning.py {linea}')
    if args.probar:
        print(f'\n{len(comandos)} comandos (--probar: no se corrió nada).')
        return
    for n, linea, partes in comandos:
        print(f'\n>>> línea {n}: python fanning.py {linea}', flush=True)
        r = subprocess.run([sys.executable, os.path.join(RAIZ, 'fanning.py'), *partes], cwd=RAIZ)
        if r.returncode != 0:
            sys.exit(f'\nSe detuvo en la línea {n} (las anteriores sí se hicieron). Corrígela, borra del archivo las'
                     ' líneas que ya se hicieron y vuelve a correr el lote.')
    hechos = os.path.join(RAIZ, 'lotes', 'hechos')
    os.makedirs(hechos, exist_ok=True)
    destino = os.path.join(hechos, datetime.datetime.now().strftime('%Y-%m-%d_%H%M') + '.txt')
    shutil.copyfile(ruta, destino)
    if not args.conservar:
        with open(ruta, 'w', encoding='utf-8') as f:
            f.write(PLANTILLA_LOTE)
    print(f'\nLote terminado. Copia guardada en {os.path.relpath(destino, RAIZ)}'
          + ('' if args.conservar else f'; "{ruta}" quedó vacío para la próxima vez.'))


PLANTILLA_LOTE = """\
# Comandos para subir de una vez:  python fanning.py lote por_subir.txt
# Un comando por línea, igual que en COMANDOS.md (con o sin "python fanning.py" adelante).
# Las líneas que empiezan con # no se ejecutan. Al terminar bien, este archivo se
# guarda en lotes/hechos/ y queda vacío otra vez.
#
# Ejemplos:
# subir
# tanda --fecha 16/01/2027 "Cold Pursuit" "Euphoria: T3 EP 5-6"
# realeza agregar "Florence Pugh" --reina
# cita "Liam Neeson" "There's always a bigger fish." --titulo "Star Wars Episodio I The Phantom Menace"
"""


def cmd_personajes(args):
    import personajes
    correr(personajes)


def cmd_citas(args):
    import citas
    correr(citas)


def cmd_contextos(args):
    import contexto
    import diccionario
    correr(contexto)
    correr(diccionario)  # el diccionario toma de ahí la frase de cada palabra


def cmd_origen(args):
    import origen_tmdb
    correr(origen_tmdb, *(['--rehacer'] if args.rehacer else []))


def cmd_fotos(args):
    import fotos
    correr(fotos)


def cmd_colores(args):
    import colores
    correr(colores, *(['--rehacer'] if args.rehacer else []))


def cmd_pendientes(args, solo_nuevas=False):
    lista, errores, avisos = F.cargar(estricto=False)
    if errores:
        print('\nErrores (impiden actualizar la página):')
        for e in errores:
            print('  -', e)
    por_titulo = defaultdict(list)
    for a in avisos:
        titulo, _, detalle = a.partition(': ')
        por_titulo[titulo].append(detalle)
    if solo_nuevas:
        # tras "nuevo", mostrar solo las fichas a las que les falta lo básico
        por_titulo = {t: d for t, d in por_titulo.items() if any('nivel' in x or 'clasificacion' in x for x in d)}
    if not por_titulo:
        if not errores:
            print('\nNo hay datos pendientes.' if not solo_nuevas else '')
        return
    print(f'\nDatos pendientes en {len(por_titulo)} fichas (contenido/titulos/):')
    for t in sorted(por_titulo, key=normalizar):
        print(f'  {t} ({F.slug(t)}.json)')
        for d in por_titulo[t]:
            print(f'     - {d}')


def cmd_revisar(args):
    if args.que == 'ortografia':
        import revisar_ortografia
        correr(revisar_ortografia)
    else:
        if not args.pdf:
            sys.exit('Indica el PDF: python fanning.py revisar dialogos "Diálogos/…/archivo.pdf" [--serie]')
        import verificar_dialogos
        correr(verificar_dialogos, args.pdf, *(['--serie'] if args.serie else []))


def cmd_validar(args):
    lista, _, avisos = F.cargar()  # se detiene con exit 1 y explica qué corregir si hay errores
    print(f'{len(lista)} fichas sin errores ({len(avisos)} datos pendientes: python fanning.py pendientes).')


def cmd_probar(args):
    import test_conteo
    import test_nivel
    import test_editar
    pruebas = [f for modulo in (test_conteo, test_nivel, test_editar)
               for n, f in vars(modulo).items() if n.startswith('test_')]
    fallidas = 0
    for prueba in pruebas:
        try:
            prueba()
        except AssertionError:
            fallidas += 1
            print('FALLA', prueba.__name__)
    print(f'{len(pruebas) - fallidas} de {len(pruebas)} pruebas pasan.')
    sys.exit(1 if fallidas else 0)


def main():
    ap = argparse.ArgumentParser(prog='python fanning.py', description='Manejo del contenido del Proyecto Fanning.')
    sub = ap.add_subparsers(dest='comando', required=True, metavar='comando')

    p = sub.add_parser('nuevo', help='detecta PDFs nuevos y crea o completa fichas')
    p.set_defaults(fn=cmd_nuevo)

    p = sub.add_parser('actualizar', help='cuenta todo y actualiza la página')
    p.add_argument('--probar', action='store_true', help='solo muestra qué cambiaría, sin escribir')
    p.set_defaults(fn=cmd_actualizar)

    p = sub.add_parser('tandas', help='regenera solo la línea de tiempo (después de editar contenido/tandas.json)')
    p.set_defaults(fn=cmd_tandas)

    p = sub.add_parser('quitar', help='quita una película o serie de la página')
    p.add_argument('titulo')
    p.add_argument('--retirar-pdfs', action='store_true', help='mueve sus PDFs a Retirados/')
    p.add_argument('--si', action='store_true', help='no pide confirmación')
    p.set_defaults(fn=cmd_quitar)

    p = sub.add_parser('imagenes', help='póster, fondo y fotos desde TMDB')
    p.add_argument('titulo')
    p.add_argument('--id', type=int, help='id en TMDB (se guarda en la ficha)')
    p.add_argument('--rehacer', action='store_true', help='reemplaza también sinopsis y fotos')
    p.set_defaults(fn=cmd_imagenes)

    p = sub.add_parser('pendientes', help='qué datos faltan completar en las fichas')
    p.set_defaults(fn=cmd_pendientes)

    p = sub.add_parser('ids', help='busca en TMDB el id de las fichas que no lo tienen')
    p.add_argument('--guardar', action='store_true', help='guarda los ids confirmados por el póster')
    p.set_defaults(fn=cmd_ids)

    p = sub.add_parser('realeza', help='la Realeza: agregar, cambiar, quitar, papel, lista; sin acción: datos de TMDB')
    p.add_argument('accion', nargs='?', default='actualizar',
                   choices=['actualizar', 'agregar', 'cambiar', 'quitar', 'papel', 'lista', 'origen'])
    p.add_argument('nombre', nargs='?')
    p.add_argument('extra', nargs='*', help='para "papel": el título y los papeles')
    p.add_argument('--reina', action='store_true')
    p.add_argument('--rey', action='store_true')
    p.add_argument('--rango', choices=['supremo', 'platonico', 'ninguno'])
    p.add_argument('--tmdb', type=int, help='id de la persona en TMDB')
    p.add_argument('--nacimiento', help='para "cambiar": su cumpleaños, DD/MM/AAAA (si TMDB no lo tiene)')
    p.add_argument('--foto', help='para "cambiar": enlace https://… o imagen en fanning-dashboard/public (/realeza/…)')
    p.add_argument('--lugar', help='para "cambiar": dónde nació, "Londres, Inglaterra | London, England"')
    p.add_argument('--pais', help='para "cambiar": país donde nació, en dos letras (CL, US, GB)')
    p.add_argument('--nacionalidades', help='para "cambiar": "US, GB"')
    p.add_argument('--nombre-completo', help='para "cambiar": su nombre completo')
    p.add_argument('--personaje', help='para "papel": a quién interpreta, si TMDB no lo tiene')
    p.add_argument('--quitar', action='store_true', help='para "papel": lo quita de "realeza_manual"')
    p.add_argument('--rehacer', action='store_true', help='vuelve a pedir las fotos y las fechas de nacimiento')
    p.set_defaults(fn=cmd_realeza)

    p = sub.add_parser('subir', help='TODO lo nuevo de una vez: PDFs, fichas, TMDB y página')
    p.add_argument('--probar', action='store_true', help='solo lista los PDFs nuevos')
    p.add_argument('--sin-tmdb', action='store_true', help='no consulta TMDB')
    p.add_argument('--sin-actualizar', action='store_true', help='no regenera la página al final')
    p.set_defaults(fn=cmd_subir)

    p = sub.add_parser('tanda', help='agrega una tanda a la línea de tiempo')
    p.add_argument('items', nargs='*', help='"Título", "Serie: T1 EP 1-3" o "Título | cómo se muestra"')
    p.add_argument('--fecha', help='16/01/2027 (o "hoy")')
    p.add_argument('--gala', action='store_true')
    p.add_argument('--navidad', action='store_true')
    p.add_argument('--fin-de-anio', action='store_true')
    p.add_argument('--parte', action='store_true', help='es la parte siguiente (b, c…) de la última tanda')
    p.add_argument('--ciclo', help='año del ciclo que cierra (tandas de comienzos de enero)')
    p.add_argument('--probar', action='store_true', help='muestra la tanda sin guardarla')
    p.add_argument('--deshacer', action='store_true', help='quita la última tanda')
    p.set_defaults(fn=cmd_tanda)

    p = sub.add_parser('cita', help='agrega (verificada) o quita una cita de la Realeza')
    p.add_argument('nombre')
    p.add_argument('texto', nargs='?')
    p.add_argument('--titulo')
    p.add_argument('--personaje', help='si no se indica, se toma de los créditos de TMDB')
    p.add_argument('--principal', action='store_true', help='la pone primera (la de su página)')
    p.add_argument('--lista', action='store_true', help='muestra sus citas numeradas')
    p.add_argument('--quitar', type=int, metavar='N', help='quita la cita número N')
    p.set_defaults(fn=cmd_cita)

    p = sub.add_parser('asignar', help='agrega un PDF a una ficha (y recuerda el nombre en contenido/alias.txt)')
    p.add_argument('pdf')
    p.add_argument('titulo')
    p.add_argument('--episodio', help='código del episodio si el PDF es uno solo (por ejemplo SP01)')
    p.add_argument('--subtitulos', metavar='DESDE-HASTA',
                   help='solo esos subtítulos de un .srt (por ejemplo 1-1241): un juego repartido en partes')
    p.set_defaults(fn=cmd_asignar)

    p = sub.add_parser('buscar', help='candidatos de TMDB (id) para un título')
    p.add_argument('titulo')
    p.add_argument('--serie', action='store_true', help='si no hay ficha: buscar series primero')
    p.set_defaults(fn=cmd_buscar)

    p = sub.add_parser('renombrar', help='cambia el título de una ficha (y en tandas, citas y alias)')
    p.add_argument('titulo')
    p.add_argument('nuevo')
    p.set_defaults(fn=cmd_renombrar)

    p = sub.add_parser('clave', help='guarda la clave de TMDB en .env.local y revisa que funcione')
    p.add_argument('clave', nargs='?', help='la "Clave de la API" de themoviedb.org (sin ella: revisa la actual)')
    p.set_defaults(fn=cmd_clave)

    p = sub.add_parser('ciclo', help='empieza un año nuevo (carpetas + contenido/ciclos.json)')
    p.add_argument('anio')
    p.add_argument('--nombre')
    p.add_argument('--descripcion')
    p.set_defaults(fn=cmd_ciclo)

    p = sub.add_parser('agrupar', help='corrige cómo se agrupan las traducciones del diccionario')
    p.add_argument('accion', choices=['juntar', 'separar'])
    p.add_argument('palabra')
    p.add_argument('traducciones', nargs='*')
    p.add_argument('--quitar', action='store_true', help='quita las agrupaciones de esa palabra')
    p.set_defaults(fn=cmd_agrupar)

    p = sub.add_parser('analisis', help='borrador del análisis de un título, armado con sus métricas')
    p.add_argument('titulo')
    p.add_argument('--guardar', action='store_true', help='lo escribe en la ficha si no tiene análisis')
    p.set_defaults(fn=cmd_analisis)

    p = sub.add_parser('lote', help='corre los comandos escritos en un .txt (uno por línea)')
    p.add_argument('archivo', nargs='?', default='por_subir.txt')
    p.add_argument('--probar', action='store_true', help='solo muestra qué correría')
    p.add_argument('--conservar', action='store_true', help='no vacía el archivo al terminar')
    p.set_defaults(fn=cmd_lote)

    p = sub.add_parser('personajes', help='a quién interpreta cada artista de la Realeza en cada título (TMDB)')
    p.set_defaults(fn=cmd_personajes)

    p = sub.add_parser('citas', help='verifica las citas de la Realeza contra los subtítulos y anota dónde están')
    p.set_defaults(fn=cmd_citas)

    p = sub.add_parser('contextos', help='busca en los subtítulos la línea donde apareció cada palabra del diccionario')
    p.set_defaults(fn=cmd_contextos)

    p = sub.add_parser('origen', help='géneros y fecha de estreno de cada título (TMDB)')
    p.add_argument('--rehacer', action='store_true', help='vuelve a pedirlos aunque ya estén en la ficha')
    p.set_defaults(fn=cmd_origen)

    p = sub.add_parser('fotos', help='versiones livianas de las imágenes propias (posters y realeza)')
    p.set_defaults(fn=cmd_fotos)

    p = sub.add_parser('colores', help='el color de cada título, sacado de su póster (para teñir su ficha)')
    p.add_argument('--rehacer', action='store_true', help='vuelve a calcular todos los colores')
    p.set_defaults(fn=cmd_colores)

    p = sub.add_parser('revisar', help='revisiones de ortografía o de un PDF de diálogos')
    p.add_argument('que', choices=['ortografia', 'dialogos'])
    p.add_argument('pdf', nargs='?')
    p.add_argument('--serie', action='store_true')
    p.set_defaults(fn=cmd_revisar)

    p = sub.add_parser('probar', help='corre las pruebas del conteo')
    p.set_defaults(fn=cmd_probar)

    p = sub.add_parser('validar', help='revisa las fichas sin contar nada (lo usa la revisión automática)')
    p.set_defaults(fn=cmd_validar)

    args = ap.parse_args()
    try:
        args.fn(args)
    except E.ErrorFanning as e:
        sys.exit(f'No se hizo nada: {e}')


if __name__ == '__main__':
    main()
