// Carga datos de ejemplo para la demostración: ejercicios, dos clientes, sus rutinas
// y varias semanas de entrenamientos y mediciones de peso.
// Uso (con el backend y MySQL en marcha):  npm run seed
import { config } from 'dotenv';
import pg from 'pg';

config();
const API =
  process.env.SEED_API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
const PASSWORD = 'Demo12345';

const iso = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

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

// Misma lógica que src/database-config.ts: DATABASE_URL o variables por separado, y SSL opcional.
function dbConfig() {
  const url = process.env.DATABASE_URL
    ? new URL(process.env.DATABASE_URL)
    : null;
  const config = url
    ? {
        host: url.hostname,
        port: Number(url.port || 5432),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: decodeURIComponent(url.pathname.slice(1)),
      }
    : {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        user: process.env.DB_USER ?? 'postgres',
        password: process.env.DB_PASSWORD ?? '',
        database: process.env.DB_NAME ?? 'gym_db',
      };
  if (url && process.env.DB_NAME) config.database = process.env.DB_NAME;
  if (process.env.DB_SSL === 'true') {
    const ca = process.env.DB_SSL_CA?.replace(/\\n/g, '\n');
    config.ssl = {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(ca && { ca }),
    };
  }
  return config;
}

const db = new pg.Client(dbConfig());
await db.connect();

try {
  const admin = (
    await call('/auth/login', {
      method: 'POST',
      body: {
        email: process.env.ADMIN_EMAIL ?? 'admin@gym.com',
        password: process.env.ADMIN_PASSWORD ?? 'CambiarEsta123',
      },
    })
  ).accessToken;

  const { rowCount: yaCargado } = await db.query(
    "SELECT id FROM users WHERE email = 'ana@gym.com'",
  );
  if (yaCargado) {
    console.log('Los datos de ejemplo ya están cargados. No se hizo nada.');
    process.exit(0);
  }

  // --- Catálogo ---
  const catalog = {};
  const exercise = async (
    nombre,
    grupoMuscular,
    tipo = 'FUERZA',
    descripcion = '',
  ) => {
    const { id } = await call('/exercises', {
      method: 'POST',
      token: admin,
      body: {
        nombre,
        grupoMuscular,
        tipo,
        descripcion:
          descripcion ||
          `${nombre}: movimiento controlado, sin perder la técnica.`,
      },
    });
    catalog[nombre] = id;
    return id;
  };
  await exercise('Press de banca', 'PECHO');
  await exercise('Aperturas con mancuernas', 'PECHO');
  await exercise('Remo con barra', 'ESPALDA');
  await exercise('Dominadas', 'ESPALDA');
  await exercise('Sentadilla', 'PIERNAS');
  await exercise('Prensa', 'PIERNAS');
  await exercise('Press militar', 'HOMBROS');
  await exercise('Curl de bíceps', 'BRAZOS');
  await exercise('Plancha', 'ZONA_MEDIA');
  await exercise(
    'Cinta',
    'PIERNAS',
    'AEROBICO',
    'Trote continuo a ritmo cómodo.',
  );

  const register = async (nombre, email, alturaCm, fechaNacimiento) => {
    const { accessToken, user } = await call('/auth/register', {
      method: 'POST',
      body: { nombre, email, password: PASSWORD, fechaNacimiento, alturaCm },
    });
    return { token: accessToken, id: user.id };
  };

  const strength = (
    name,
    destacado,
    series,
    reps,
    kg,
    intensidad = 'MODERADA',
  ) => ({
    exerciseId: catalog[name],
    series,
    repeticiones: reps,
    pesoSugeridoKg: kg,
    intensidad,
    esDestacado: destacado,
  });

  /** Crea la rutina con inicio hoy (así se puede entrenar) y luego la desplaza al pasado. */
  const routine = async (client, body) => {
    const created = await call('/routines', {
      method: 'POST',
      token: admin,
      body: {
        clienteId: client.id,
        fechaInicio: iso(0),
        fechaFin: iso(30),
        ...body,
      },
    });
    return created;
  };

  /**
   * La API solo registra series de hoy. Para tener historial se cargan todas las series de
   * un día de rutina y después se mueve su sesión a la fecha pasada (una vez por sesión).
   * `work`: lista de [routineExerciseId, series].
   */
  const trainDay = async (client, work, offset) => {
    let sessionId;
    for (const [routineExerciseId, sets] of work) {
      for (const [i, data] of sets.entries()) {
        ({
          session: { id: sessionId },
        } = await call('/workouts/sets', {
          method: 'POST',
          token: client.token,
          body: { routineExerciseId, numeroSerie: i + 1, ...data },
        }));
      }
    }
    await db.query('UPDATE workout_sessions SET fecha = $1 WHERE id = $2', [
      iso(offset),
      sessionId,
    ]);
  };

  const weigh = async (client, pesoKg, offset) => {
    const { id } = await call('/imc', {
      method: 'POST',
      token: client.token,
      body: { pesoKg },
    });
    await db.query(
      'UPDATE imc_records SET "fechaRegistro" = $1 WHERE id = $2',
      [iso(offset), id],
    );
  };

  // --- Ana: fuerza, 3 semanas y media de historial ---
  const ana = await register('Ana Pérez', 'ana@gym.com', 168, '1998-05-10');
  const anaRoutine = await routine(ana, {
    objetivoTipo: 'FUERZA',
    imcObjetivo: 22.5,
    objetivoDescripcion: 'Ganar fuerza en pecho y espalda.',
    dias: [
      {
        gruposMusculares: ['PECHO'],
        ejercicios: [
          strength('Press de banca', true, 3, 8, 60, 'SERIA'),
          strength('Aperturas con mancuernas', true, 3, 10, 12.5),
          {
            exerciseId: catalog['Cinta'],
            series: 1,
            tiempoSegundos: 600,
            descansoSegundos: 60,
            esDestacado: false,
          },
        ],
      },
      {
        gruposMusculares: ['ESPALDA'],
        ejercicios: [
          strength('Remo con barra', true, 3, 8, 40),
          strength('Dominadas', true, 3, 6, 0),
        ],
      },
      {
        gruposMusculares: ['PIERNAS'],
        ejercicios: [
          strength('Sentadilla', true, 3, 8, 50, 'SERIA'),
          strength('Prensa', true, 3, 10, 80),
        ],
      },
    ],
  });
  const [pecho, espalda] = anaRoutine.dias;
  const press = pecho.ejercicios[0];
  const aperturas = pecho.ejercicios[1];
  const remo = espalda.ejercicios[0];
  const pesos = [60, 62.5, 62.5, 65];
  const pesosCorporales = [74, 73.2, 72.6, 71.5];
  for (let week = 0; week < 4; week++) {
    const offset = -21 + 7 * week;
    // Entrenan pecho (día 1); en la 2.ª y la 4.ª semana también las aperturas. El día 2
    // se entrena dos días después y en la 2.ª semana queda incompleto.
    const pressSets = [1, 2, 3].map((n) => ({
      pesoRealKg: pesos[week],
      repeticionesReales: 9 - n + (week % 2),
      tipoFallo: week === 3 && n === 3 ? 'FALLO_MUSCULAR' : 'NINGUNO',
    }));
    const work = [[press.id, pressSets]];
    if (week % 2 === 1) {
      work.push([
        aperturas.id,
        Array(3).fill({ pesoRealKg: 12.5, repeticionesReales: 10 }),
      ]);
    }
    await trainDay(ana, work, offset);
    if (week < 3) {
      const remoSets = Array(week === 1 ? 1 : 3).fill({
        pesoRealKg: 40 + week * 2.5,
        repeticionesReales: 8,
      });
      await trainDay(ana, [[remo.id, remoSets]], offset + 2);
    }
    await weigh(ana, pesosCorporales[week], week < 3 ? offset : 0);
  }
  await db.query(
    'UPDATE routines SET "fechaInicio" = $1, "fechaFin" = $2 WHERE id = $3',
    [iso(-21), iso(9), anaRoutine.id],
  );

  // --- Bruno: resistencia, una semana de historial ---
  const bruno = await register(
    'Bruno Gómez',
    'bruno@gym.com',
    180,
    '1985-11-02',
  );
  const brunoRoutine = await routine(bruno, {
    objetivoTipo: 'RESISTENCIA',
    imcObjetivo: 25,
    dias: [
      {
        gruposMusculares: ['PECHO', 'BRAZOS'],
        ejercicios: [
          strength('Press de banca', true, 3, 15, 40, 'TRANQUILA'),
          strength('Curl de bíceps', true, 3, 15, 12, 'TRANQUILA'),
        ],
      },
      {
        gruposMusculares: ['PIERNAS'],
        ejercicios: [
          strength('Sentadilla', true, 3, 15, 40, 'TRANQUILA'),
          strength('Prensa', true, 3, 15, 70, 'TRANQUILA'),
        ],
      },
    ],
  });
  await trainDay(
    bruno,
    [
      [
        brunoRoutine.dias[0].ejercicios[0].id,
        [1, 2, 3].map((n) => ({
          pesoRealKg: 40,
          repeticionesReales: 12 + n,
          tipoFallo: n === 3 ? 'FALLO_TECNICO' : 'NINGUNO',
        })),
      ],
    ],
    -7,
  );
  await weigh(bruno, 92, -7);
  await db.query(
    'UPDATE routines SET "fechaInicio" = $1, "fechaFin" = $2 WHERE id = $3',
    [iso(-7), iso(23), brunoRoutine.id],
  );

  console.log('Datos de ejemplo cargados.');
  console.log(
    `Clientes: ana@gym.com y bruno@gym.com (contraseña ${PASSWORD}).`,
  );
} finally {
  await db.end();
}
