import { test } from 'node:test';
import assert from 'node:assert/strict';
import PROXIMOS, { proximoPorSlug } from './proximos.js';

test('cada entrada tiene fecha, título y sinopsis', () => {
  for (const p of PROXIMOS) {
    assert.match(p.fecha, /^\d{4}-\d{2}-\d{2}$/, p.titulo);
    assert.ok(p.titulo.trim(), 'falta el título');
    assert.ok(p.sinopsis.trim().length > 80, `sinopsis muy corta: ${p.titulo}`);
  }
});

// Las fechas son orientativas y pueden caer cualquier día; el correo a los
// suscriptores sale aparte, cada lunes. Solo se pide orden y una por día.
test('en orden, como mucho uno por día', () => {
  for (let i = 1; i < PROXIMOS.length; i++) {
    assert.ok(PROXIMOS[i].fecha > PROXIMOS[i - 1].fecha, `fuera de orden: ${PROXIMOS[i].titulo}`);
  }
});

test('títulos y slugs sin repetir', () => {
  const titulos = PROXIMOS.map((p) => p.titulo);
  assert.equal(new Set(titulos).size, titulos.length);
  const slugs = PROXIMOS.filter((p) => p.slug).map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test('proximoPorSlug encuentra los artículos que vuelven', () => {
  const p = proximoPorSlug('soberania-tecnologica-y-de-ia');
  assert.equal(p.titulo, 'Soberanía tecnológica');
  assert.equal(proximoPorSlug('no-existe'), undefined);
});
