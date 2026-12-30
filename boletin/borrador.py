"""Lectura de artículos y piezas de correo que usa el boletín semanal (semanal.py).

El script de despliegue del VPS todavía lo llama por cada artículo agregado:
  docker compose run --rm -T boletin-herramientas python borrador.py /posts/NN-slug.md
Antes eso creaba un borrador por artículo que Carlos enviaba a mano. Desde
diciembre de 2026 los artículos salen juntos en el boletín de los lunes, así
que esa llamada solo comprueba que la cabecera del artículo se puede leer.
"""

import html
import re
import sys

TEMPLATE_NAME = "OpenCivic"


def parse_front_matter(text: str) -> dict:
    text = text.lstrip("﻿").replace("\r\n", "\n")
    if not text.startswith("---\n"):
        raise ValueError("el artículo no tiene cabecera ---")
    head = text[4:text.index("\n---", 4)]
    meta = {}
    for line in head.split("\n"):
        key, sep, value = line.partition(":")
        if not sep:
            continue
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        meta[key.strip()] = value
    for required in ("slug", "title", "dek"):
        if not meta.get(required):
            raise ValueError(f'falta "{required}" en la cabecera')
    return meta


def escape_template(text: str) -> str:
    """Listmonk compila asunto y cuerpo como plantillas Go: "{{" y "}}" del
    artículo se escriben como texto literal para no romper la plantilla."""
    return re.sub(r"\{\{|\}\}", lambda m: '{{"' + m.group(0) + '"}}', text)


def esc(text: str) -> str:
    """Escape HTML y de plantilla, para texto del artículo dentro del cuerpo."""
    return escape_template(html.escape(text))


def image_src(meta: dict, site_url: str) -> str | None:
    """Gmail y Outlook no muestran SVG: se usa la imagen para redes (PNG) y, si
    no hay, la ilustración solo cuando no es SVG."""
    image = next((x for x in (meta.get("ogImage"), meta.get("image"))
                  if x and not x.lower().endswith(".svg")), None)
    if not image:
        return None
    return image if image.startswith("http") else site_url + image


def _find(items, name):
    rows = items if isinstance(items, list) else items.get("results", [])
    return next((x for x in rows if x["name"] == name), None)


def main() -> None:
    with open(sys.argv[1], encoding="utf-8") as f:
        meta = parse_front_matter(f.read())
    print(f"articulo:{meta['slug']}: saldrá en el boletín del lunes")


if __name__ == "__main__":
    main()
