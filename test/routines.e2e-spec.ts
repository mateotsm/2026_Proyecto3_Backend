import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

process.env.DB_NAME = process.env.DB_TEST_NAME ?? 'gym_db_test';
// Las pruebas usan siempre la base local de pruebas, nunca una DATABASE_URL del entorno.
delete process.env.DATABASE_URL;
process.env.DB_LOGGING = 'false';
process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
process.env.ADMIN_EMAIL = 'admin@gym.com';
process.env.ADMIN_PASSWORD = 'AdminPruebas123';

const { AppModule } = await import('../src/app.module.js');
const { setupApp } = await import('../src/setup-app.js');

describe('Rutinas (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let clienteToken: string;
  let clienteId: string;
  let pecho: string[];
  let espalda: string[];
  const unique = `${Date.now()}r`;
  const http = () => request(app.getHttpServer());
  const bearer = { type: 'bearer' } as const;

  const day = (group: string, ids: string[], featured = 2) => ({
    gruposMusculares: [group],
    ejercicios: ids.map((exerciseId, i) => ({
      exerciseId,
      series: 4,
      repeticiones: 4,
      pesoSugeridoKg: 80,
      intensidad: 'SERIA',
      esDestacado: i < featured,
    })),
  });
  const routine = (change: object = {}) => ({
    clienteId,
    fechaInicio: '2026-12-01',
    fechaFin: '2026-12-31',
    objetivoTipo: 'FUERZA',
    imcObjetivo: 23.5,
    dias: [day('PECHO', pecho), day('ESPALDA', espalda)],
    ...change,
  });
  const post = (body: object) =>
    http().post('/routines').auth(admin, bearer).send(body);
  const history = async () =>
    (
      await http()
        .get(`/routines?clienteId=${clienteId}`)
        .auth(admin, bearer)
        .expect(200)
    ).body;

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
    const { body } = await http()
      .post('/auth/register')
      .send({
        nombre: 'Cliente Rutina',
        email: `rutina${unique}@gym.com`,
        password: 'Segura1234',
        fechaNacimiento: '2000-01-01',
        alturaCm: 180,
      })
      .expect(201);
    clienteToken = body.accessToken;
    clienteId = body.user.id;

    const create = async (grupoMuscular: string) =>
      (
        await http()
          .post('/exercises')
          .auth(admin, bearer)
          .send({
            nombre: `${grupoMuscular} ${unique} ${Math.random()}`,
            descripcion: 'Prueba',
            grupoMuscular,
            tipo: 'FUERZA',
          })
          .expect(201)
      ).body.id;
    pecho = [
      await create('PECHO'),
      await create('PECHO'),
      await create('PECHO'),
    ];
    espalda = [await create('ESPALDA'), await create('ESPALDA')];
  });

  afterAll(async () => {
    await app?.close();
  });

  it('solo el administrador accede', async () => {
    await http().post('/routines').send({}).expect(401);
    await http()
      .get(`/routines?clienteId=${clienteId}`)
      .auth(clienteToken, bearer)
      .expect(403);
  });

  it.each([
    ['1 día', () => ({ dias: [day('PECHO', pecho)] })],
    ['6 días', () => ({ dias: Array(6).fill(day('PECHO', pecho)) })],
    [
      'grupo repetido',
      () => ({ dias: [day('PECHO', pecho), day('PECHO', pecho)] }),
    ],
    [
      '1 destacado',
      () => ({ dias: [day('PECHO', pecho, 1), day('ESPALDA', espalda)] }),
    ],
    [
      'ejercicio de otro grupo',
      () => ({ dias: [day('PECHO', espalda), day('PIERNAS', pecho)] }),
    ],
    ['vigencia no mensual', () => ({ fechaFin: '2027-03-01' })],
    ['IMC negativo', () => ({ imcObjetivo: -1 })],
  ])('HU-10: rechaza %s sin guardar nada', async (_name, change) => {
    await post(routine(change())).expect(400);
    expect(await history()).toHaveLength(0);
  });

  it('rechaza un cliente inexistente', () =>
    post(routine({ clienteId: '00000000-0000-4000-8000-000000000000' })).expect(
      404,
    ));

  it('HU-04 a HU-09: crea la rutina con orden y descanso automático', async () => {
    const { body } = await post(routine()).expect(201);
    expect(body.activa).toBe(true);
    expect(body.imcObjetivo).toBe(23.5);
    expect(body.fechaInicio).toBe('2026-12-01');
    expect(body.dias.map((d: { diaNumero: number }) => d.diaNumero)).toEqual([
      1, 2,
    ]);
    expect(body.dias[0].gruposMusculares).toEqual(['PECHO']);
    expect(
      body.dias[0].ejercicios.map((e: { orden: number }) => e.orden),
    ).toEqual([1, 2, 3]);
    expect(body.dias[0].ejercicios[0]).toMatchObject({
      descansoSegundos: 180,
      pesoSugeridoKg: 80,
    });
  });

  it('HU-11: la nueva queda activa y la anterior pasa al historial', async () => {
    await post(
      routine({ fechaInicio: '2027-01-01', fechaFin: '2027-01-31' }),
    ).expect(201);
    const list = await history();
    expect(list.map((r: { activa: boolean }) => r.activa)).toEqual([
      true,
      false,
    ]);
    expect(list[0].fechaInicio).toBe('2027-01-01');
    expect(list[1].dias).toHaveLength(2);
  });
});
