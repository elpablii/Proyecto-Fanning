"""Borrador del análisis del inglés de un título, armado solo con sus métricas (sin IA).

Lee lo que dejó "actualizar" en fanning-dashboard/data/pelis/<título>.json (nivel MCER,
palabras por minuto, densidad de palabras desconocidas, distribución por nivel, temas
y vocabulario) y lo compara con el resto de los títulos del proyecto. El texto es un
punto de partida: se corrige y completa a mano en "analisis" de la ficha.

Uso:  python fanning.py analisis "Título" [--guardar]
      --guardar lo escribe en la ficha solo si todavía no tiene análisis.
"""
import argparse
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fichas as F  # noqa: E402
from editar import ErrorFanning, buscar_ficha  # noqa: E402
from rutas import DATA  # noqa: E402

NIVELES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']


def metricas(datos):
    d = datos.get('levelDetail') or {}
    return {
        'nivel': datos.get('level'),
        'ppm': (d.get('dialogos') or {}).get('ppm'),
        'densidad': (d.get('vocabulario') or {}).get('densidad'),
        'distribucion': (d.get('vocabulario') or {}).get('distribucion') or {},
        'temas': d.get('temas') or [],
    }


def todas_las_metricas():
    salida = []
    for ruta in glob.glob(os.path.join(DATA, 'pelis', '*.json')):
        try:
            salida.append(metricas(json.load(open(ruta, encoding='utf-8'))))
        except (json.JSONDecodeError, OSError):
            pass
    return salida


def miles(n):
    return f'{n:,}'.replace(',', '.')


def decimal(x):
    return f'{x:.1f}'.replace('.', ',')


def posicion(valor, valores):
    """Qué fracción de los títulos tiene un valor menor (0 a 1)."""
    valores = [v for v in valores if v is not None]
    if valor is None or not valores:
        return None
    return sum(v < valor for v in valores) / len(valores)


def ejemplos(vocabulario, n=4):
    """Expresiones de varias palabras primero (suelen ser las más útiles), sin repetir."""
    palabras = [v['word'].strip() for v in vocabulario if v.get('word')]
    frases = [p for p in palabras if 2 <= len(p.split()) <= 5 and "'" not in p]
    sueltas = [p for p in palabras if len(p.split()) == 1 and len(p) > 6 and "'" not in p]
    elegidas = []
    for p in frases[:n - 1] + sueltas:
        if p.lower() not in {e.lower() for e in elegidas}:
            elegidas.append(p)
        if len(elegidas) == n:
            break
    return elegidas


def borrador(ficha, datos, resto):
    m = metricas(datos)
    partes = []
    tipo = 'La serie' if ficha['tipo'] == 'serie' else 'La película'
    partes.append(f'{tipo} tiene un nivel de inglés {m["nivel"]} según el MCER.')

    p = posicion(m['ppm'], [x['ppm'] for x in resto])
    if p is not None:
        ritmo = ('un ritmo de diálogo rápido' if p >= 0.75 else 'un ritmo de diálogo pausado' if p <= 0.25
                 else 'un ritmo de diálogo normal')
        partes.append(f'Tiene {ritmo} (unas {round(m["ppm"])} palabras por minuto; más rápido que el '
                      f'{round(p * 100)} % de los títulos del proyecto).')

    p = posicion(m['densidad'], [x['densidad'] for x in resto])
    if p is not None:
        cantidad = ('muchas' if p >= 0.75 else 'pocas' if p <= 0.25 else 'una cantidad habitual de')
        partes.append(f'Dejó {cantidad} palabras y frases desconocidas: {miles(datos.get("count", 0))} en '
                      f'{miles(datos.get("dialogues", 0))} líneas de diálogo ({decimal(m["densidad"])} por cada 100 líneas).')

    dist = m['distribucion']
    if dist:
        alto = sum(dist.get(n, 0) for n in ('C1', 'C2'))
        principal = max(NIVELES, key=lambda n: dist.get(n, 0))
        partes.append(f'Lo desconocido se concentra en el nivel {principal} ({dist.get(principal, 0):.0f} %), '
                      f'y un {alto:.0f} % es vocabulario avanzado (C1-C2).')

    if m['temas']:
        partes.append(f'Hay vocabulario de temas específicos: {"; ".join(m["temas"])}.')

    ej = ejemplos(datos.get('vocabulary') or [])
    if ej:
        partes.append('Algunas expresiones anotadas: ' + ', '.join(f"'{e}'" for e in ej) + '.')
    return ' '.join(partes)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('titulo')
    ap.add_argument('--guardar', action='store_true')
    args = ap.parse_args()
    lista, _, _ = F.cargar(estricto=False)
    try:
        ficha = buscar_ficha(args.titulo, lista)
    except ErrorFanning as e:
        sys.exit(str(e))
    ruta = os.path.join(DATA, 'pelis', ficha['titulo'] + '.json')
    if not os.path.exists(ruta):
        sys.exit(f'Todavía no hay datos de {ficha["titulo"]}: corre primero "python fanning.py subir".')
    datos = json.load(open(ruta, encoding='utf-8'))
    texto = borrador(ficha, datos, todas_las_metricas())
    print(texto)
    if ficha.get('analisis'):
        print(f'\n(La ficha ya tiene análisis; no se cambió. El actual es:)\n{ficha["analisis"]}')
    elif args.guardar:
        ficha['analisis'] = texto
        F.guardar(ficha)
        print(f'\nGuardado en contenido/titulos/{F.slug(ficha["titulo"])}.json. Corrígelo ahí si quieres y luego:'
              ' python fanning.py actualizar')
    else:
        print('\nPara guardarlo tal cual: python fanning.py analisis "' + ficha['titulo'] + '" --guardar'
              '  (o cópialo, corrígelo y pégalo en "analisis" de la ficha).')


if __name__ == '__main__':
    main()
