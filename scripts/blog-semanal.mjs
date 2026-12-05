// El ciclo semanal del blog, automático. Lo corre .github/workflows/blog-semanal.yml:
//
//   aviso     (cada lunes) Avisa a Carlos del artículo del lunes siguiente: su idea
//             principal y dónde revisarlo. Aprobarlo es unir su PR («une la N»): así
//             queda en blog-pendientes/ de master.
//   publicar  (cada lunes) Si el artículo de hoy está aprobado, lo pasa de
//             blog-pendientes/ a src/content/posts/ y lo quita del calendario. Después
//             avisa con el material para el video. Si no está aprobado, no publica nada
//             y avisa de eso.
//
// Uso: node scripts/blog-semanal.mjs aviso|publicar [AAAA-MM-DD]
// Escribe en $SALIDA (o en la carpeta temporal, salida-blog.json) { titulo, cuerpo, publicado }.

import { readFileSync, writeFileSync, readdirSync, renameSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { parsePost } from '../src/content/parsePost.js';

export const SITIO = 'https://opencivicsolutions.org';
export const DOC_REVISION = 'https://claude.ai/artifact/N9GtTivPZmoDuUzbTh7fsF';
export const RESPONSABLE = '@Nicaragua2018';

// La fecha de hoy en Nicaragua, no en el reloj del servidor.
export function hoyEnNicaragua(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Managua' }).format(ahora);
}

export function sumarDias(fecha, dias) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// Quita del texto de proximos.js la entrada de esa fecha. Si no está, lo deja igual.
export function quitarDelCalendario(fuente, fecha) {
  const entrada = new RegExp(`\\n  \\{\\n    fecha: '${fecha}',[\\s\\S]*?\\n  \\},`);
  return fuente.replace(entrada, '');
}

// 13-algo.md, 07-otro.md → '14'
export function siguienteNumero(archivos) {
  const numeros = archivos.map((f) => parseInt(f, 10)).filter((n) => !Number.isNaN(n));
  return String(Math.max(0, ...numeros) + 1).padStart(2, '0');
}

// Los títulos de sección del artículo, sin «Fuentes»: el esqueleto del video.
export function secciones(markdown) {
  return [...markdown.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim()).filter((t) => !/^fuentes$/i.test(t));
}

export function textoAviso({ entrada, pendiente, pr }) {
  const estado = pendiente
    ? '✅ **Ya está aprobado** (está en `blog-pendientes/`). Se publicará solo el lunes.'
    : pr
      ? `📝 **Borrador listo para revisar:** ${pr.url}\nPara aprobarlo, escribe a Claude «une la ${pr.number}». Si no lo apruebas antes del lunes, no se publica.`
      : '⚠️ **Todavía no hay borrador.** Pídele a Claude: «escribe el artículo del ' + entrada.fecha + '».';
  return {
    titulo: `Revisar: ${entrada.titulo} (sale el lunes ${entrada.fecha})`,
    cuerpo: [
      `${RESPONSABLE}, el lunes ${entrada.fecha} sale este artículo.`,
      '',
      `### ${entrada.titulo}`,
      '',
      `**Idea principal:** ${entrada.sinopsis}`,
      '',
      estado,
      '',
      `Puedes leerlo y corregirlo en el documento de revisión: ${DOC_REVISION}`,
    ].join('\n'),
  };
}

export function textoPublicado({ post, markdown }) {
  const url = `${SITIO}/blog/${post.slug}`;
  const guion = secciones(markdown).map((s, i) => `${i + 1}. ${s}`);
  return {
    titulo: `Publicado: ${post.title} — material para el video`,
    cuerpo: [
      `${RESPONSABLE}, hoy se publicó: ${url}`,
      '',
      `**Idea principal:** ${post.dek ?? ''}`,
      '',
      '### Para el video',
      '',
      'Esqueleto (las secciones del artículo, en orden):',
      '',
      ...guion,
      '',
      `Imagen para la miniatura: ${SITIO}${post.ogImage ?? post.image ?? ''}`,
      '',
      'Para el guion completo, pídele a Claude: «haz el video de ' + post.title + '».',
      '',
      'El borrador del boletín para los suscriptores ya se creó; envíalo cuando quieras.',
    ].join('\n'),
  };
}

export function textoNoAprobado(entrada) {
  return {
    titulo: `No se publicó: ${entrada.titulo}`,
    cuerpo: [
      `${RESPONSABLE}, hoy (${entrada.fecha}) tocaba «${entrada.titulo}», pero no estaba aprobado, así que no se publicó nada.`,
      '',
      'Si quieres publicarlo, apruébalo («une la N») y pídele a Claude que lo publique o que le dé otra fecha.',
    ].join('\n'),
  };
}

function main() {
  const [accion, fechaArg] = process.argv.slice(2);
  const raiz = fileURLToPath(new URL('../', import.meta.url));
  const hoy = fechaArg || hoyEnNicaragua();
  const rutaCal = `${raiz}src/content/proximos.js`;
  const calendario = readFileSync(rutaCal, 'utf8');
  const pendientes = readdirSync(`${raiz}blog-pendientes`).filter((f) => f.endsWith('.md'));
  const salida = process.env.SALIDA || `${tmpdir()}/salida-blog.json`;
  const escribir = (r) => writeFileSync(salida, JSON.stringify(r));

  // proximos.js es un módulo; se importa después de leerlo como texto.
  return import(pathToFileURL(rutaCal).href).then(({ default: PROXIMOS }) => {
    if (accion === 'aviso') {
      const fecha = sumarDias(hoy, 7);
      const entrada = PROXIMOS.find((p) => p.fecha === fecha);
      if (!entrada) return escribir({ titulo: '' });
      const pendiente = pendientes.find((f) => f.startsWith(fecha));
      const prs = JSON.parse(process.env.PRS || '[]');
      const pr = prs.find((p) => p.headRefName.startsWith(`blog/${fecha}`));
      return escribir(textoAviso({ entrada, pendiente, pr }));
    }

    if (accion === 'publicar') {
      const entrada = PROXIMOS.find((p) => p.fecha === hoy);
      if (!entrada) return escribir({ titulo: '' });
      const archivo = pendientes.find((f) => f.startsWith(hoy));
      if (!archivo) return escribir(textoNoAprobado(entrada));

      const markdown = readFileSync(`${raiz}blog-pendientes/${archivo}`, 'utf8');
      const post = parsePost(markdown, archivo);
      const numero = siguienteNumero(readdirSync(`${raiz}src/content/posts`));
      renameSync(`${raiz}blog-pendientes/${archivo}`, `${raiz}src/content/posts/${numero}-${post.slug}.md`);
      writeFileSync(rutaCal, quitarDelCalendario(calendario, hoy));
      return escribir({ ...textoPublicado({ post, markdown }), publicado: true });
    }

    throw new Error('Uso: node scripts/blog-semanal.mjs aviso|publicar [AAAA-MM-DD]');
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
