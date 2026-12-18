import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

// Usa una base separada para no ensuciar la de desarrollo.
process.env.DB_NAME = process.env.DB_TEST_NAME ?? 'gym_db_test';
// Las pruebas usan siempre la base local de pruebas, nunca una DATABASE_URL del entorno.
delete process.env.DATABASE_URL;
process.env.DB_LOGGING = 'false';
process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
process.env.ADMIN_EMAIL = 'admin@gym.com';
process.env.ADMIN_PASSWORD = 'AdminPruebas123';

const { AppModule } = await import('../src/app.module.js');
const { setupApp } = await import('../src/setup-app.js');

describe('Sprint 1: usuarios y catálogo (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let clienteToken: string;
  const unique = Date.now();
  const cliente = {
    nombre: 'Deportista Prueba',
    email: `deportista${unique}@gym.com`,
    password: 'Segura1234',
    fechaNacimiento: '2000-05-10',
    alturaCm: 175,
  };
  const exercise = {
    nombre: `Press de Banca ${unique}`,
    descripcion: 'Empuje horizontal con barra',
    grupoMuscular: 'PECHO',
    subgrupoMuscular: 'Pectoral mayor',
    tipo: 'FUERZA',
  };
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('HU-13: registra un cliente sin exponer la contraseña', async () => {
    const { body } = await http()
      .post('/auth/register')
      .send(cliente)
      .expect(201);
    expect(body.user.rol).toBe('CLIENTE');
    expect(body.user.password).toBeUndefined();
    clienteToken = body.accessToken;

    const me = await http()
      .get('/auth/me')
      .auth(clienteToken, { type: 'bearer' })
      .expect(200);
    expect(me.body.alturaCm).toBe(175);
    expect(me.body.password).toBeUndefined();
  });

  it('HU-13: rechaza un correo duplicado', () =>
    http().post('/auth/register').send(cliente).expect(409));

  it('HU-13: no permite elegir el rol al registrarse', () =>
    http()
      .post('/auth/register')
      .send({ ...cliente, email: `otro${unique}@gym.com`, rol: 'ADMIN' })
      .expect(400));

  it.each([
    { fechaNacimiento: '2999-01-01' },
    { fechaNacimiento: '2001-02-30' },
    { alturaCm: 20 },
    { password: 'corta' },
  ])('HU-13: rechaza datos inválidos %o', (change) =>
    http()
      .post('/auth/register')
      .send({ ...cliente, email: `x${unique}@gym.com`, ...change })
      .expect(400),
  );

  it('HU-14: inicia sesión como cliente', () =>
    http()
      .post('/auth/login')
      .send({ email: cliente.email, password: cliente.password })
      .expect(200));

  it('HU-01: inicia sesión el administrador y rechaza una clave errónea', async () => {
    const { body } = await http()
      .post('/auth/login')
      .send({ email: 'admin@gym.com', password: 'AdminPruebas123' })
      .expect(200);
    expect(body.user.rol).toBe('ADMIN');
    adminToken = body.accessToken;

    await http()
      .post('/auth/login')
      .send({ email: 'admin@gym.com', password: 'incorrecta' })
      .expect(401);
  });

  it('exige token y rol correcto', async () => {
    await http().get('/exercises').expect(401);
    await http()
      .get('/exercises')
      .auth('falso', { type: 'bearer' })
      .expect(401);
    await http()
      .get('/exercises')
      .auth(clienteToken, { type: 'bearer' })
      .expect(403);
    await http()
      .get('/users/clientes')
      .auth(clienteToken, { type: 'bearer' })
      .expect(403);
  });

  it('HU-02: da de alta un ejercicio, incluido el grupo HOMBROS', async () => {
    for (const data of [
      exercise,
      {
        ...exercise,
        nombre: `Press militar ${unique}`,
        grupoMuscular: 'HOMBROS',
      },
    ]) {
      await http()
        .post('/exercises')
        .auth(adminToken, { type: 'bearer' })
        .send(data)
        .expect(201);
    }
    await http()
      .post('/exercises')
      .auth(adminToken, { type: 'bearer' })
      .send({ ...exercise, grupoMuscular: 'CUELLO' })
      .expect(400);
  });

  it('HU-03: filtra por grupo muscular y tipo', async () => {
    const { body } = await http()
      .get('/exercises?grupoMuscular=HOMBROS&tipo=FUERZA')
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    expect(body.length).toBeGreaterThan(0);
    expect(
      body.every(
        (e: { grupoMuscular: string; tipo: string }) =>
          e.grupoMuscular === 'HOMBROS' && e.tipo === 'FUERZA',
      ),
    ).toBe(true);
  });

  it('lista los clientes para el administrador', async () => {
    const { body } = await http()
      .get('/users/clientes')
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    expect(body.some((u: { email: string }) => u.email === cliente.email)).toBe(
      true,
    );
  });
});
