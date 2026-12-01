import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  ExerciseType,
  MuscleGroup,
  Role,
} from '../src/common/enums/index.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { JwtStrategy } from '../src/modules/auth/strategies/jwt.strategy.js';
import { Exercise } from '../src/modules/exercises/entities/exercise.entity.js';
import { ExercisesController } from '../src/modules/exercises/exercises.controller.js';
import { ExercisesService } from '../src/modules/exercises/exercises.service.js';
import { User } from '../src/modules/users/entities/user.entity.js';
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

function createInMemoryExerciseRepository() {
  const store: Exercise[] = [];

  return {
    store,
    async findOne(options: { where: Partial<Exercise> }): Promise<Exercise | null> {
      const { where } = options;
      return (
        store.find((e) => {
          if (where.id !== undefined && e.id !== where.id) return false;
          return true;
        }) ?? null
      );
    },
    async find(options?: {
      where?: Partial<Exercise>;
      order?: Partial<Record<keyof Exercise, 'ASC' | 'DESC'>>;
    }): Promise<Exercise[]> {
      const where = options?.where ?? {};
      const filtered = store.filter((e) => {
        if (
          where.grupoMuscular !== undefined &&
          e.grupoMuscular !== where.grupoMuscular
        ) {
          return false;
        }
        if (where.tipo !== undefined && e.tipo !== where.tipo) {
          return false;
        }
        return true;
      });

      if (options?.order?.nombre === 'ASC') {
        return [...filtered].sort((a, b) => a.nombre.localeCompare(b.nombre));
      }

      return filtered;
    },
    create(data: Partial<Exercise>): Exercise {
      return {
        id: randomUUID(),
        descripcion: null,
        subgrupoMuscular: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        routineExercises: [],
        ...data,
      } as Exercise;
    },
    async save(exercise: Exercise): Promise<Exercise> {
      const idx = store.findIndex((e) => e.id === exercise.id);
      if (idx >= 0) {
        exercise.updatedAt = new Date();
        store[idx] = exercise;
      } else {
        store.push(exercise);
      }
      return exercise;
    },
  };
}

describe('Exercises Catalog (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let clientToken: string;
  let createdBenchPressId: string;

  beforeAll(async () => {
    const userRepo = createInMemoryUserRepository();
    const exerciseRepo = createInMemoryExerciseRepository();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              JWT_SECRET: 'test_secret_key_for_exercises_e2e',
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
      controllers: [AuthController, ExercisesController],
      providers: [
        UsersService,
        AuthService,
        ExercisesService,
        JwtStrategy,
        {
          provide: getRepositoryToken(User),
          useValue: userRepo,
        },
        {
          provide: getRepositoryToken(Exercise),
          useValue: exerciseRepo,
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

    // Login como ADMIN seeded
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@gimnasio.com',
        password: 'AdminPassword123!',
      })
      .expect(200);
    adminToken = adminLogin.body.accessToken as string;

    // Registro y login como CLIENTE
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        nombre: 'Alumno Test',
        email: 'alumno@example.com',
        password: 'Password123!',
        fechaNacimiento: '1995-08-10',
        alturaCm: 175,
      })
      .expect(201);

    const clientLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'alumno@example.com',
        password: 'Password123!',
      })
      .expect(200);
    clientToken = clientLogin.body.accessToken as string;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('bloquea peticiones sin token con código 401', async () => {
    await request(app.getHttpServer()).get('/exercises').expect(401);
    await request(app.getHttpServer())
      .post('/exercises')
      .send({
        nombre: 'Press Banca',
        grupoMuscular: MuscleGroup.PECHO,
        tipo: ExerciseType.FUERZA,
      })
      .expect(401);
    await request(app.getHttpServer())
      .patch(`/exercises/${randomUUID()}`)
      .send({ nombre: 'Nuevo' })
      .expect(401);
  });

  it('permite al ADMIN crear ejercicios de FUERZA y AEROBICO (201)', async () => {
    const resFuerza = await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'Press Banca Plano',
        descripcion: 'Con barra olímpica en banco plano',
        grupoMuscular: MuscleGroup.PECHO,
        subgrupoMuscular: 'Pectoral mayor',
        tipo: ExerciseType.FUERZA,
      })
      .expect(201);

    expect(resFuerza.body.id).toBeDefined();
    expect(resFuerza.body.nombre).toBe('Press Banca Plano');
    expect(resFuerza.body.grupoMuscular).toBe(MuscleGroup.PECHO);
    expect(resFuerza.body.subgrupoMuscular).toBe('Pectoral mayor');
    expect(resFuerza.body.tipo).toBe(ExerciseType.FUERZA);
    createdBenchPressId = resFuerza.body.id as string;

    const resAerobico = await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'Plancha Abdominal',
        grupoMuscular: MuscleGroup.ZONA_MEDIA,
        tipo: ExerciseType.AEROBICO,
      })
      .expect(201);

    expect(resAerobico.body.id).toBeDefined();
    expect(resAerobico.body.descripcion).toBeNull();
    expect(resAerobico.body.subgrupoMuscular).toBeNull();
    expect(resAerobico.body.tipo).toBe(ExerciseType.AEROBICO);

    await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'Aperturas con Mancuernas',
        grupoMuscular: MuscleGroup.PECHO,
        tipo: ExerciseType.FUERZA,
      })
      .expect(201);
  });

  it('rechaza creación con payload inválido (400)', async () => {
    // Falta nombre
    await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        grupoMuscular: MuscleGroup.ESPALDA,
        tipo: ExerciseType.FUERZA,
      })
      .expect(400);

    // Enum grupoMuscular inválido
    await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'Ejercicio Inválido',
        grupoMuscular: 'HOMBROS_INVALIDO',
        tipo: ExerciseType.FUERZA,
      })
      .expect(400);

    // Enum tipo inválido
    await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'Ejercicio Inválido',
        grupoMuscular: MuscleGroup.ESPALDA,
        tipo: 'MIXTO',
      })
      .expect(400);
  });

  it('bloquea al CLIENTE al intentar crear o modificar ejercicios (403)', async () => {
    await request(app.getHttpServer())
      .post('/exercises')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        nombre: 'Remo con Barra',
        grupoMuscular: MuscleGroup.ESPALDA,
        tipo: ExerciseType.FUERZA,
      })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/exercises/${createdBenchPressId}`)
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ nombre: 'Intento Cliente' })
      .expect(403);
  });

  it('permite listar todo el catálogo tanto a ADMIN como a CLIENTE', async () => {
    const adminList = await request(app.getHttpServer())
      .get('/exercises')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(adminList.body)).toBe(true);
    expect(adminList.body).toHaveLength(3);

    const clientList = await request(app.getHttpServer())
      .get('/exercises')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    expect(clientList.body).toHaveLength(3);
  });

  it('filtra correctamente por grupoMuscular, por tipo y combinados, y rechaza filtros inválidos (400)', async () => {
    const byMuscle = await request(app.getHttpServer())
      .get('/exercises')
      .query({ grupoMuscular: MuscleGroup.PECHO })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(byMuscle.body).toHaveLength(2);
    expect(
      byMuscle.body.every(
        (e: { grupoMuscular: MuscleGroup }) =>
          e.grupoMuscular === MuscleGroup.PECHO,
      ),
    ).toBe(true);

    const byType = await request(app.getHttpServer())
      .get('/exercises')
      .query({ tipo: ExerciseType.AEROBICO })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(byType.body).toHaveLength(1);
    expect(byType.body[0].nombre).toBe('Plancha Abdominal');

    const combined = await request(app.getHttpServer())
      .get('/exercises')
      .query({
        grupoMuscular: MuscleGroup.ZONA_MEDIA,
        tipo: ExerciseType.AEROBICO,
      })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(combined.body).toHaveLength(1);
    expect(combined.body[0].nombre).toBe('Plancha Abdominal');

    // Filtro con enum inválido
    await request(app.getHttpServer())
      .get('/exercises')
      .query({ grupoMuscular: 'INVALIDO' })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });

  it('permite al ADMIN modificar un ejercicio (200) y retorna 404/400 en casos inválidos', async () => {
    const updated = await request(app.getHttpServer())
      .patch(`/exercises/${createdBenchPressId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        descripcion: 'Actualizado: agarre ancho con barra',
      })
      .expect(200);

    expect(updated.body.nombre).toBe('Press Banca Plano');
    expect(updated.body.descripcion).toBe(
      'Actualizado: agarre ancho con barra',
    );

    await request(app.getHttpServer())
      .patch(`/exercises/${randomUUID()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nombre: 'Inexistente' })
      .expect(404);

    await request(app.getHttpServer())
      .patch('/exercises/no-es-uuid')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nombre: 'Invalido' })
      .expect(400);
  });

  it('permite obtener un ejercicio por id (200) y retorna 404 si no existe', async () => {
    const res = await request(app.getHttpServer())
      .get(`/exercises/${createdBenchPressId}`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    expect(res.body.id).toBe(createdBenchPressId);
    expect(res.body.nombre).toBe('Press Banca Plano');

    await request(app.getHttpServer())
      .get(`/exercises/${randomUUID()}`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(404);
  });
});
