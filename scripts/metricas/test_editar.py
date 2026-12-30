"""Pruebas de editar.py (lo que arman los comandos tanda, asignar, etc.). Se corren con: python fanning.py probar"""
import datetime
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import editar as E  # noqa: E402


def serie(temporadas, especiales=0):
    eps = {f'S{t:02d}E{e:02d}': {} for t, n in temporadas.items() for e in range(1, n + 1)}
    eps.update({f'SP{i:02d}': {} for i in range(1, especiales + 1)})
    return {'titulo': 'Serie', 'tipo': 'serie', 'episodios': eps, 'pdfs': {'vocabulario': ['x']}}


BBT = dict(serie({1: 17, 2: 23, 6: 24}), titulo='The Big Bang Theory')
PAN_AM = dict(serie({1: 14}), titulo='Pan Am')
EUPHORIA = dict(serie({1: 8, 2: 8}, especiales=2), titulo='Euphoria')
BARBIE = {'titulo': 'Barbie', 'tipo': 'pelicula', 'pdfs': {'vocabulario': ['x']}}
LISTA = [BBT, PAN_AM, EUPHORIA, BARBIE]


def falla(funcion, *args):
    try:
        funcion(*args)
    except E.ErrorFanning:
        return True
    return False


def test_leer_episodios_formatos():
    assert E.leer_episodios('S06E01-03', BBT) == ['S06E01', 'S06E02', 'S06E03']
    assert E.leer_episodios('T6 EP 1-3', BBT) == ['S06E01', 'S06E02', 'S06E03']
    assert E.leer_episodios('S06E01-S06E03', BBT) == ['S06E01', 'S06E02', 'S06E03']
    assert E.leer_episodios('T1 EP 17 + T2 EP 1-3', BBT) == ['S01E17', 'S02E01', 'S02E02', 'S02E03']
    assert E.leer_episodios('EP 12-14', PAN_AM) == ['S01E12', 'S01E13', 'S01E14']
    assert E.leer_episodios('ep 5', PAN_AM) == ['S01E05']
    assert E.leer_episodios('T1 EP 7-8 + Especial', EUPHORIA) == ['S01E07', 'S01E08', 'SP01', 'SP02']
    assert E.leer_episodios('SP02', EUPHORIA) == ['SP02']


def test_leer_episodios_errores():
    assert falla(E.leer_episodios, 'EP 1-3', BBT)          # varias temporadas: hay que decir cuál
    assert falla(E.leer_episodios, 'T6 EP 25', BBT)        # no está en la ficha
    assert falla(E.leer_episodios, 'capítulo uno', BBT)    # no se entiende
    assert falla(E.leer_episodios, 'EP 5-3', PAN_AM)       # al revés


def test_texto_episodios_como_en_tandas():
    assert E.texto_episodios('Pan Am', ['S01E12', 'S01E13', 'S01E14'], PAN_AM) == 'Pan Am (EP 12-14)'
    assert E.texto_episodios('The Big Bang Theory', ['S06E01', 'S06E02', 'S06E03'], BBT) == \
        'The Big Bang Theory (T6 EP 1-3)'
    assert E.texto_episodios('The Big Bang Theory', ['S01E17', 'S02E01', 'S02E02', 'S02E03'], BBT) == \
        'The Big Bang Theory (T1 EP 17 + T2 EP 1-3)'
    assert E.texto_episodios('Euphoria', ['S01E05', 'S01E06', 'S01E07', 'S01E08', 'SP01'], EUPHORIA) == \
        'Euphoria (T1 EP 5-8 + Especial)'
    assert E.texto_episodios('Pan Am', ['S01E01', 'S01E03'], PAN_AM) == 'Pan Am (EP 1, 3)'


def test_leer_item():
    assert E.leer_item('barbie', LISTA) == 'Barbie'
    assert E.leer_item('Pan Am: EP 10-11', LISTA) == \
        {'texto': 'Pan Am (EP 10-11)', 'titulo': 'Pan Am', 'episodios': ['S01E10', 'S01E11']}
    assert E.leer_item('Barbie | Barbie (2023)', LISTA) == {'texto': 'Barbie (2023)', 'titulo': 'Barbie'}
    assert E.leer_item('Pan Am: EP 1 | Pan Am (Piloto)', LISTA)['texto'] == 'Pan Am (Piloto)'
    assert falla(E.leer_item, 'Barbi Movie', LISTA)
    assert falla(E.leer_item, 'Barbie: EP 1', LISTA)       # una película no lleva episodios


def test_nueva_tanda_numeracion():
    previas = [{'id': 78, 'title': '73b° Tanda (Navidad)', 'date': 'Viernes, 25/12/2026', 'items': ['x']},
               {'id': 79, 'title': '73c° Tanda (Fin de Año)', 'date': 'Jueves, 31/12/2026', 'items': ['x']}]
    fecha = datetime.date(2027, 1, 16)
    t, renombrada = E.nueva_tanda(previas, fecha, ['Barbie'])
    assert t == {'id': 80, 'title': '74° Tanda', 'date': 'Sábado, 16/01/2027', 'items': ['Barbie']}
    assert renombrada is None
    t, _ = E.nueva_tanda(previas, fecha, ['Barbie'], parte=True, gala='gala')
    assert t['title'] == '73d° Tanda (Gala)'
    simple = [{'id': 5, 'title': '5° Tanda', 'date': 'Sábado, 20/01/2024', 'items': ['x']}]
    t, renombrada = E.nueva_tanda(simple, fecha, ['Barbie'], parte=True, ciclo='2026')
    assert (t['title'], renombrada, t['ciclo']) == ('5b° Tanda', '5a° Tanda', '2026')
    assert list(t) == ['id', 'title', 'date', 'ciclo', 'items']


def test_fechas():
    assert E.fecha_texto(E.leer_fecha('16/01/2027')) == 'Sábado, 16/01/2027'
    assert E.leer_fecha('2027-01-16') == datetime.date(2027, 1, 16)
    assert E.fecha_texto(datetime.date(2026, 12, 9)) == 'Miércoles, 09/12/2026'
    assert falla(E.leer_fecha, '32/01/2027')


def test_tramos():
    assert E.tramos([1, 2, 3, 5, 7, 8]) == ['1-3', '5', '7-8']
    assert E.rangos_texto(['S01E01', 'S01E02', 'S02E05', 'SP01']) == ['S01E01-02', 'S02E05', 'SP01']


def test_renombrar():
    import json
    import tempfile
    F = E.F
    antes = (F.CARPETA, F.TANDAS, F.REALEZA, E.ALIAS, E.DATA)
    with tempfile.TemporaryDirectory() as d:
        try:
            F.CARPETA, F.TANDAS, F.REALEZA = os.path.join(d, 'titulos'), os.path.join(d, 't.json'), os.path.join(d, 'r.json')
            E.ALIAS, E.DATA = os.path.join(d, 'alias.txt'), d
            F.guardar({'titulo': 'Stitch_ The Movie', 'tipo': 'pelicula', 'pdfs': {'vocabulario': []}})
            E.escribir_json(F.TANDAS, [{'id': 1, 'items': ['Stitch_ The Movie', 'Otra',
                                                         {'texto': 'Stitch_ The Movie (parte)', 'titulo': 'Stitch_ The Movie'}]}])
            E.escribir_json(F.REALEZA, [{'nombre': 'X', 'citas': [{'texto': 'Hi', 'titulo': 'Stitch_ The Movie'}]}])
            with open(E.ALIAS, 'w', encoding='utf-8') as f:
                f.write('# comentario\nStitch The Movie = Stitch_ The Movie\n')
            E.renombrar('Stitch_ The Movie', 'Stitch! The Movie')
            ficha = json.load(open(os.path.join(d, 'titulos', 'stitch-the-movie.json'), encoding='utf-8'))
            assert ficha['titulo'] == 'Stitch! The Movie'
            items = json.load(open(F.TANDAS, encoding='utf-8'))[0]['items']
            assert items[0] == 'Stitch! The Movie' and items[1] == 'Otra'
            assert items[2] == {'texto': 'Stitch! The Movie (parte)', 'titulo': 'Stitch! The Movie'}
            assert json.load(open(F.REALEZA, encoding='utf-8'))[0]['citas'][0]['titulo'] == 'Stitch! The Movie'
            assert open(E.ALIAS, encoding='utf-8').read().endswith('= Stitch! The Movie\n')
            assert falla(E.renombrar, 'Stitch! The Movie', 'Stitch! The Movie')
            assert falla(E.renombrar, 'Stitch! The Movie', 'Stitch: The Movie')
        finally:
            F.CARPETA, F.TANDAS, F.REALEZA, E.ALIAS, E.DATA = antes


def test_leer_tramo():
    assert E.leer_tramo('1-1241') == [1, 1241]
    assert E.leer_tramo(' 1242 - 2488 ') == [1242, 2488]
    assert falla(E.leer_tramo, '50-10')
    assert falla(E.leer_tramo, '1241')


def test_guardar_clave():
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        ruta = os.path.join(d, '.env.local')
        # con BOM (como lo deja a veces el Bloc de notas), otra variable y una clave vieja
        with open(ruta, 'w', encoding='utf-8-sig') as f:
            f.write('OTRA=1\nNEXT_PUBLIC_TMDB_API_KEY=vieja\n')
        clave = 'a' * 32
        E.guardar_clave(f' "{clave}" ', ruta)
        with open(ruta, 'rb') as f:
            assert f.read() == f'OTRA=1\nTMDB_API_KEY={clave}\n'.encode()
        assert falla(E.guardar_clave, 'corta', ruta)
        assert falla(E.guardar_clave, 'eyJhbGciOiJIUzI1NiJ9.xxxxx', ruta)


def test_nacimiento_y_foto_de_la_realeza():
    assert E.leer_nacimiento('29/07/1989') == '1989-07-29'
    assert E.leer_nacimiento('1990-04-23') == '1990-04-23'
    assert falla(E.leer_nacimiento, '31/02/1990')
    assert falla(E.leer_nacimiento, 'abril 1990')
    url = 'https://image.tmdb.org/t/p/w500/abc.jpg'
    assert E.leer_foto(url) == url
    assert falla(E.leer_foto, '/realeza/no-existe-esta-foto.jpg')


def test_origen_de_la_realeza():
    import origen_realeza as O
    assert O.limpiar_lugar('Gary, Indiana, USA') == 'Gary, Indiana'
    assert O.limpiar_lugar('Wellington, New Zealand') == 'Wellington'
    assert O.lugar_en_espanol('Philadelphia, Pennsylvania') == 'Filadelfia, Pensilvania'
    assert O.lugar_en_espanol('Washington, D.C.') == 'Washington D. C.'
    assert E.leer_paises('us, GB us') == ['US', 'GB']
    assert falla(E.leer_paises, 'Chile')
    a = {'nombre': 'X', 'origen': {'pais': 'US', 'lugar': 'Bath', 'lugar_en': 'Bath, UK'}}
    E.cambiar_origen(a, lugar='Londres | London', nacionalidades='gb')
    assert a['origen'] == {'lugar': 'Londres', 'lugar_en': 'London', 'pais': 'US', 'nacionalidades': ['GB']}


def test_personajes_a_mano():
    import personajes as P
    ficha = {'titulo': 'Pan Am', 'realeza_manual': {'Ashley Greene': ['actua']}, 'personajes_manual': {'Ashley Greene': ['Amanda Mason']}}
    papeles = {}
    P.agregar_manuales('Ashley Greene', [ficha], papeles)
    P.agregar_manuales('Margot Robbie', [ficha], papeles)
    assert papeles == {'Pan Am': {'titulo': 'Pan Am', 'personajes': ['Amanda Mason'], 'papel': 'actua'}}


def test_copias_livianas():
    import fotos
    assert fotos.copias('a/cj.jpg') == {342: 'a/cj-342.webp', 1280: 'a/cj-1280.webp'}
