import os
import unittest

import borrador

POST = """﻿---\r
slug: las-instituciones-tambien-son-tecnologia\r
title: "Las instituciones también son tecnología"\r
dek: Una idea & una pregunta <importante>\r
date: 2026-10-11\r
image: /blog/instituciones.png\r
imageAlt: Ilustración de una colmena\r
---\r
Cuerpo del artículo.\r
"""

SITIO = "https://opencivicsolutions.org"


class CabeceraTest(unittest.TestCase):
    def test_parse_front_matter(self):
        meta = borrador.parse_front_matter(POST)
        self.assertEqual(meta["slug"], "las-instituciones-tambien-son-tecnologia")
        self.assertEqual(meta["title"], "Las instituciones también son tecnología")
        self.assertEqual(meta["image"], "/blog/instituciones.png")
        self.assertEqual(meta["date"], "2026-10-11")

    def test_falta_un_campo(self):
        with self.assertRaises(ValueError):
            borrador.parse_front_matter("---\nslug: a\ntitle: T\n---\n")


class ImagenesCorreoTest(unittest.TestCase):
    """Gmail y Outlook no muestran SVG: en el correo solo van PNG o JPG."""

    def test_imagen_relativa_se_vuelve_absoluta(self):
        self.assertEqual(borrador.image_src(borrador.parse_front_matter(POST), SITIO),
                         f"{SITIO}/blog/instituciones.png")

    def test_usa_og_image_png_en_vez_de_svg(self):
        meta = {"image": "/ilustracion.svg", "ogImage": "/og-a.png"}
        self.assertEqual(borrador.image_src(meta, SITIO), f"{SITIO}/og-a.png")

    def test_solo_svg_sin_og_image_no_pone_imagen(self):
        self.assertIsNone(borrador.image_src({"image": "/ilustracion.svg"}, SITIO))

    def test_plantilla_sin_svg(self):
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "plantilla-correo.html"),
                  encoding="utf-8") as f:
            self.assertNotIn(".svg", f.read())


class LlavesDePlantillaTest(unittest.TestCase):
    """Listmonk compila asunto y cuerpo como plantillas Go: "{{" debe salir literal."""

    def test_escapa_llaves(self):
        self.assertEqual(borrador.escape_template("a {{ b }} c"), 'a {{"{{"}} b {{"}}"}} c')
        self.assertEqual(borrador.escape_template("sin llaves"), "sin llaves")

    def test_esc_escapa_html_y_llaves(self):
        self.assertEqual(borrador.esc("x < {{y}}"), 'x &lt; {{"{{"}}y{{"}}"}}')


if __name__ == "__main__":
    unittest.main()
