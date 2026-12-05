// Calendario de próximos artículos del blog: uno por semana, cada lunes.
// Al publicar uno, se quita de aquí en el mismo PR que agrega el artículo.
// `slug` solo lo llevan los artículos que ya estuvieron publicados y vuelven:
// así su dirección muestra cuándo regresan en vez de una página rota.
// Cada dato de las sinopsis tiene su fuente verificada en el artículo.

const PROXIMOS = [
  {
    fecha: '2026-12-07',
    titulo: 'La necesaria modernización de las instituciones públicas',
    slug: 'de-las-instituciones-analogicas-a-las-instituciones-programables',
    sinopsis:
      'La democracia está agotada y desactualizada. Votamos como en el siglo pasado y hacemos trámites pensados para el papel. Qué cambiar, qué proteger y por qué hay motivos de sobra para la esperanza.',
  },
  {
    fecha: '2026-12-14',
    titulo: 'Irlanda: 99 personas sorteadas que cambiaron un país',
    sinopsis:
      'En Irlanda, 99 personas elegidas por sorteo pasaron meses escuchando a expertos y a gente afectada antes de opinar sobre temas que los políticos evitaban. Después votó el país entero. Lo que pasa cuando se le da tiempo y confianza a la gente común.',
  },
  {
    fecha: '2026-12-21',
    titulo: 'La silla vacía: separación familiar, exilio y presos políticos en Nicaragua',
    sinopsis:
      'En diciembre, muchas familias nicaragüenses ponen la mesa con una silla de más. Exilio, destierro y presos políticos: lo que la separación le hace a nuestras familias y a la salud mental de niños y jóvenes.',
  },
  {
    fecha: '2026-12-28',
    titulo: '¿Cómo decidir en grupo sin que gane el que más grita?',
    sinopsis:
      'En la reunión familiar, en la cooperativa o en la directiva de la iglesia, siempre hay alguien que habla más fuerte. Unas reglas sencillas para que todos opinen, para que se escuche a quien calla y para que la decisión final sea de todos.',
  },
  {
    fecha: '2027-01-04',
    titulo: '¿Qué es una asamblea ciudadana y por qué se elige por sorteo?',
    sinopsis:
      'Elegir al azar a quienes deliberan suena extraño, pero era la regla en la antigua Atenas. Qué es una asamblea ciudadana, cómo se sortea a sus miembros y por qué el azar es un buen escudo contra los caudillos.',
  },
  {
    fecha: '2027-01-11',
    titulo: 'Porto Alegre: la ciudad donde la gente decide en qué se gasta el dinero',
    sinopsis:
      'En 1989, una ciudad de Brasil empezó a preguntarles a sus vecinos en qué gastar parte del dinero público. La idea dio la vuelta al mundo. Qué funcionó, qué se perdió con los años y qué nos enseña.',
  },
  {
    fecha: '2027-01-18',
    titulo: 'Islandia: la constitución que escribió la gente y que el Parlamento guardó en un cajón',
    sinopsis:
      'Después de la crisis de 2008, Islandia escribió un borrador de constitución con aportes de la gente por internet. La gente lo apoyó en una consulta, pero el Parlamento nunca lo aprobó. Por qué participar no basta si nadie se compromete a cumplir.',
  },
  {
    fecha: '2027-01-25',
    titulo: '¿Qué es el método Condorcet? La forma más justa de votar que casi nadie usa',
    sinopsis:
      'Cuando hay más de dos opciones, votar por una sola puede dar un ganador que la mayoría no quería. Ordenar tus preferencias lo evita. Qué es el método Condorcet y por qué Nicaragua Decide lo eligió.',
  },
  {
    fecha: '2027-02-01',
    titulo: 'Estonia: el país que vota por internet desde 2005',
    sinopsis:
      'En Estonia se puede votar desde la computadora de la casa desde 2005. Cómo funciona, qué críticas le hacen los expertos en seguridad y qué podemos aprender de ese debate.',
  },
  {
    fecha: '2027-02-08',
    titulo: '¿Qué es la democracia líquida?',
    sinopsis:
      '¿Y si pudieras darle tu voto a alguien de confianza en los temas que no dominas, y quitárselo cuando quieras? Eso es la democracia líquida. Sus ventajas, sus riesgos y dónde se ha probado.',
  },
  {
    fecha: '2027-02-15',
    titulo: 'Lo que aprendimos de las Notas de la Comunidad de X',
    slug: 'lo-que-aprendimos-de-las-notas-de-la-comunidad',
    sinopsis:
      '¿Pueden ponerse de acuerdo sobre los hechos personas que no se soportan? Un experimento con millones de usuarios dice que sí… hasta que las máquinas empezaron a escribir la mitad de lo que se ve.',
  },
  {
    fecha: '2027-02-22',
    titulo: 'Soberanía tecnológica',
    slug: 'soberania-tecnologica-y-de-ia',
    sinopsis:
      'Las máquinas más poderosas del mundo aprendieron de lo que escribimos todos. Entonces, ¿de quién son? Dos papas, separados por 135 años, se hicieron la misma pregunta, y sus respuestas te pueden sorprender.',
  },
  {
    fecha: '2027-03-01',
    titulo: 'Las DAO: organizaciones sin dueño',
    sinopsis:
      'Imagina una organización sin jefe, donde las reglas las cumple un programa y nadie puede tocar el dinero a escondidas. Ya existen. La primera grande perdió unos 50 millones de dólares en un solo día. Lo que su caída nos enseña sobre el poder.',
  },
  {
    fecha: '2027-03-08',
    titulo: 'Bittensor: pagar por lo que se aporta',
    sinopsis:
      '¿Y si tu recompensa dependiera solo de lo que aportas, y no de a quién conoces? Una red abierta de inteligencia artificial lo está intentando. Lo que promete es enorme, y lo que enseña sobre sus fallas también.',
  },
  {
    fecha: '2027-03-15',
    titulo: 'Decidim: votar, y vigilar que se cumpla',
    sinopsis:
      'Prometer es fácil; cumplir, no tanto. En Barcelona nació una plataforma abierta donde la gente propone, vota y luego sigue paso a paso si lo decidido de verdad se hizo. Lo que pasa cuando las promesas dejan rastro.',
  },
];

export default PROXIMOS;

export function proximoPorSlug(slug) {
  return PROXIMOS.find((p) => p.slug === slug);
}
