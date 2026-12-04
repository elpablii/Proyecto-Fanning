# Proyecto Fanning: guía para asistentes de IA

El contenido se sube con scripts, no a mano. **Antes de editar cualquier JSON o escribir un script nuevo, busca el comando en `COMANDOS.md`.**

## Reglas

- Para subir contenido (PDFs, tandas, Realeza, citas, ciclos, agrupaciones, alias), **corre el comando de `COMANDOS.md`**. Si necesitas varios, ponlos en `por_subir.txt` y corre `python fanning.py lote por_subir.txt`.
- No edites a mano `contenido/tandas.json`, `contenido/realeza.json`, `contenido/ciclos.json`, `contenido/agrupaciones.json` ni `contenido/alias.txt`: hay comandos que validan y escriben el formato correcto.
- Las fichas (`contenido/titulos/*.json`) solo se editan a mano en `analisis`, `clasificacion`, `nivel_fijo`, `color` y en imágenes propias (`poster`/`fondo`).
- **Obsidian ya no se usa** (desde el 04/12/2026). No crees ni actualices notas `.md` por artista o título. Las antiguas están archivadas en `Archivo/Notas Obsidian/` solo como consulta: nada las lee ni hay que mantenerlas. La información de la Realeza vive en `contenido/realeza.json` y en las fichas.
- **No leas** `fanning-dashboard/data/` (es generado y enorme), los PDFs, `scripts/archive/` ni `Tandas/`. Para saber el estado usa `python fanning.py pendientes`, `validar`, `subir --probar`, `actualizar --probar` o `scripts/metricas/reporte_ultima_actualizacion.md`.
- `python fanning.py actualizar` y `subir` tardan entre 10 y 20 minutos (leen todos los PDFs): córrelos una sola vez, al final.
- Si falta un comando para algo que se repite, agrégalo a `fanning.py` (la lógica va en `scripts/metricas/editar.py`), con una prueba en `scripts/metricas/test_editar.py` y su receta en `COMANDOS.md`. No crees scripts de un solo uso.
- Antes de terminar: `python fanning.py probar` y `python fanning.py validar`.
- Python: si `python` abre la Microsoft Store, usa `.\fanning` (busca Python solo) o `%LOCALAPPDATA%\Programs\Python\Python313\python.exe`.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Recetas de uso | `COMANDOS.md` |
| Cómo está organizado el proyecto | `README.md` |
| Detalle técnico de cada script | `scripts/metricas/LEEME.md` |
| Reglas de conteo y nivel MCER | `Metodología/` |
| Comandos (CLI) | `fanning.py` |
| Ediciones validadas (tandas, Realeza, citas…) | `scripts/metricas/editar.py` |
| Pipeline de `subir` | `scripts/metricas/subir.py` |
