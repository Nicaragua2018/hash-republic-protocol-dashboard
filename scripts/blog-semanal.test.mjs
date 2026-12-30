import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  hoyEnNicaragua,
  sumarDias,
  quitarDelCalendario,
  siguienteNumero,
  secciones,
  textoAviso,
  textoPublicado,
  pendientesParaHoy,
  proximaEntrada,
} from './blog-semanal.mjs';

const calendario = readFileSync(
  fileURLToPath(new URL('../src/content/proximos.js', import.meta.url)),
  'utf8'
);

test('la fecha de hoy es la de Nicaragua (UTC-6)', () => {
  assert.equal(hoyEnNicaragua(new Date('2026-12-14T05:00:00Z')), '2026-12-13');
  assert.equal(hoyEnNicaragua(new Date('2026-12-14T12:00:00Z')), '2026-12-14');
});

test('sumarDias cruza meses y años', () => {
  assert.equal(sumarDias('2026-12-28', 7), '2027-01-04');
});

test('quitarDelCalendario quita solo la entrada de esa fecha', () => {
  const primera = calendario.match(/fecha: '(\d{4}-\d{2}-\d{2})'/)[1];
  const sin = quitarDelCalendario(calendario, primera);
  assert.ok(!sin.includes(`fecha: '${primera}'`));
  assert.equal(sin.match(/fecha: '/g).length, calendario.match(/fecha: '/g).length - 1);
  assert.equal(quitarDelCalendario(calendario, '1999-01-04'), calendario);
});

test('siguienteNumero continúa la numeración de los artículos', () => {
  assert.equal(siguienteNumero(['01-a.md', '13-b.md', '07-c.md']), '14');
  assert.equal(siguienteNumero([]), '01');
});

test('secciones da el esqueleto del video sin las fuentes', () => {
  const md = 'Intro\n\n## Uno\n\ntexto\n\n## Dos\n\n## Fuentes\n\n- x';
  assert.deepEqual(secciones(md), ['Uno', 'Dos']);
});

const entrada = { fecha: '2026-12-14', titulo: 'Irlanda', sinopsis: 'La idea.' };

test('el aviso dice la idea principal y cómo aprobar', () => {
  const pr = { number: 44, url: 'https://github.com/x/pull/44', headRefName: 'blog/2026-12-14-irlanda' };
  const { titulo, cuerpo } = textoAviso({ entrada, pr });
  assert.match(titulo, /Irlanda.*2026-12-14/);
  assert.match(cuerpo, /@Nicaragua2018/);
  assert.match(cuerpo, /La idea\./);
  assert.match(cuerpo, /une la 44/);
  assert.match(cuerpo, /boletín del lunes/);
  assert.match(textoAviso({ entrada, pendiente: 'x.md' }).cuerpo, /Ya está aprobado/);
  assert.match(textoAviso({ entrada }).cuerpo, /Todavía no hay borrador/);
});

test('el aviso de publicado trae el enlace y el esqueleto del video', () => {
  const post = { slug: 'irlanda', title: 'Irlanda', dek: 'Resumen', ogImage: '/og-irlanda.png' };
  const { cuerpo } = textoPublicado({ post, markdown: '## Uno\n\n## Fuentes' });
  assert.match(cuerpo, /opencivicsolutions\.org\/blog\/irlanda/);
  assert.match(cuerpo, /1\. Uno/);
  assert.match(cuerpo, /og-irlanda\.png/);
  assert.doesNotMatch(cuerpo, /Fuentes/);
  assert.match(cuerpo, /boletín del lunes/);
});

test('publica los pendientes cuya fecha ya llegó, el día que sea', () => {
  const archivos = ['2027-01-07-b.md', '2027-01-05-a.md', '2027-02-15-c.md', 'LEEME.md'];
  assert.deepEqual(pendientesParaHoy(archivos, '2027-01-07'), ['2027-01-05-a.md', '2027-01-07-b.md']);
  assert.deepEqual(pendientesParaHoy(archivos, '2027-01-04'), []);
});

test('el aviso busca el próximo artículo de los siete días siguientes', () => {
  const cal = [
    { fecha: '2027-01-06', titulo: 'A' },
    { fecha: '2027-01-20', titulo: 'B' },
  ];
  assert.equal(proximaEntrada(cal, '2027-01-04').titulo, 'A');
  assert.equal(proximaEntrada(cal, '2027-01-06'), undefined);
  assert.equal(proximaEntrada(cal, '2027-01-13').titulo, 'B');
});
