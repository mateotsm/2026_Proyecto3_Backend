import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { Role } from '../src/common/enums/index.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { JwtStrategy } from '../src/modules/auth/strategies/jwt.strategy.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import { UsersController } from '../src/modules/users/users.controller.js';
import { UsersService } from '../src/modules/users/users.service.js';

function createInMemoryUserRepository() {
  const store: User[] = [];

  return {
    store,
    async findOne(options: { where: Partial<User> }): Promise<User | null> {
      const { where } = options;
      return (
        store.find((u) => {
          if (where.email !== undefined && u.email !== where.email) return false;
          if (where.id !== undefined && u.id !== where.id) return false;
          if (where.rol !== undefined && u.rol !== where.rol) return false;
          return true;
        }) ?? null
      );
    },
    async find(options?: { where?: Partial<User> }): Promise<User[]> {
      if (!options?.where) return [...store];
      const { where } = options;
      return store.filter((u) => {
        if (where.rol !== undefined && u.rol !== where.rol) return false;
        return true;
      });
    },
    create(data: Partial<User>): User {
      return {
        id: randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
        imcRecords: [],
        rutinasRecibidas: [],
        rutinasCreadas: [],
        workoutSessions: [],
        ...data,
      } as User;
    },
    async save(user: User): Promise<User> {
      const idx = store.findIndex((u) => u.id === user.id);
      if (idx >= 0) {
        store[idx] = user;
      } else {
        store.push(user);
      }
      return user;
    },
  };
}

describe('Auth & Users (e2e)', () => {
  let app: INestApplication<App>;
  let userRepo: ReturnType<typeof createInMemoryUserRepository>;

  beforeAll(async () => {
    userRepo = createInMemoryUserRepository();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              JWT_SECRET: 'test_secret_key_for_e2e',
              JWT_EXPIRES_IN: '1h',
              ADMIN_EMAIL: 'admin@gimnasio.com',
              ADMIN_PASSWORD: 'AdminPassword123!',
              ADMIN_NAME: 'Profesor Admin',
            }),
          ],
        }),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.registerAsync({
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => ({
            secret: configService.get<string>('JWT_SECRET'),
            signOptions: { expiresIn: '1h' },
          }),
        }),
      ],
      controllers: [AuthController, UsersController],
      providers: [
        UsersService,
        AuthService,
        JwtStrategy,
        {
          provide: getRepositoryToken(User),
          useValue: userRepo,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('inicializa la cuenta maestra ADMIN mediante seed al iniciar el módulo', async () => {
    const admin = userRepo.store.find((u) => u.rol === Role.ADMIN);
    expect(admin).toBeDefined();
    expect(admin?.email).toBe('admin@gimnasio.com');
    expect(admin?.password).not.toBe('AdminPassword123!');
  });

  it('registra un cliente nuevo con sus datos biométricos sin exponer el password', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        nombre: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'Password123!',
        fechaNacimiento: '1998-04-20',
        alturaCm: 178,
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.email).toBe('juan@example.com');
    expect(res.body.rol).toBe(Role.CLIENTE);
    expect(res.body.alturaCm).toBe(178);
    expect(res.body.password).toBeUndefined();
  });

  it('rechaza registro duplicado con código 409', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        nombre: 'Juan Duplicado',
        email: 'juan@example.com',
        password: 'Password123!',
        fechaNacimiento: '1998-04-20',
        alturaCm: 178,
      })
      .expect(409);
  });

  it('rechaza login con contraseña incorrecta (401)', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'juan@example.com',
        password: 'WrongPassword',
      })
      .expect(401);
  });

  it('permite login al cliente, acceso a /auth/profile y bloquea ruta ADMIN con 403', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'juan@example.com',
        password: 'Password123!',
      })
      .expect(200);

    const clientToken = loginRes.body.accessToken as string;
    expect(clientToken).toBeDefined();
    expect(loginRes.body.user.rol).toBe(Role.CLIENTE);

    // Acceso autenticado al perfil propio
    const profileRes = await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    expect(profileRes.body.email).toBe('juan@example.com');
    expect(profileRes.body.password).toBeUndefined();

    // Acceso denegado a ruta exclusiva de ADMIN
    await request(app.getHttpServer())
      .get('/users/clientes')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(403);
  });

  it('bloquea acceso sin token con 401', async () => {
    await request(app.getHttpServer()).get('/auth/profile').expect(401);
    await request(app.getHttpServer()).get('/users/clientes').expect(401);
  });

  it('permite login al ADMIN seeded y consultar listado de clientes', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@gimnasio.com',
        password: 'AdminPassword123!',
      })
      .expect(200);

    const adminToken = loginRes.body.accessToken as string;
    expect(adminToken).toBeDefined();
    expect(loginRes.body.user.rol).toBe(Role.ADMIN);

    const clientesRes = await request(app.getHttpServer())
      .get('/users/clientes')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(clientesRes.body)).toBe(true);
    expect(clientesRes.body.length).toBe(1);
    expect(clientesRes.body[0].email).toBe('juan@example.com');
    expect(clientesRes.body[0].password).toBeUndefined();
  });
});
