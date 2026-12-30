"""El boletín de los lunes: reúne los artículos nuevos y los envía solo.

Lo ejecuta el cron del VPS (deploy/opencivic-boletin.cron) cada lunes:
  docker compose run --rm -T boletin-herramientas python semanal.py

Qué hace:
  - Solo actúa los lunes a partir de las 7:00 de Nicaragua. El cron lo llama
    varias veces esa mañana por si Listmonk o el servidor fallan una vez; la
    campaña se llama "semanal:AAAA-MM-DD", así que nunca sale dos veces.
  - Elige los artículos de los últimos 14 días que no salieron en un boletín
    anterior, los 3 más recientes. Si no hay ninguno, no envía nada.
  - Crea la campaña para la lista "Blog OpenCivic" y la envía.

El token es el del usuario de API "borradores". Puede crear y enviar campañas,
pero no puede ver ni exportar a los suscriptores.
"""

import os
import re
import sys
from datetime import date, datetime, timedelta, timezone
from urllib.parse import quote

from borrador import TEMPLATE_NAME, _find, esc, escape_template, image_src, parse_front_matter
from lmapi import Client

BLOG_LIST = "Blog OpenCivic"
PREFIJO = "semanal:"
MAX_ARTICULOS = 3
VENTANA_DIAS = 14
HORA_ENVIO = 7
# Nicaragua no cambia de hora: UTC-6 todo el año. Así no hace falta la base
# de zonas horarias, que la imagen Alpine no trae.
NICARAGUA = timezone(timedelta(hours=-6))


def es_hora(ahora: datetime) -> bool:
    """Lunes, de las 7:00 en adelante, en Nicaragua."""
    local = ahora.astimezone(NICARAGUA)
    return local.weekday() == 0 and local.hour >= HORA_ENVIO


def leer_articulos(carpeta: str) -> list[dict]:
    articulos = []
    for nombre in sorted(os.listdir(carpeta)):
        if not nombre.endswith(".md"):
            continue
        with open(os.path.join(carpeta, nombre), encoding="utf-8") as f:
            meta = parse_front_matter(f.read())
        meta["archivo"] = nombre
        articulos.append(meta)
    return articulos


def elegir(articulos: list[dict], hoy: date, ya_enviados: set[str]) -> list[dict]:
    """Los más recientes de los últimos 14 días que no salieron antes, como mucho 3."""
    desde = hoy - timedelta(days=VENTANA_DIAS)
    nuevos = [a for a in articulos
              if a["slug"] not in ya_enviados and desde <= date.fromisoformat(a.get("date", "1970-01-01")) <= hoy]
    nuevos.sort(key=lambda a: (a["date"], a["archivo"]), reverse=True)
    return nuevos[:MAX_ARTICULOS]


def slugs_en(cuerpo: str) -> set[str]:
    """Los artículos que enlaza un boletín ya enviado."""
    return set(re.findall(r'/blog/([^"/?#]+)"', cuerpo or ""))


def asunto(elegidos: list[dict]) -> str:
    primero = elegidos[0]["title"]
    resto = len(elegidos) - 1
    if resto == 0:
        return primero
    return f"{primero} (y {resto} artículo{'s' if resto > 1 else ''} más)"


def bloque(meta: dict, site_url: str) -> str:
    url = f"{site_url}/blog/{quote(meta['slug'])}"
    src = image_src(meta, site_url)
    img = ""
    if src:
        img = (f'<p><a href="{esc(url)}"><img src="{esc(src)}" alt="{esc(meta.get("imageAlt", ""))}" '
               'width="544" style="width:100%;height:auto;border-radius:8px;" /></a></p>')
    return (
        f'<h2 style="color:#0A3880;font-size:22px;line-height:1.3;margin:32px 0 8px;">{esc(meta["title"])}</h2>'
        f"{img}"
        f'<p style="font-size:17px;">{esc(meta["dek"])}</p>'
        f'<p><a href="{esc(url)}" style="display:inline-block;background:#0A3880;color:#ffffff;'
        'padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600;">'
        "Leer el artículo</a></p>"
    )


def build_html(elegidos: list[dict], site_url: str) -> str:
    intro = ("Esto publicamos esta semana en el blog de OpenCivic." if len(elegidos) > 1
             else "Esto publicamos esta semana en el blog de OpenCivic:")
    return f'<p style="font-size:17px;">{intro}</p>' + "".join(bloque(a, site_url) for a in elegidos)


def enviar_semana(lm: Client, articulos: list[dict], hoy: date, site_url: str) -> str:
    nombre = PREFIJO + hoy.isoformat()
    campanas = lm.get("/api/campaigns?per_page=all")
    filas = campanas if isinstance(campanas, list) else campanas.get("results", [])
    propia = _find(filas, nombre)
    if propia:
        # Si una vez se creó pero no se pudo enviar, se envía ahora.
        if propia["status"] == "draft":
            lm.put(f"/api/campaigns/{propia['id']}/status", {"status": "running"})
            return "enviado (estaba creado)"
        return "ya enviado"

    ya_enviados: set[str] = set()
    for c in filas:
        if c["name"].startswith(PREFIJO):
            ya_enviados |= slugs_en(lm.get(f"/api/campaigns/{c['id']}").get("body", ""))
    elegidos = elegir(articulos, hoy, ya_enviados)
    if not elegidos:
        return "sin artículos nuevos: no se envía nada"

    lista = _find(lm.get("/api/lists?per_page=all&minimal=true"), BLOG_LIST)
    plantilla = _find(lm.get("/api/templates"), TEMPLATE_NAME)
    if lista is None or plantilla is None:
        raise RuntimeError("faltan la lista o la plantilla: ejecuta configurar.py")
    creada = lm.post("/api/campaigns", {
        "name": nombre,
        "subject": escape_template(asunto(elegidos)),
        "lists": [lista["id"]],
        "type": "regular",
        "content_type": "html",
        "messenger": "email",
        "body": build_html(elegidos, site_url),
        "template_id": plantilla["id"],
    })
    lm.put(f"/api/campaigns/{creada['id']}/status", {"status": "running"})
    return "enviado: " + ", ".join(a["slug"] for a in elegidos)


def main() -> None:
    ahora = datetime.now(NICARAGUA)
    if not es_hora(ahora) and "--ahora" not in sys.argv:
        print("boletín semanal: no es lunes después de las 7:00 en Nicaragua; nada que hacer")
        return
    lm = Client(os.environ.get("LISTMONK_URL", "http://listmonk:9000"),
                token=os.environ["BOLETIN_BORRADORES_TOKEN"])
    lm.wait_ready()
    articulos = leer_articulos(os.environ.get("POSTS_DIR", "/posts"))
    site_url = os.environ.get("SITE_URL", "https://opencivicsolutions.org")
    print(f"boletín semanal {ahora.date()}: {enviar_semana(lm, articulos, ahora.date(), site_url)}")


if __name__ == "__main__":
    main()
