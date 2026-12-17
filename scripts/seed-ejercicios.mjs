// Amplía el catálogo con ejercicios de todos los grupos musculares y de tipo aeróbico,
// cada uno con una descripción de cómo se hace. Se puede correr las veces que haga falta:
// omite los que ya existen por nombre.
// Uso (con el backend y MySQL en marcha):  npm run seed:ejercicios
import { config } from 'dotenv';

config();
const API =
  process.env.SEED_API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      `${method} ${path} → ${res.status}: ${JSON.stringify(data.message ?? data)}`,
    );
  return data;
}

// [nombre, grupoMuscular, subgrupo, tipo, descripción]
const EJERCICIOS = [
  [
    'Press inclinado con mancuernas',
    'PECHO',
    'Pectoral superior',
    'FUERZA',
    'Acostado en un banco inclinado a 30 grados, empujá las mancuernas hacia arriba hasta estirar los brazos sin bloquear los codos. Bajá controlado hasta que las manos queden a la altura del pecho.',
  ],
  [
    'Press declinado con barra',
    'PECHO',
    'Pectoral inferior',
    'FUERZA',
    'En un banco declinado, bajá la barra hasta rozar la parte baja del pecho y empujá hacia arriba. Mantené los pies firmes y la espalda apoyada.',
  ],
  [
    'Flexiones de brazos',
    'PECHO',
    'Pectoral mayor',
    'FUERZA',
    'Manos al ancho de los hombros y cuerpo en línea recta de la cabeza a los talones. Bajá el pecho hasta casi tocar el piso y empujá para volver. Si es muy difícil, apoyá las rodillas.',
  ],
  [
    'Cruce de poleas',
    'PECHO',
    'Pectoral mayor',
    'FUERZA',
    'De pie entre dos poleas altas, con un paso adelante, llevá las manos al frente cruzándolas a la altura del pecho. Volvé lento sintiendo el estiramiento.',
  ],
  [
    'Fondos en paralelas',
    'PECHO',
    'Pectoral inferior',
    'FUERZA',
    'Sostenete en las paralelas con los brazos estirados e inclinate un poco hacia adelante. Bajá hasta que los codos formen 90 grados y empujá para subir.',
  ],

  [
    'Jalón al pecho',
    'ESPALDA',
    'Dorsal ancho',
    'FUERZA',
    'Sentado en la polea alta, agarrá la barra más ancha que los hombros y tirá hacia la parte alta del pecho llevando los codos hacia abajo. Subí controlado sin encorvar la espalda.',
  ],
  [
    'Remo con mancuerna',
    'ESPALDA',
    'Dorsal ancho',
    'FUERZA',
    'Con una rodilla y una mano apoyadas en un banco, tirá de la mancuerna hacia la cadera con el codo pegado al cuerpo. Bajá estirando el brazo por completo.',
  ],
  [
    'Remo en polea baja',
    'ESPALDA',
    'Zona media de la espalda',
    'FUERZA',
    'Sentado con las piernas ligeramente flexionadas, tirá del agarre hacia el abdomen juntando los omóplatos. Volvé lento, sin balancear el torso.',
  ],
  [
    'Peso muerto',
    'ESPALDA',
    'Zona lumbar',
    'FUERZA',
    'Con la barra sobre los pies, flexioná cadera y rodillas, agarrala y levantala extendiendo las piernas y la cadera a la vez, con la espalda recta. Bajala por el mismo camino pegada a las piernas.',
  ],
  [
    'Pullover con mancuerna',
    'ESPALDA',
    'Dorsal ancho',
    'FUERZA',
    'Acostado en un banco, sostené una mancuerna con las dos manos sobre el pecho y llevala hacia atrás de la cabeza con los brazos casi estirados. Volvé a la posición inicial.',
  ],

  [
    'Peso muerto rumano',
    'PIERNAS',
    'Isquiotibiales',
    'FUERZA',
    'De pie con la barra al frente, empujá la cadera hacia atrás con las rodillas apenas flexionadas hasta sentir el estiramiento atrás del muslo. Subí apretando los glúteos.',
  ],
  [
    'Estocadas caminando',
    'PIERNAS',
    'Cuádriceps y glúteos',
    'FUERZA',
    'Dá un paso largo y bajá hasta que las dos rodillas queden a 90 grados. Empujá con la pierna de adelante y avanzá con la otra, alternando.',
  ],
  [
    'Extensión de cuádriceps',
    'PIERNAS',
    'Cuádriceps',
    'FUERZA',
    'Sentado en la máquina, estirá las rodillas hasta extender las piernas y bajá lento sin soltar el peso de golpe.',
  ],
  [
    'Curl femoral acostado',
    'PIERNAS',
    'Isquiotibiales',
    'FUERZA',
    'Boca abajo en la máquina, flexioná las rodillas llevando los talones hacia los glúteos. Bajá controlado.',
  ],
  [
    'Elevación de talones',
    'PIERNAS',
    'Gemelos',
    'FUERZA',
    'De pie con la punta de los pies sobre un escalón, subí lo más alto posible sobre los dedos y bajá hasta sentir el estiramiento en la pantorrilla.',
  ],

  [
    'Elevaciones laterales',
    'HOMBROS',
    'Deltoides lateral',
    'FUERZA',
    'De pie con una mancuerna en cada mano, subí los brazos hacia los costados hasta la altura de los hombros con los codos levemente flexionados. Bajá lento.',
  ],
  [
    'Elevaciones frontales',
    'HOMBROS',
    'Deltoides anterior',
    'FUERZA',
    'Con las mancuernas al frente de los muslos, subí un brazo estirado hasta la altura del hombro y bajá. Alterná los brazos sin balancear el cuerpo.',
  ],
  [
    'Pájaros con mancuernas',
    'HOMBROS',
    'Deltoides posterior',
    'FUERZA',
    'Inclinado hacia adelante con la espalda recta, abrí los brazos hacia los costados como alas hasta la altura de la espalda. Volvé controlado.',
  ],
  [
    'Press Arnold',
    'HOMBROS',
    'Deltoides',
    'FUERZA',
    'Sentado, empezá con las mancuernas frente al pecho y las palmas hacia vos; empujá hacia arriba girando las palmas hacia adelante. Bajá invirtiendo el giro.',
  ],

  [
    'Curl martillo',
    'BRAZOS',
    'Bíceps y antebrazo',
    'FUERZA',
    'De pie con las mancuernas y las palmas enfrentadas, flexioná los codos sin girar las muñecas. Bajá lento.',
  ],
  [
    'Curl con barra Z',
    'BRAZOS',
    'Bíceps',
    'FUERZA',
    'Con la barra Z agarrada por las curvas, flexioná los codos pegados al cuerpo hasta subir la barra al pecho. Bajá sin soltarla de golpe.',
  ],
  [
    'Extensión de tríceps en polea',
    'BRAZOS',
    'Tríceps',
    'FUERZA',
    'Frente a la polea alta, con los codos pegados a las costillas, estirá los brazos hacia abajo hasta extenderlos y volvé hasta los 90 grados.',
  ],
  [
    'Press francés',
    'BRAZOS',
    'Tríceps',
    'FUERZA',
    'Acostado con la barra Z sobre el pecho y los brazos estirados, flexioná solo los codos para bajarla hacia la frente y volvé a estirar.',
  ],
  [
    'Fondos en banco',
    'BRAZOS',
    'Tríceps',
    'FUERZA',
    'Con las manos apoyadas en un banco detrás tuyo y las piernas estiradas, bajá flexionando los codos hasta 90 grados y empujá para subir.',
  ],

  [
    'Abdominales crunch',
    'ZONA_MEDIA',
    'Abdomen',
    'FUERZA',
    'Acostado con las rodillas flexionadas, subí los hombros del piso contrayendo el abdomen sin tirar del cuello. Bajá lento.',
  ],
  [
    'Elevación de piernas',
    'ZONA_MEDIA',
    'Abdomen inferior',
    'FUERZA',
    'Acostado boca arriba con las manos bajo la cadera, subí las piernas estiradas hasta la vertical y bajá sin tocar el piso, con la zona lumbar apoyada.',
  ],
  [
    'Plancha lateral',
    'ZONA_MEDIA',
    'Oblicuos',
    'FUERZA',
    'Apoyado sobre un antebrazo y el borde del pie, subí la cadera hasta formar una línea recta y sostené la posición respirando normal.',
  ],
  [
    'Superman',
    'ZONA_MEDIA',
    'Zona lumbar',
    'FUERZA',
    'Boca abajo con los brazos estirados al frente, elevá a la vez brazos y piernas, sostené un segundo y bajá con control.',
  ],

  [
    'Bicicleta fija',
    'PIERNAS',
    null,
    'AEROBICO',
    'Pedaleá a ritmo constante con la espalda recta y la resistencia que te permita hablar sin ahogarte.',
  ],
  [
    'Remo ergómetro',
    'ESPALDA',
    null,
    'AEROBICO',
    'Empujá con las piernas, inclinate hacia atrás y tirá del agarre hacia el abdomen; volvé en el orden inverso. Mantené un ritmo parejo.',
  ],
  [
    'Elíptico',
    'PIERNAS',
    null,
    'AEROBICO',
    'De pie sobre los pedales, avanzá con un movimiento fluido llevando brazos y piernas a la vez. Mantené el torso erguido.',
  ],
  [
    'Saltar la soga',
    'PIERNAS',
    null,
    'AEROBICO',
    'Saltá apenas despegando los pies del piso y girá la soga con las muñecas, no con los brazos. Aterrizá suave sobre la parte delantera del pie.',
  ],
];

const admin = (
  await call('/auth/login', {
    method: 'POST',
    body: {
      email: process.env.ADMIN_EMAIL ?? 'admin@gym.com',
      password: process.env.ADMIN_PASSWORD ?? 'CambiarEsta123',
    },
  })
).accessToken;

const existentes = new Set(
  (await call('/exercises', { token: admin })).map((e) => e.nombre),
);
let nuevos = 0;
for (const [
  nombre,
  grupoMuscular,
  subgrupoMuscular,
  tipo,
  descripcion,
] of EJERCICIOS) {
  if (existentes.has(nombre)) continue;
  await call('/exercises', {
    method: 'POST',
    token: admin,
    body: {
      nombre,
      grupoMuscular,
      tipo,
      descripcion,
      ...(subgrupoMuscular && { subgrupoMuscular }),
    },
  });
  nuevos++;
}
console.log(
  nuevos
    ? `Se cargaron ${nuevos} ejercicios nuevos.`
    : 'El catálogo ya tenía todos estos ejercicios. No se hizo nada.',
);
