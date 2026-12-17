import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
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

describe('Entrenamiento del cliente (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  const unique = `${Date.now()}w`;
  const http = () => request(app.getHttpServer());
  const bearer = { type: 'bearer' } as const;
  const inDays = (n: number) => {
    const date = new Date();
    date.setDate(date.getDate() + n);
    return localDate(date);
  };

  let fuerza: string[];
  let aerobico: string;

  const newClient = async (name: string) => {
    const { body } = await http()
      .post('/auth/register')
      .send({
        nombre: name,
        email: `${name}${unique}@gym.com`,
        password: 'Segura1234',
        fechaNacimiento: '2000-01-01',
        alturaCm: 175,
      })
      .expect(201);
    return { token: body.accessToken as string, id: body.user.id as string };
  };

  /** Rutina de 2 días; el primero tiene 2 ejercicios de fuerza y un aeróbico. */
  const assign = async (clienteId: string, startsIn = 0) => {
    const strength = (exerciseId: string) => ({
      exerciseId,
      series: 3,
      repeticiones: 10,
      pesoSugeridoKg: 60,
      intensidad: 'MODERADA',
      esDestacado: true,
    });
    const { body } = await http()
      .post('/routines')
      .auth(admin, bearer)
      .send({
        clienteId,
        fechaInicio: inDays(startsIn),
        fechaFin: inDays(startsIn + 30),
        objetivoTipo: 'FUERZA',
        dias: [
          {
            gruposMusculares: ['PECHO'],
            ejercicios: [
              strength(fuerza[0]),
              strength(fuerza[1]),
              {
                exerciseId: aerobico,
                series: 1,
                tiempoSegundos: 600,
                descansoSegundos: 60,
                esDestacado: false,
              },
            ],
          },
          {
            gruposMusculares: ['ESPALDA'],
            ejercicios: [strength(fuerza[2]), strength(fuerza[3])],
          },
        ],
      })
      .expect(201);
    return body;
  };

  const active = (token: string) =>
    http().get('/routines/me/active').auth(token, bearer);
  const today = async (token: string) =>
    (await http().get('/workouts/today').auth(token, bearer).expect(200)).body;
  const register = (token: string, body: object) =>
    http().post('/workouts/sets').auth(token, bearer).send(body);
  const set = (routineExerciseId: string, numeroSerie = 1) => ({
    routineExerciseId,
    numeroSerie,
    pesoRealKg: 60,
    repeticionesReales: 10,
  });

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

    const create = async (grupoMuscular: string, tipo = 'FUERZA') =>
      (
        await http()
          .post('/exercises')
          .auth(admin, bearer)
          .send({
            nombre: `${grupoMuscular} ${unique} ${Math.random()}`,
            descripcion: 'Prueba',
            grupoMuscular,
            tipo,
          })
          .expect(201)
      ).body.id;
    fuerza = [
      await create('PECHO'),
      await create('PECHO'),
      await create('ESPALDA'),
      await create('ESPALDA'),
    ];
    aerobico = await create('PIERNAS', 'AEROBICO');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('las rutas son solo del cliente', async () => {
    await http().get('/routines/me/active').expect(401);
    await http().post('/workouts/sets').send({}).expect(401);
    await active(admin).expect(403);
    await register(admin, {}).expect(403);
    await http().get('/workouts/today').auth(admin, bearer).expect(403);
  });

  it('un cliente sin rutina recibe rutina nula', async () => {
    const { token } = await newClient('sinrutina');
    const { body } = await active(token).expect(200);
    expect(body).toEqual({ rutina: null });
  });

  it('HU-15 y HU-16: ve solo su rutina activa, ordenada y completa', async () => {
    const client = await newClient('consulta');
    await assign(client.id);
    const second = await assign(client.id);
    const { body } = await active(client.token).expect(200);
    expect(body.rutina.id).toBe(second.id);
    expect(body.rutina.dias).toHaveLength(2);
    expect(
      body.rutina.dias[0].ejercicios.map((e: { orden: number }) => e.orden),
    ).toEqual([1, 2, 3]);
    expect(body.rutina.dias[0].ejercicios[0]).toMatchObject({
      series: 3,
      repeticiones: 10,
      pesoSugeridoKg: 60,
      intensidad: 'MODERADA',
      descansoSegundos: 120,
    });
    expect(body.rutina.dias[0].ejercicios[0].exercise.nombre).toContain(
      'PECHO',
    );
  });

  it('HU-17 a HU-19: la primera serie crea la sesión y confirma la asistencia', async () => {
    const client = await newClient('entrena');
    const routine = await assign(client.id);
    const [first, , cardio] = routine.dias[0].ejercicios;
    expect(await today(client.token)).toEqual({
      fecha: inDays(0),
      sessions: [],
    });

    const one = await register(client.token, {
      ...set(first.id),
      pesoRealKg: 62.5,
      tipoFallo: 'FALLO_TECNICO',
    }).expect(201);
    expect(one.body.session).toMatchObject({
      fecha: inDays(0),
      asistenciaConfirmada: true,
    });
    expect(one.body.setLog).toMatchObject({
      pesoRealKg: 62.5,
      repeticionesReales: 10,
      tipoFallo: 'FALLO_TECNICO',
    });

    const two = await register(client.token, set(first.id, 2)).expect(201);
    expect(two.body.session.id).toBe(one.body.session.id);
    expect(two.body.setLog.tipoFallo).toBe('NINGUNO');
    await register(client.token, {
      routineExerciseId: cardio.id,
      numeroSerie: 1,
      tiempoRealSegundos: 580,
    }).expect(201);

    const { sessions } = await today(client.token);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].asistenciaConfirmada).toBe(true);
    expect(sessions[0].setLogs).toHaveLength(3);
  });

  it('reenviar una serie la corrige sin duplicarla', async () => {
    const client = await newClient('corrige');
    const routine = await assign(client.id);
    const { id } = routine.dias[0].ejercicios[0];
    const one = await register(client.token, set(id)).expect(201);
    const fixed = await register(client.token, {
      ...set(id),
      repeticionesReales: 8,
      tipoFallo: 'FALLO_MUSCULAR',
    }).expect(201);
    expect(fixed.body.setLog.id).toBe(one.body.setLog.id);
    const { sessions } = await today(client.token);
    expect(sessions[0].setLogs).toHaveLength(1);
    expect(sessions[0].setLogs[0]).toMatchObject({
      repeticionesReales: 8,
      tipoFallo: 'FALLO_MUSCULAR',
    });
  });

  it('envíos simultáneos dejan una sola sesión y no duplican series', async () => {
    const client = await newClient('doble');
    const routine = await assign(client.id);
    const { id } = routine.dias[0].ejercicios[0];
    const responses = await Promise.all(
      [1, 1, 2, 2, 3, 3].map((n) => register(client.token, set(id, n))),
    );
    expect(responses.map((r) => r.status)).toEqual(Array(6).fill(201));
    const { sessions } = await today(client.token);
    expect(sessions).toHaveLength(1);
    expect(
      sessions[0].setLogs.map((s: { numeroSerie: number }) => s.numeroSerie),
    ).toEqual([1, 2, 3]);
  });

  it('cada día de rutina entrenado tiene su sesión', async () => {
    const client = await newClient('dosdias');
    const routine = await assign(client.id);
    for (const day of routine.dias) {
      await register(client.token, set(day.ejercicios[0].id)).expect(201);
    }
    expect((await today(client.token)).sessions).toHaveLength(2);
  });

  it('rechaza datos inválidos sin crear la sesión', async () => {
    const client = await newClient('invalido');
    const routine = await assign(client.id);
    const { id } = routine.dias[0].ejercicios[0];
    for (const body of [
      { ...set(id), pesoRealKg: -1 },
      { ...set(id), repeticionesReales: 2.5 },
      { ...set(id), tipoFallo: 'OTRO' },
      { ...set(id), clienteId: client.id },
      set(id, 0),
      set(id, 4),
      { routineExerciseId: id, numeroSerie: 1 },
    ]) {
      await register(client.token, body).expect(400);
    }
    expect((await today(client.token)).sessions).toEqual([]);
  });

  it('no permite registrar en rutinas ajenas ni anteriores', async () => {
    const owner = await newClient('duenio');
    const other = await newClient('otro');
    const old = await assign(owner.id);
    const oldId = old.dias[0].ejercicios[0].id;
    await register(other.token, set(oldId)).expect(404);
    await assign(owner.id);
    await register(owner.token, set(oldId)).expect(404);
    expect((await today(owner.token)).sessions).toEqual([]);
  });

  it.each([
    ['todavía no empezó', 3, 'empieza'],
    ['ya venció', -40, 'venció'],
  ])('rechaza si la rutina %s', async (_name, startsIn, message) => {
    const client = await newClient(`vigencia${startsIn}`);
    const routine = await assign(client.id, startsIn);
    const { body } = await register(
      client.token,
      set(routine.dias[0].ejercicios[0].id),
    ).expect(400);
    expect(body.message).toContain(message);
  });

  it('RNF: registrar una serie tarda menos de 300 ms', async () => {
    const client = await newClient('rapido');
    const routine = await assign(client.id);
    const times: number[] = [];
    for (const item of routine.dias[0].ejercicios.slice(0, 2)) {
      for (const n of [1, 2, 3]) {
        const start = performance.now();
        await register(client.token, set(item.id, n)).expect(201);
        times.push(performance.now() - start);
      }
    }
    console.log(
      `POST /workouts/sets: máximo ${Math.max(...times).toFixed(0)} ms`,
    );
    expect(Math.max(...times)).toBeLessThan(300);
  });
});
