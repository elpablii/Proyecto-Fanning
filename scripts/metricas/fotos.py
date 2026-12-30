"""Versiones livianas de las imágenes propias (fanning-dashboard/public/posters y public/realeza).

TMDB entrega cada imagen en varios tamaños; las propias son un solo archivo grande. Por cada JPG o PNG
deja dos copias WebP al lado: "foto-342.webp" (tarjetas) y "foto-1280.webp" (ficha y fondo). La página
las pide solas (ver fanning-dashboard/src/lib/tmdb.ts). Solo rehace las que faltan o son más viejas
que su original. Corre solo en `actualizar`.

  python fanning.py fotos
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rutas import RAIZ  # noqa: E402

PUBLICO = os.path.join(RAIZ, 'fanning-dashboard', 'public')
ANCHOS = (342, 1280)


def copias(ruta):
    """'cj.jpg' -> {342: 'cj-342.webp', 1280: 'cj-1280.webp'}"""
    base = os.path.splitext(ruta)[0]
    return {ancho: f'{base}-{ancho}.webp' for ancho in ANCHOS}


def originales():
    for carpeta in ('posters', 'realeza'):
        for actual, _, archivos in os.walk(os.path.join(PUBLICO, carpeta)):
            for a in sorted(archivos):
                if a.lower().endswith(('.jpg', '.jpeg', '.png')):
                    yield os.path.join(actual, a)


def main():
    from PIL import Image, ImageOps
    hechas = 0
    for ruta in originales():
        for ancho, destino in copias(ruta).items():
            if os.path.exists(destino) and os.path.getmtime(destino) >= os.path.getmtime(ruta):
                continue
            with Image.open(ruta) as im:
                im = ImageOps.exif_transpose(im).convert('RGB')
                if im.width > ancho:
                    im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
                im.save(destino, 'WEBP', quality=78, method=6)
            hechas += 1
    print(f'{hechas} imágenes livianas nuevas.' if hechas else 'Las imágenes livianas están al día.')


if __name__ == '__main__':
    main()
