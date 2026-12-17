import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
const uploads = mkdtempSync(join(tmpdir(), 'traintrack-uploads-'));
process.env.UPLOADS_DIR = uploads;

const { AppModule } = await import('../src/app.module.js');
const { setupApp } = await import('../src/setup-app.js');

// PNG real de 1x1 píxel.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

describe('Multimedia de ejercicios (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let cliente: string;
  const unique = Date.now();
  const http = () => request(app.getHttpServer());
  const base = (nombre: string) => ({
    nombre: `${nombre} ${unique}`,
    descripcion: 'Descripción de prueba',
    grupoMuscular: 'PECHO',
    tipo: 'FUERZA',
  });
  const subir = (buffer: Buffer, filename: string, token = admin) =>
    http()
      .post('/exercises/media')
      .auth(token, { type: 'bearer' })
      .attach('archivo', buffer, filename);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    const login = await http()
      .post('/auth/login')
      .send({ email: 'admin@gym.com', password: 'AdminPruebas123' })
      .expect(200);
    admin = login.body.accessToken;
    const registro = await http()
      .post('/auth/register')
      .send({
        nombre: 'Cliente Media',
        email: `media${unique}@gym.com`,
        password: 'Segura1234',
        fechaNacimiento: '2000-05-10',
        alturaCm: 170,
      })
      .expect(201);
    cliente = registro.body.accessToken;
  });

  afterAll(async () => {
    await app?.close();
    rmSync(uploads, { recursive: true, force: true });
  });

  it('sube una imagen y la sirve sin autenticación con cabeceras seguras', async () => {
    const { body } = await subir(PNG, 'press.png').expect(201);
    expect(body.mediaTipo).toBe('IMAGEN');
    expect(body.mediaUrl).toMatch(/^\/uploads\/exercises\/[0-9a-f-]{36}\.png$/);

    const res = await http().get(body.mediaUrl).expect(200);
    expect(res.headers['content-type']).toContain('image/png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('decide el formato por el contenido, no por el nombre', async () => {
    await subir(
      Buffer.from('<html><script>alert(1)</script></html>'),
      'truco.png',
    ).expect(400);
    await subir(
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      'dibujo.svg',
    ).expect(400);
    await http()
      .post('/exercises/media')
      .auth(admin, { type: 'bearer' })
      .expect(400);
  });

  it('rechaza archivos de más de 20 MB', async () => {
    const grande = Buffer.concat([PNG, Buffer.alloc(21 * 1024 * 1024)]);
    await subir(grande, 'enorme.png').expect(413);
  });

  it('solo el administrador puede subir', async () => {
    await http()
      .post('/exercises/media')
      .attach('archivo', PNG, 'a.png')
      .expect(401);
    await subir(PNG, 'a.png', cliente).expect(403);
  });

  it('crea un ejercicio con archivo subido, con enlace de YouTube y sin multimedia', async () => {
    const { body: archivo } = await subir(PNG, 'a.png').expect(201);

    const conArchivo = await http()
      .post('/exercises')
      .auth(admin, { type: 'bearer' })
      .send({ ...base('Con archivo'), mediaUrl: archivo.mediaUrl })
      .expect(201);
    expect(conArchivo.body.mediaTipo).toBe('IMAGEN');

    const conYoutube = await http()
      .post('/exercises')
      .auth(admin, { type: 'bearer' })
      .send({
        ...base('Con YouTube'),
        mediaUrl: 'https://youtu.be/dQw4w9WgXcQ',
      })
      .expect(201);
    expect(conYoutube.body.mediaTipo).toBe('YOUTUBE');

    const sin = await http()
      .post('/exercises')
      .auth(admin, { type: 'bearer' })
      .send(base('Sin media'))
      .expect(201);
    expect(sin.body.mediaUrl).toBeNull();
  });

  it('rechaza enlaces inseguros o archivos que no existen', async () => {
    for (const mediaUrl of [
      'http://sitio.com/a.jpg',
      'https://sitio.com/pagina.html',
      'javascript:alert(1)',
      '/uploads/exercises/00000000-0000-0000-0000-000000000000.png',
      '/uploads/exercises/../../etc/passwd',
    ]) {
      await http()
        .post('/exercises')
        .auth(admin, { type: 'bearer' })
        .send({ ...base('Mala media'), mediaUrl })
        .expect(400);
    }
  });

  it('agrega, cambia y quita el recurso de un ejercicio existente', async () => {
    const { body: ejercicio } = await http()
      .post('/exercises')
      .auth(admin, { type: 'bearer' })
      .send(base('Existente'))
      .expect(201);
    const url = `/exercises/${ejercicio.id}/media`;

    const agregado = await http()
      .patch(url)
      .auth(admin, { type: 'bearer' })
      .send({ mediaUrl: 'https://sitio.com/press.gif' })
      .expect(200);
    expect(agregado.body).toMatchObject({
      mediaTipo: 'IMAGEN',
      mediaUrl: 'https://sitio.com/press.gif',
    });

    const quitado = await http()
      .patch(url)
      .auth(admin, { type: 'bearer' })
      .send({ mediaUrl: null })
      .expect(200);
    expect(quitado.body.mediaUrl).toBeNull();

    await http()
      .patch('/exercises/123e4567-e89b-12d3-a456-426614174000/media')
      .auth(admin, { type: 'bearer' })
      .send({ mediaUrl: null })
      .expect(404);
    await http()
      .patch(url)
      .auth(cliente, { type: 'bearer' })
      .send({ mediaUrl: null })
      .expect(403);
  });
});
