"""Detecta PDFs nuevos y los agrega a las fichas (contenido/titulos/).

- Un PDF de vocabulario nuevo de un título que ya tiene ficha (otra parte, o
  episodios nuevos de una serie) se agrega a esa ficha.
- Si no hay ficha, se crea una con lo que se puede deducir (título, tipo, PDFs).
  Lo que no se puede deducir (clasificación, id de TMDB, análisis) queda
  vacío para completarlo a mano.
- Un PDF de diálogos se asigna a la ficha cuyo título coincide con su nombre. Si
  el nombre no coincide (por ejemplo, está en inglés y la ficha en español), se
  avisa para agregarlo a mano en "pdfs.dialogos" de la ficha que corresponda.

No borra nada. Para quitar un título, se borra su ficha.

Uso:  python scripts/metricas/nuevos_titulos.py
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rutas import RAIZ, rel  # noqa: E402
from conteo import es_archivo_de_texto, normalizar  # noqa: E402
from actualizar import base_dialogo  # noqa: E402
import fichas as F  # noqa: E402
from editar import cargar_alias, sugerir_pdfs  # noqa: E402


def base_vocab(ruta):
    """Título según el nombre del PDF de vocabulario, sin partes ni episodios."""
    b = os.path.splitext(os.path.basename(ruta))[0]
    b = re.sub(r'^Palabras desconocidas de\s*', '', b)
    b = re.sub(r'_(?=\s)', '', b)  # Word cambia ":" por "_" al guardar: "Stitch_ The Movie" -> "Stitch The Movie"
    b = re.sub(r'\s*\((Parte \d+ - )?lista def\w*\)', '', b)
    b = re.sub(r'\s*&?\s*\((S\d+)?\s*EP[^)]*\)|\s*\(vocabulario[^)]*\)', '', b)
    return b.strip()


def es_serie(ruta):
    return bool(re.search(r'\((S\d+)?\s*EP', os.path.basename(ruta))) or 'Series' in ruta


def pdfs(carpeta):
    """Los archivos de una carpeta que se pueden leer: PDF, Word (.docx) y subtítulos (.srt, .txt)."""
    return sorted(rel(os.path.join(r, f)) for r, _, fs in os.walk(os.path.join(RAIZ, carpeta))
                  for f in fs if es_archivo_de_texto(f))


def misma_lista(ruta):
    """Clave para reconocer la misma lista en Word y en PDF: 'X (EP 1-2).docx' = 'X (EP 1-2) (lista definitiva).pdf'."""
    b = os.path.splitext(os.path.basename(ruta))[0]
    return normalizar(re.sub(r'\s*\((Parte \d+ - )?lista def\w*\)', '', b))


def main():
    lista, _, _ = F.cargar()
    usados = set()
    por_nombre = {}
    for f in lista:
        usados |= set(f['pdfs']['vocabulario']) | {F.ruta_dialogo(d) for d in f['pdfs'].get('dialogos', [])}
        nombres = {f['titulo'], re.sub(r'\s*\([^)]*\)', '', f['titulo'])}
        nombres |= {base_vocab(r) for r in f['pdfs']['vocabulario']}
        nombres |= {base_dialogo(F.ruta_dialogo(d)) for d in f['pdfs'].get('dialogos', [])}
        for n in nombres:
            por_nombre[normalizar(n)] = f
    # contenido/alias.txt: "Inside Out = Intensamente" (PDFs de diálogos con otro nombre)
    por_titulo = {f['titulo']: f for f in lista}
    for alias, titulo in cargar_alias().items():
        if titulo in por_titulo:
            por_nombre.setdefault(alias, por_titulo[titulo])

    cambiadas, creadas, reemplazos = {}, [], []
    # los PDF primero: si la misma lista está también en Word, se queda el PDF
    for ruta in sorted(pdfs('Vocabularios'), key=lambda r: not r.lower().endswith('.pdf')):
        if ruta in usados:
            continue
        base = base_vocab(ruta)
        ficha = por_nombre.get(normalizar(base)) or por_nombre.get(normalizar(re.sub(r'\s*\([^)]*\)', '', base)))
        if ficha is None:
            ficha = {'titulo': re.sub(r'\s*\((de|con) [^)]*\)', '', base).strip(),
                     'tipo': 'serie' if es_serie(ruta) else 'pelicula',
                     'clasificacion': '', 'tmdb': None, 'analisis': '',
                     'sinopsis': '', 'poster': '', 'fondo': '', 'fotos': [],
                     'pdfs': {'vocabulario': [], 'dialogos': []}}
            if ficha['tipo'] == 'serie':
                ficha['episodios'] = {}
            creadas.append(ficha['titulo'])
            por_nombre[normalizar(ficha['titulo'])] = ficha
            por_nombre[normalizar(base)] = ficha
        gemelo = next((v for v in ficha['pdfs']['vocabulario'] if misma_lista(v) == misma_lista(ruta)), None)
        if gemelo:
            # la misma lista en Word y en PDF: vale el PDF (la "lista definitiva"); nunca las dos
            if ruta.lower().endswith('.pdf') and not gemelo.lower().endswith('.pdf'):
                ficha['pdfs']['vocabulario'].remove(gemelo)
                reemplazos.append((ficha['titulo'], gemelo, ruta))
            else:
                usados.add(ruta)
                continue
        ficha['pdfs']['vocabulario'] = sorted(ficha['pdfs']['vocabulario'] + [ruta])
        if es_serie(ruta) and ficha['tipo'] != 'serie':
            ficha['tipo'] = 'serie'
            ficha.setdefault('episodios', {})
        cambiadas[ficha['titulo']] = ficha
        usados.add(ruta)

    sin_ficha = []
    for ruta in pdfs('Diálogos'):
        if ruta in usados:
            continue
        ficha = por_nombre.get(normalizar(base_dialogo(ruta)))
        if ficha is None:
            sin_ficha.append(ruta)
            continue
        ficha['pdfs']['dialogos'] = sorted(ficha['pdfs'].get('dialogos', []) + [ruta], key=F.ruta_dialogo)
        cambiadas[ficha['titulo']] = ficha

    for ficha in cambiadas.values():
        F.guardar(ficha)

    if not cambiadas and not sin_ficha:
        print('No hay PDFs nuevos.')
        return
    for t in creadas:
        print(f'Ficha nueva: contenido/titulos/{F.slug(t)}.json  (completa clasificación, tmdb y análisis; el nivel se calcula solo)')
    for t in sorted(set(cambiadas) - set(creadas)):
        print(f'Ficha actualizada con PDFs nuevos: {t}')
    for t, viejo, nuevo in reemplazos:
        print(f'{t}: la lista en Word se cambió por su PDF ({os.path.basename(viejo)} -> {os.path.basename(nuevo)})')
    if sin_ficha:
        print(f'\n{len(sin_ficha)} PDFs de diálogos sin ficha. Los de títulos que todavía no ves esperan su'
              ' vocabulario: se asignan solos cuando subas el PDF de vocabulario con el mismo nombre.')
        for r in sin_ficha:
            print('   ', os.path.basename(r))
        todas = list(por_titulo.values()) + [f for f in cambiadas.values() if f['titulo'] not in por_titulo]
        sin_dialogos = [f for f in todas if not f['pdfs'].get('dialogos')]
        if sin_dialogos:
            print('\nFichas sin diálogos. Si su PDF es uno de los de arriba con otro nombre (en inglés y la ficha en'
                  ' español), asígnalo con el comando que corresponda; el nombre queda en contenido/alias.txt y'
                  ' la próxima vez se asigna solo:')
            for f in sin_dialogos:
                print(f'\n  {f["titulo"]}')
                for r in sugerir_pdfs(f, sin_ficha):
                    print(f'    python fanning.py asignar "{r}" "{f["titulo"]}"')
    print('\nDespués corre: python fanning.py actualizar')


if __name__ == '__main__':
    main()
