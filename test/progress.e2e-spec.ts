import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { localDate } from '../src/common/utils/local-date.js';

process.env.DB_NAME = process.env.DB_TEST_NAME ?? 'gym_db_test';
// Las pruebas usan siempre la base local de pruebas, nunca una DATABASE_URL del entorno.
delete process.env.DATABASE_URL;
process.env.DB_LOGGING = 'false';
process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
process.env.ADMIN_EMAIL = 'admin@gym.com';
process.env.ADMIN_PASSWORD = 'AdminPruebas123';

const { AppModule } = await import('../src/app.module.js');
const { setupApp } = await import('../src/setup-app.js');

describe('Asistencias, IMC y progreso (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let exercises: string[];
  const unique = `${Date.now()}p`;
  const http = () => request(app.getHttpServer());
  const bearer = { type: 'bearer' } as const;
  const inDays = (n: number) => {
    const date = new Date();
    date.setDate(date.getDate() + n);
    return localDate(date);
  };

  const newClient = async (name: string, alturaCm = 175) => {
    const { body } = await http()
      .post('/auth/register')
      .send({
        nombre: name,
        email: `${name}${unique}@gym.com`,
        password: 'Segura1234',
        fechaNacimiento: '1996-01-01',
        alturaCm,
      })
      .expect(201);
    return { token: body.accessToken as string, id: body.user.id as string };
  };

  /** Dos días de 2 ejercicios destacados con 2 series cada uno. */
  const assign = async (clienteId: string) => {
    const item = (exerciseId: string) => ({
      exerciseId,
      series: 2,
      repeticiones: 8,
      pesoSugeridoKg: 60,
      intensidad: 'MODERADA',
      esDestacado: true,
    });
    const { body } = await http()
      .post('/routines')
      .auth(admin, bearer)
      .send({
        clienteId,
        fechaInicio: inDays(-14),
        fechaFin: inDays(16),
        objetivoTipo: 'FUERZA',
        imcObjetivo: 23.5,
        dias: [
          {
            gruposMusculares: ['PECHO'],
            ejercicios: [item(exercises[0]), item(exercises[1])],
          },
          {
            gruposMusculares: ['ESPALDA'],
            ejercicios: [item(exercises[2]), item(exercises[3])],
          },
        ],
      })
      .expect(201);
    return body;
  };

  const register = (token: string, body: object) =>
    http().post('/workouts/sets').auth(token, bearer).send(body).expect(201);
  /** La API siempre usa la fecha de hoy; para tener historia se mueve en la base. */
  const moveTo = (sessionId: string, fecha: string) =>
    app
      .get(DataSource)
      .query('UPDATE workout_sessions SET fecha = $1 WHERE id = $2', [
        fecha,
        sessionId,
      ]);
  const attendance = (query: string) =>
    http().get(`/workouts/attendance?${query}`).auth(admin, bearer);
  const weigh = (token: string, pesoKg: unknown) =>
    http().post('/imc').auth(token, bearer).send({ pesoKg });
  const history = async (token: string) =>
    (await http().get('/imc/me').auth(token, bearer).expect(200)).body;
  const progress = async (token: string) =>
    (await http().get('/workouts/progress').auth(token, bearer).expect(200))
      .body;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    admin = (
      await http()
        .post('/auth/login')
        .send({ email: 'admin@gym.com', password: process.env.ADMIN_PASSWORD })
        .expect(200)
    ).body.accessToken;
    exercises = [];
    for (const grupoMuscular of ['PECHO', 'PECHO', 'ESPALDA', 'ESPALDA']) {
      const { body } = await http()
        .post('/exercises')
        .auth(admin, bearer)
        .send({
          nombre: `${grupoMuscular} ${unique} ${exercises.length}`,
          descripcion: 'Prueba',
          grupoMuscular,
          tipo: 'FUERZA',
        })
        .expect(201);
      exercises.push(body.id);
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  it('cada ruta admite solo su rol', async () => {
    const client = await newClient('roles');
    await attendance(`clienteId=${client.id}`).expect(200);
    await http()
      .get(`/workouts/attendance?clienteId=${client.id}`)
      .auth(client.token, bearer)
      .expect(403);
    await weigh(admin, 70).expect(403);
    await http().get('/imc/me').auth(admin, bearer).expect(403);
    await http().get('/workouts/progress').auth(admin, bearer).expect(403);
    await http().get('/imc/me').expect(401);
  });

  it('HU-12: lista fechas y días con asistencia, con las series completadas', async () => {
    const client = await newClient('asiste');
    const routine = await assign(client.id);
    const [dayOne, dayTwo] = routine.dias;
    for (const item of dayOne.ejercicios) {
      for (const numeroSerie of [1, 2]) {
        const { body } = await register(client.token, {
          routineExerciseId: item.id,
          numeroSerie,
          pesoRealKg: 60,
          repeticionesReales: 8,
        });
        await moveTo(body.session.id, inDays(0));
      }
    }
    const { body: partial } = await register(client.token, {
      routineExerciseId: dayTwo.ejercicios[0].id,
      numeroSerie: 1,
      pesoRealKg: 40,
      repeticionesReales: 8,
    });
    await moveTo(partial.session.id, inDays(-7));

    const { body } = await attendance(`clienteId=${client.id}`).expect(200);
    expect(body.resumen).toEqual({
      asistencias: 2,
      entrenamientos: 2,
      completos: 1,
    });
    expect(body.sesiones[0]).toMatchObject({
      fecha: inDays(0),
      diaNumero: 1,
      gruposMusculares: ['PECHO'],
      seriesRegistradas: 4,
      seriesPlanificadas: 4,
      completo: true,
    });
    expect(body.sesiones[1]).toMatchObject({
      fecha: inDays(-7),
      diaNumero: 2,
      seriesRegistradas: 1,
      completo: false,
    });

    const filtered = await attendance(
      `clienteId=${client.id}&desde=${inDays(-1)}`,
    ).expect(200);
    expect(filtered.body.sesiones).toHaveLength(1);
    const old = await attendance(
      `clienteId=${client.id}&hasta=${inDays(-7)}`,
    ).expect(200);
    expect(old.body.sesiones[0].fecha).toBe(inDays(-7));
  });

  it('HU-12: valida el filtro', async () => {
    const client = await newClient('filtro');
    await attendance('clienteId=x').expect(400);
    await attendance(`clienteId=${client.id}&desde=2026-02-30`).expect(400);
    await attendance(
      `clienteId=${client.id}&desde=2026-12-02&hasta=2026-12-01`,
    ).expect(400);
    await attendance('clienteId=00000000-0000-4000-8000-000000000000').expect(
      404,
    );
  });

  it('HU-20 y HU-21: guarda peso, estatura, edad, IMC y clasificación', async () => {
    const client = await newClient('pesa');
    const { body } = await weigh(client.token, 75).expect(201);
    expect(body).toMatchObject({
      pesoKg: 75,
      alturaCm: 175,
      imcCalculado: 24.49,
      clasificacion: 'NORMAL',
      edadAlRegistrar: Number(inDays(0).slice(0, 4)) - 1996,
      fechaRegistro: inDays(0),
    });
  });

  it('la segunda medición del día corrige la primera', async () => {
    const client = await newClient('repesa');
    const responses = await Promise.all(
      [80, 80, 80].map((kg) => weigh(client.token, kg)),
    );
    expect(responses.map((r) => r.status)).toEqual([201, 201, 201]);
    await weigh(client.token, 90).expect(201);
    const { records } = await history(client.token);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      pesoKg: 90,
      imcCalculado: 29.39,
      clasificacion: 'SOBREPESO',
    });
  });

  it('rechaza pesos inválidos sin guardar', async () => {
    const client = await newClient('malpeso', 50);
    for (const value of [undefined, 'setenta', 19, 401, 70.123, 400]) {
      await weigh(client.token, value).expect(400);
    }
    expect((await history(client.token)).records).toEqual([]);
  });

  it('HU-22: historial ordenado con la meta de la rutina activa', async () => {
    const client = await newClient('historial');
    expect(await history(client.token)).toMatchObject({
      records: [],
      rutina: null,
    });
    await assign(client.id);
    const { body } = await weigh(client.token, 80).expect(201);
    await app
      .get(DataSource)
      .query('UPDATE imc_records SET "fechaRegistro" = $1 WHERE id = $2', [
        inDays(-7),
        body.id,
      ]);
    await weigh(client.token, 78).expect(201);
    const data = await history(client.token);
    expect(data.rutina.imcObjetivo).toBe(23.5);
    expect(
      data.records.map((r: { fechaRegistro: string }) => r.fechaRegistro),
    ).toEqual([inDays(-7), inDays(0)]);
  });

  it('HU-23: evolución por sesión de los destacados y objetivo', async () => {
    const client = await newClient('progresa');
    expect(await progress(client.token)).toEqual({
      objetivoTipo: null,
      ejercicios: [],
    });
    const routine = await assign(client.id);
    const { id } = routine.dias[0].ejercicios[0];
    const set = (pesoRealKg: number, tipoFallo = 'NINGUNO') => ({
      routineExerciseId: id,
      numeroSerie: 1,
      pesoRealKg,
      repeticionesReales: 8,
      tipoFallo,
    });
    const first = await register(client.token, set(60));
    await moveTo(first.body.session.id, inDays(-7));

    let data = await progress(client.token);
    expect(data.ejercicios).toHaveLength(4);
    expect(data.ejercicios[0]).toMatchObject({
      pesoInicialKg: 60,
      objetivoCumplido: false,
    });
    expect(data.ejercicios[1].sesiones).toEqual([]);

    await register(client.token, set(65, 'FALLO_MUSCULAR'));
    data = await progress(client.token);
    expect(data.objetivoTipo).toBe('FUERZA');
    expect(data.ejercicios[0].objetivoCumplido).toBe(true);
    expect(
      data.ejercicios[0].sesiones.map(
        (s: { fecha: string; pesoMaxKg: number }) => [s.fecha, s.pesoMaxKg],
      ),
    ).toEqual([
      [inDays(-7), 60],
      [inDays(0), 65],
    ]);
  });
});
