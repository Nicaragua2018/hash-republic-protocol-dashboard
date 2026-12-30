import http.server
import json
import os
import tempfile
import threading
import unittest
from datetime import date, datetime, timezone

import semanal

SITIO = "https://opencivicsolutions.org"
LUNES = date(2027, 1, 4)


def art(slug, fecha, archivo=None, **extra):
    return {"slug": slug, "title": slug.title(), "dek": f"Resumen de {slug}", "date": fecha,
            "archivo": archivo or f"{slug}.md", **extra}


class HoraTest(unittest.TestCase):
    def test_lunes_desde_las_7_de_nicaragua(self):
        # Nicaragua es UTC-6 todo el año.
        self.assertFalse(semanal.es_hora(datetime(2027, 1, 4, 12, 59, tzinfo=timezone.utc)))
        self.assertTrue(semanal.es_hora(datetime(2027, 1, 4, 13, 0, tzinfo=timezone.utc)))
        self.assertTrue(semanal.es_hora(datetime(2027, 1, 4, 18, 0, tzinfo=timezone.utc)))

    def test_otro_dia_no(self):
        self.assertFalse(semanal.es_hora(datetime(2027, 1, 5, 13, 0, tzinfo=timezone.utc)))
        # Lunes en UTC pero todavía domingo en Nicaragua.
        self.assertFalse(semanal.es_hora(datetime(2027, 1, 4, 3, 0, tzinfo=timezone.utc)))


class ElegirTest(unittest.TestCase):
    def test_los_tres_mas_recientes(self):
        arts = [art("a", "2026-12-29"), art("b", "2026-12-30"), art("c", "2026-12-31"), art("d", "2027-01-02")]
        self.assertEqual([a["slug"] for a in semanal.elegir(arts, LUNES, set())], ["d", "c", "b"])

    def test_sin_los_ya_enviados_ni_los_viejos_ni_los_futuros(self):
        arts = [art("viejo", "2026-12-20"), art("enviado", "2026-12-28"), art("nuevo", "2026-12-30"),
                art("futuro", "2027-01-05")]
        self.assertEqual([a["slug"] for a in semanal.elegir(arts, LUNES, {"enviado"})], ["nuevo"])

    def test_ventana_de_14_dias_incluida(self):
        self.assertEqual(len(semanal.elegir([art("x", "2026-12-21")], LUNES, set())), 1)

    def test_mismo_dia_ordena_por_numero_de_archivo(self):
        arts = [art("a", "2027-01-01", "16-a.md"), art("b", "2027-01-01", "17-b.md")]
        self.assertEqual(semanal.elegir(arts, LUNES, set())[0]["slug"], "b")

    def test_nada_nuevo(self):
        self.assertEqual(semanal.elegir([art("a", "2026-12-01")], LUNES, set()), [])


class CorreoTest(unittest.TestCase):
    def test_asunto(self):
        self.assertEqual(semanal.asunto([art("uno", "2027-01-01")]), "Uno")
        self.assertEqual(semanal.asunto([art("uno", "2027-01-01"), art("dos", "2027-01-01")]),
                         "Uno (y 1 artículo más)")
        self.assertEqual(semanal.asunto([art("uno", "x"), art("dos", "x"), art("tres", "x")]),
                         "Uno (y 2 artículos más)")

    def test_html_enlaza_cada_articulo_y_escapa(self):
        a = art("a-b", "2027-01-01", dek="x < y {{z}}", ogImage="/og-a.png")
        html = semanal.build_html([a, art("c", "2027-01-01")], SITIO)
        self.assertIn(f'href="{SITIO}/blog/a-b"', html)
        self.assertIn(f'href="{SITIO}/blog/c"', html)
        self.assertIn(f'src="{SITIO}/og-a.png"', html)
        self.assertIn("x &lt; y", html)
        self.assertNotIn("{{z", html)

    def test_slugs_en_un_boletin_enviado(self):
        html = semanal.build_html([art("a-b", "x"), art("c", "x")], SITIO)
        self.assertEqual(semanal.slugs_en(html), {"a-b", "c"})
        self.assertEqual(semanal.slugs_en(""), set())


class LeerTest(unittest.TestCase):
    def test_lee_solo_los_md(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "01-a.md"), "w", encoding="utf-8") as f:
                f.write("---\nslug: a\ntitle: A\ndek: D\ndate: 2027-01-01\n---\nTexto\n")
            open(os.path.join(d, "nota.txt"), "w").close()
            arts = semanal.leer_articulos(d)
        self.assertEqual([(a["slug"], a["archivo"]) for a in arts], [("a", "01-a.md")])


class FakeListmonk:
    """Lo justo de la API de Listmonk 6.2 para el boletín semanal."""

    def __init__(self, campanas=None):
        self.campanas = campanas or []
        self.estados = []
        api = self

        class H(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def _send(self, code, data):
                body = json.dumps({"data": data}).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(body)

            def do_GET(self):
                if self.path == "/health":
                    return self._send(200, True)
                if self.path.startswith("/api/campaigns/"):
                    cid = int(self.path.rsplit("/", 1)[1])
                    return self._send(200, next(c for c in api.campanas if c["id"] == cid))
                if self.path.startswith("/api/campaigns"):
                    # La lista no trae el cuerpo: hay que pedir cada campaña.
                    return self._send(200, {"results": [{k: v for k, v in c.items() if k != "body"}
                                                        for c in api.campanas]})
                if self.path.startswith("/api/lists"):
                    return self._send(200, [{"id": 7, "name": "Revisión"}, {"id": 9, "name": "Blog OpenCivic"}])
                if self.path.startswith("/api/templates"):
                    return self._send(200, [{"id": 3, "name": "OpenCivic"}])
                self._send(404, None)

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                if self.path == "/api/campaigns":
                    body.update(id=len(api.campanas) + 1, status="draft")
                    api.campanas.append(body)
                    return self._send(200, body)
                self._send(404, None)

            def do_PUT(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                cid = int(self.path.split("/")[3])
                api.estados.append((cid, body["status"]))
                next(c for c in api.campanas if c["id"] == cid)["status"] = body["status"]
                self._send(200, True)

        self.httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        self.lm = semanal.Client(f"http://127.0.0.1:{self.httpd.server_port}", token="borradores:x")


class EnviarTest(unittest.TestCase):
    ARTS = [art("silla", "2026-12-21"), art("muda", "2026-12-28"), art("viejo", "2026-11-01")]

    def test_crea_envia_a_la_lista_del_blog_y_no_repite(self):
        api = FakeListmonk()
        r = semanal.enviar_semana(api.lm, self.ARTS, LUNES, SITIO)
        self.assertEqual(r, "enviado: muda, silla")
        c = api.campanas[0]
        self.assertEqual((c["name"], c["lists"], c["template_id"]), ("semanal:2027-01-04", [9], 3))
        self.assertEqual(c["subject"], "Muda (y 1 artículo más)")
        self.assertEqual(api.estados, [(1, "running")])
        # El cron lo vuelve a llamar esa misma mañana: no sale dos veces.
        self.assertEqual(semanal.enviar_semana(api.lm, self.ARTS, LUNES, SITIO), "ya enviado")
        self.assertEqual(len(api.campanas), 1)

    def test_la_semana_siguiente_no_repite_articulos(self):
        api = FakeListmonk()
        semanal.enviar_semana(api.lm, self.ARTS, LUNES, SITIO)
        arts = self.ARTS + [art("nuevo", "2027-01-06")]
        self.assertEqual(semanal.enviar_semana(api.lm, arts, date(2027, 1, 11), SITIO), "enviado: nuevo")
        self.assertEqual(semanal.enviar_semana(api.lm, arts, date(2027, 1, 18), SITIO),
                         "sin artículos nuevos: no se envía nada")
        self.assertEqual(len(api.campanas), 2)

    def test_si_quedo_creada_sin_enviar_la_envia(self):
        api = FakeListmonk([{"id": 1, "name": "semanal:2027-01-04", "status": "draft", "body": ""}])
        self.assertEqual(semanal.enviar_semana(api.lm, self.ARTS, LUNES, SITIO), "enviado (estaba creado)")
        self.assertEqual(api.estados, [(1, "running")])


if __name__ == "__main__":
    unittest.main()
