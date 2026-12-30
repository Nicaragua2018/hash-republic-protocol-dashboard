// El ciclo del blog, automático. Lo corre .github/workflows/blog-semanal.yml:
//
//   aviso     (cada lunes) Avisa a Carlos del próximo artículo del calendario de los
//             siete días siguientes: su idea principal y dónde revisarlo.
//   publicar  (cada día) Publica los artículos de blog-pendientes/ cuya fecha ya llegó:
//             los pasa a src/content/posts/ y los quita del calendario. Después avisa
//             con el material para el video.
//
// Lo normal es que un artículo se publique al unir su PR («une la N»), cualquier
// día: el PR lo agrega directo a src/content/posts/. blog-pendientes/ queda para
// los que se aprueban antes y deben esperar a una fecha. El correo a los
// suscriptores sale aparte, cada lunes, con lo publicado en la semana
// (boletin/semanal.py).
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
    ? `✅ **Ya está aprobado** (está en \`blog-pendientes/\`). Se publicará solo el ${entrada.fecha}.`
    : pr
      ? `📝 **Borrador listo para revisar:** ${pr.url}\nPara publicarlo, escribe a Claude «une la ${pr.number}». Sale en el momento, el día que sea, y entra en el boletín del lunes siguiente.`
      : '⚠️ **Todavía no hay borrador.** Pídele a Claude: «escribe el artículo de ' + entrada.titulo + '».';
  return {
    titulo: `Revisar: ${entrada.titulo} (previsto para el ${entrada.fecha})`,
    cuerpo: [
      `${RESPONSABLE}, el ${entrada.fecha} está previsto este artículo. Si no está listo, no pasa nada: se publica cuando lo apruebes.`,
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
      'Les llegará a los suscriptores en el boletín del lunes, sin que hagas nada.',
    ].join('\n'),
  };
}

// Los pendientes cuya fecha ya llegó, del más antiguo al más nuevo.
export function pendientesParaHoy(archivos, hoy) {
  return archivos.filter((f) => /^\d{4}-\d{2}-\d{2}-/.test(f) && f.slice(0, 10) <= hoy).sort();
}

// La primera entrada del calendario de los siete días siguientes a hoy.
export function proximaEntrada(proximos, hoy) {
  const hasta = sumarDias(hoy, 7);
  return proximos.find((p) => p.fecha > hoy && p.fecha <= hasta);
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
      const entrada = proximaEntrada(PROXIMOS, hoy);
      if (!entrada) return escribir({ titulo: '' });
      const pendiente = pendientes.find((f) => f.startsWith(entrada.fecha));
      const prs = JSON.parse(process.env.PRS || '[]');
      const pr = prs.find((p) => p.headRefName.startsWith(`blog/${entrada.fecha}`));
      return escribir(textoAviso({ entrada, pendiente, pr }));
    }

    if (accion === 'publicar') {
      const archivos = pendientesParaHoy(pendientes, hoy);
      if (!archivos.length) return escribir({ titulo: '' });

      let cal = calendario;
      const avisos = archivos.map((archivo) => {
        const markdown = readFileSync(`${raiz}blog-pendientes/${archivo}`, 'utf8');
        const post = parsePost(markdown, archivo);
        const numero = siguienteNumero(readdirSync(`${raiz}src/content/posts`));
        renameSync(`${raiz}blog-pendientes/${archivo}`, `${raiz}src/content/posts/${numero}-${post.slug}.md`);
        cal = quitarDelCalendario(cal, archivo.slice(0, 10));
        return textoPublicado({ post, markdown });
      });
      writeFileSync(rutaCal, cal);
      return escribir({
        titulo: avisos.map((a) => a.titulo).join(' · '),
        cuerpo: avisos.map((a) => a.cuerpo).join('\n\n---\n\n'),
        publicado: true,
      });
    }

    throw new Error('Uso: node scripts/blog-semanal.mjs aviso|publicar [AAAA-MM-DD]');
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
