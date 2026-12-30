"""De dónde es cada miembro de la Realeza: lugar de nacimiento, nacionalidades y nombre completo.

El lugar sale de TMDB; el país, las nacionalidades y el nombre completo, de Wikidata (que guarda el id
de TMDB de cada persona). Queda en contenido/realeza.json:
  "origen": {"lugar": "Filadelfia, Pensilvania", "lugar_en": "Philadelphia, Pennsylvania",
             "pais": "US", "nacionalidades": ["US"], "nombre_completo": "..."}
Los países van con su código de dos letras (ISO 3166). Solo se completa a quien no tiene "origen": lo
corregido con `python fanning.py realeza cambiar "Nombre" --lugar ... --nacionalidades ...` no se toca.

También baja la bandera de cada país (flagcdn.com, dominio público) a fanning-dashboard/public/banderas/.

Uso:  python fanning.py realeza origen
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from episodios_tmdb import tmdb  # noqa: E402
import fichas as F  # noqa: E402
from editar import guardar_realeza  # noqa: E402
from rutas import RAIZ  # noqa: E402

BANDERAS = os.path.join(RAIZ, 'fanning-dashboard', 'public', 'banderas')
AGENTE = {'User-Agent': 'python-script/1.0'}

# Los nombres que en español se escriben distinto. Lo que no está aquí queda igual.
EN_ESPANOL = {
    'Philadelphia': 'Filadelfia', 'Pennsylvania': 'Pensilvania', 'London': 'Londres', 'England': 'Inglaterra',
    'Scotland': 'Escocia', 'Northern Ireland': 'Irlanda del Norte', 'Los Angeles': 'Los Ángeles',
    'New York': 'Nueva York', 'New York City': 'Nueva York', 'New Jersey': 'Nueva Jersey', 'Michigan': 'Míchigan',
    'Missouri': 'Misuri', 'Mississippi': 'Misisipi', 'Massachusetts': 'Massachusetts', 'Québec': 'Quebec',
    'Williamson County': 'Condado de Williamson', 'Washington, D.C.': 'Washington D. C.', 'Texas': 'Texas',
    'Kristianstad län': 'Escania', 'County Antrim': 'Condado de Antrim', 'Cork': 'Condado de Cork',
}
PAISES = re.compile(r',\s*(?:USA|U\.S\.A?\.?|United States|UK|United Kingdom|Australia|Norway|New Zealand|Ireland|Canada|'
                    r'Belgium|Mexico|Argentina|Chile|Sweden|Puerto Rico)\s*$')


def limpiar_lugar(texto):
    """'Gary, Indiana, USA' -> 'Gary, Indiana' (el país va aparte)."""
    return PAISES.sub('', (texto or '').strip()).strip()


def lugar_en_espanol(lugar):
    """'Philadelphia, Pennsylvania' -> 'Filadelfia, Pensilvania'."""
    if lugar in EN_ESPANOL:
        return EN_ESPANOL[lugar]
    partes = [EN_ESPANOL.get(p.strip(), p.strip()) for p in lugar.split(',')]
    return ', '.join(dict.fromkeys(partes))  # "New York City, New York" no repite "Nueva York"


def de_wikidata(ids):
    """{id de TMDB: {"pais": {...}, "nacionalidades": {...}, "nombre": {...}}}"""
    consulta = '''SELECT ?t ?pais ?nac ?nombre WHERE {
      VALUES ?t { %s } ?p wdt:P4985 ?t.
      OPTIONAL { ?p wdt:P19/wdt:P17/wdt:P297 ?pais. }
      OPTIONAL { ?p wdt:P27/wdt:P297 ?nac. }
      OPTIONAL { ?p wdt:P1477 ?nombre. } }''' % ' '.join(f'"{i}"' for i in ids)
    url = 'https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(consulta)
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=60) as r:
        filas = json.load(r)['results']['bindings']
    datos = {}
    for f in filas:
        d = datos.setdefault(int(f['t']['value']), {'pais': set(), 'nac': set(), 'nombre': set()})
        for campo in ('pais', 'nac', 'nombre'):
            if campo in f:
                d[campo].add(f[campo]['value'])
    return datos


def bajar_banderas(realeza):
    codigos = {c for a in realeza for c in [(a.get('origen') or {}).get('pais'), *(a.get('origen') or {}).get('nacionalidades', [])] if c}
    os.makedirs(BANDERAS, exist_ok=True)
    for c in sorted(codigos):
        destino = os.path.join(BANDERAS, f'{c.lower()}.png')
        if os.path.exists(destino):
            continue
        with urllib.request.urlopen(urllib.request.Request(f'https://flagcdn.com/w80/{c.lower()}.png', headers=AGENTE), timeout=30) as r:
            imagen = r.read()
        if not imagen.startswith(b'\x89PNG'):
            print(f'!! La bandera de {c} no es un PNG: no se guardó.')
            continue
        with open(destino, 'wb') as f:
            f.write(imagen)
        print(f'   bandera {c}')


def main():
    realeza = F.cargar_realeza()
    faltan = [a for a in realeza if a.get('tmdb') and not a.get('origen')]
    if faltan:
        try:
            wiki = de_wikidata([a['tmdb'] for a in faltan])
        except Exception as e:
            print(f'!! Wikidata no respondió ({e}). Vuelve a intentarlo más tarde.')
            faltan, wiki = [], {}
    for a in faltan:
        d = wiki.get(a['tmdb'], {'pais': set(), 'nac': set(), 'nombre': set()})
        lugar = limpiar_lugar((tmdb(f'person/{a["tmdb"]}', language='en-US') or {}).get('place_of_birth'))
        origen = {}
        if lugar:
            origen['lugar'] = lugar_en_espanol(lugar)
            if origen['lugar'] != lugar:
                origen['lugar_en'] = lugar
        if len(d['pais']) == 1:
            origen['pais'] = next(iter(d['pais']))
        if d['nac']:
            # primero la del país donde nació
            origen['nacionalidades'] = sorted(d['nac'], key=lambda c: (c != origen.get('pais'), c))
        if d['nombre'] and min(d['nombre']) != a['nombre']:
            origen['nombre_completo'] = min(d['nombre'])
        if origen:
            a['origen'] = origen
        print(f'{a["nombre"]}: {origen or "sin datos"}')
        if not origen.get('pais') or not origen.get('nacionalidades'):
            print(f'!! A {a["nombre"]} le faltan datos: python fanning.py realeza cambiar "{a["nombre"]}" '
                  '--lugar "Ciudad, Región" --pais US --nacionalidades US')
    guardar_realeza(realeza)  # también deja la copia que lee la página
    bajar_banderas(realeza)


if __name__ == '__main__':
    main()
