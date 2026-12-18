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
  Intensity,
  MuscleGroup,
  ObjectiveType,
  Role,
} from '../src/common/enums/index.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { JwtStrategy } from '../src/modules/auth/strategies/jwt.strategy.js';
import { Exercise } from '../src/modules/exercises/entities/exercise.entity.js';
import { ExercisesController } from '../src/modules/exercises/exercises.controller.js';
import { ExercisesService } from '../src/modules/exercises/exercises.service.js';
import { RoutineDay } from '../src/modules/routines/entities/routine-day.entity.js';
import { RoutineExercise } from '../src/modules/routines/entities/routine-exercise.entity.js';
import { Routine } from '../src/modules/routines/entities/routine.entity.js';
import { RoutinesController } from '../src/modules/routines/routines.controller.js';
import { RoutinesService } from '../src/modules/routines/routines.service.js';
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
      where?: {
        id?: string | { value: string[] };
        grupoMuscular?: MuscleGroup;
        tipo?: ExerciseType;
      };
      order?: Partial<Record<keyof Exercise, 'ASC' | 'DESC'>>;
    }): Promise<Exercise[]> {
      const where = options?.where ?? {};
      const filtered = store.filter((e) => {
        if (where.id !== undefined) {
          if (typeof where.id === 'string') {
            if (e.id !== where.id) return false;
          } else if (
            typeof where.id === 'object' &&
            'value' in where.id &&
            Array.isArray(where.id.value)
          ) {
            if (!where.id.value.includes(e.id)) return false;
          }
        }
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

type RoutineRelationsOption =
  | string[]
  | { dias?: { ejercicios?: { exercise?: boolean } } };

function createInMemoryRoutineRepository(
  exerciseRepo: ReturnType<typeof createInMemoryExerciseRepository>,
) {
  const store: Routine[] = [];
  let seq = 0;

  function hydrate(
    routine: Routine,
    relations?: RoutineRelationsOption,
  ): Routine {
    const includeExercise = Array.isArray(relations)
      ? relations.includes('dias.ejercicios.exercise')
      : Boolean(relations?.dias?.ejercicios?.exercise);
    return {
      ...routine,
      dias: (routine.dias ?? []).map((day) => ({
        ...day,
        ejercicios: (day.ejercicios ?? []).map((re) => ({
          ...re,
          ...(includeExercise
            ? {
                exercise: exerciseRepo.store.find((e) => e.id === re.exerciseId),
              }
            : {}),
        })),
      })),
    } as Routine;
  }

  function assignIds(routine: Routine): Routine {
    if (!routine.id) {
      routine.id = randomUUID();
    }
    if (!routine.createdAt) {
      routine.createdAt = new Date(Date.now() + seq++);
    }
    routine.updatedAt = new Date();

    routine.dias = (routine.dias ?? []).map((day: RoutineDay) => {
      if (!day.id) {
        day.id = randomUUID();
      }
      day.routineId = routine.id;
      day.ejercicios = (day.ejercicios ?? []).map((re: RoutineExercise) => {
        if (!re.id) {
          re.id = randomUUID();
        }
        re.routineDayId = day.id;
        return re;
      });
      return day;
    });

    return routine;
  }

  return {
    store,
    create(data: Partial<Routine>): Routine {
      return {
        id: '',
        activa: true,
        objetivoDescripcion: null,
        imcObjetivo: null,
        dias: [],
        ...data,
      } as Routine;
    },
    async save(entityOrEntities: Routine | Routine[]): Promise<Routine | Routine[]> {
      if (Array.isArray(entityOrEntities)) {
        return Promise.all(
          entityOrEntities.map((item) => this.save(item) as Promise<Routine>),
        );
      }
      const routine = assignIds(entityOrEntities);
      const idx = store.findIndex((r) => r.id === routine.id);
      if (idx >= 0) {
        store[idx] = routine;
      } else {
        store.push(routine);
      }
      return hydrate(routine);
    },
    async findOne(options: {
      where: Partial<Routine>;
      relations?: RoutineRelationsOption;
    }): Promise<Routine | null> {
      const { where, relations } = options;
      const match = store.find((r) => {
        if (where.id !== undefined && r.id !== where.id) return false;
        if (where.clienteId !== undefined && r.clienteId !== where.clienteId)
          return false;
        if (where.activa !== undefined && r.activa !== where.activa)
          return false;
        return true;
      });
      return match ? hydrate(match, relations) : null;
    },
    async find(options?: {
      where?: Partial<Routine>;
      relations?: RoutineRelationsOption;
      order?: Partial<Record<keyof Routine, 'ASC' | 'DESC'>>;
    }): Promise<Routine[]> {
      const where = options?.where ?? {};
      let result = store.filter((r) => {
        if (where.id !== undefined && r.id !== where.id) return false;
        if (where.clienteId !== undefined && r.clienteId !== where.clienteId)
          return false;
        if (where.activa !== undefined && r.activa !== where.activa)
          return false;
        return true;
      });

      if (options?.order?.createdAt === 'DESC') {
        result = [...result].sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
        );
      }

      return result.map((r) => hydrate(r, options?.relations));
    },
  };
}

describe('Routines & Hard Business Rules (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let client1Token: string;
  let client2Token: string;
  let client1Id: string;
  let exerciseIds: Record<string, string>;

  beforeAll(async () => {
    const userRepo = createInMemoryUserRepository();
    const exerciseRepo = createInMemoryExerciseRepository();
    const routineRepo = createInMemoryRoutineRepository(exerciseRepo);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              JWT_SECRET: 'test_secret_key_for_routines_e2e',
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
      controllers: [AuthController, ExercisesController, RoutinesController],
      providers: [
        UsersService,
        AuthService,
        ExercisesService,
        RoutinesService,
        JwtStrategy,
        {
          provide: getRepositoryToken(User),
          useValue: userRepo,
        },
        {
          provide: getRepositoryToken(Exercise),
          useValue: exerciseRepo,
        },
        {
          provide: getRepositoryToken(Routine),
          useValue: routineRepo,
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

    // Login ADMIN
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@gimnasio.com',
        password: 'AdminPassword123!',
      })
      .expect(200);
    adminToken = adminLogin.body.accessToken as string;

    // Registrar y loguear Cliente 1
    const reg1 = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        nombre: 'Cliente Uno',
        email: 'cliente1@example.com',
        password: 'Password123!',
        fechaNacimiento: '1997-05-10',
        alturaCm: 176,
      })
      .expect(201);
    client1Id = reg1.body.id as string;

    const login1 = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'cliente1@example.com',
        password: 'Password123!',
      })
      .expect(200);
    client1Token = login1.body.accessToken as string;

    // Registrar y loguear Cliente 2
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        nombre: 'Cliente Dos',
        email: 'cliente2@example.com',
        password: 'Password123!',
        fechaNacimiento: '1999-09-20',
        alturaCm: 168,
      })
      .expect(201);

    const login2 = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'cliente2@example.com',
        password: 'Password123!',
      })
      .expect(200);
    client2Token = login2.body.accessToken as string;

    // Crear catálogo base de ejercicios
    const catalogInputs = [
      { key: 'pecho1', nombre: 'Press Banca', grupoMuscular: MuscleGroup.PECHO, tipo: ExerciseType.FUERZA },
      { key: 'pecho2', nombre: 'Press Inclinado', grupoMuscular: MuscleGroup.PECHO, tipo: ExerciseType.FUERZA },
      { key: 'pecho3', nombre: 'Aperturas', grupoMuscular: MuscleGroup.PECHO, tipo: ExerciseType.FUERZA },
      { key: 'espalda1', nombre: 'Dominadas', grupoMuscular: MuscleGroup.ESPALDA, tipo: ExerciseType.FUERZA },
      { key: 'espalda2', nombre: 'Remo con Barra', grupoMuscular: MuscleGroup.ESPALDA, tipo: ExerciseType.FUERZA },
      { key: 'piernas1', nombre: 'Sentadilla', grupoMuscular: MuscleGroup.PIERNAS, tipo: ExerciseType.FUERZA },
      { key: 'piernas2', nombre: 'Prensa', grupoMuscular: MuscleGroup.PIERNAS, tipo: ExerciseType.FUERZA },
    ];

    exerciseIds = {};
    for (const item of catalogInputs) {
      const res = await request(app.getHttpServer())
        .post('/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre: item.nombre,
          grupoMuscular: item.grupoMuscular,
          tipo: item.tipo,
        })
        .expect(201);
      exerciseIds[item.key] = res.body.id as string;
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  function buildValidPayload() {
    return {
      clienteId: client1Id,
      objetivoTipo: ObjectiveType.FUERZA,
      objetivoDescripcion: 'Aumentar fuerza base en compuestos',
      imcObjetivo: 23.5,
      fechaInicio: '2026-12-01',
      fechaFin: '2026-12-31',
      dias: [
        {
          diaNumero: 2,
          grupoMuscular: MuscleGroup.ESPALDA,
          ejercicios: [
            {
              exerciseId: exerciseIds.espalda2,
              orden: 2,
              series: 4,
              repeticiones: 8,
              pesoSugeridoKg: 60,
              intensidad: Intensity.MODERADA,
              esDestacado: true,
            },
            {
              exerciseId: exerciseIds.espalda1,
              orden: 1,
              series: 4,
              repeticiones: 6,
              intensidad: Intensity.SERIA,
              esDestacado: true,
            },
          ],
        },
        {
          diaNumero: 1,
          grupoMuscular: MuscleGroup.PECHO,
          ejercicios: [
            {
              exerciseId: exerciseIds.pecho3,
              orden: 3,
              series: 3,
              repeticiones: 12,
              pesoSugeridoKg: 14,
              intensidad: Intensity.TRANQUILA,
              esDestacado: false,
            },
            {
              exerciseId: exerciseIds.pecho1,
              orden: 1,
              series: 4,
              repeticiones: 5,
              pesoSugeridoKg: 80,
              intensidad: Intensity.SERIA,
              esDestacado: true,
            },
            {
              exerciseId: exerciseIds.pecho2,
              orden: 2,
              series: 4,
              repeticiones: 8,
              pesoSugeridoKg: 60,
              intensidad: Intensity.MODERADA,
              esDestacado: true,
            },
          ],
        },
        {
          diaNumero: 3,
          grupoMuscular: MuscleGroup.PIERNAS,
          ejercicios: [
            {
              exerciseId: exerciseIds.piernas1,
              orden: 1,
              series: 5,
              repeticiones: 4,
              pesoSugeridoKg: 100,
              intensidad: Intensity.SERIA,
              esDestacado: true,
            },
            {
              exerciseId: exerciseIds.piernas2,
              orden: 2,
              series: 4,
              repeticiones: 10,
              pesoSugeridoKg: 140,
              intensidad: Intensity.MODERADA,
              esDestacado: true,
            },
          ],
        },
      ],
    };
  }

  it('bloquea peticiones sin token (401) y acciones exclusivas de ADMIN al CLIENTE (403)', async () => {
    const payload = buildValidPayload();

    await request(app.getHttpServer())
      .post('/routines')
      .send(payload)
      .expect(401);

    await request(app.getHttpServer()).get('/routines/me/active').expect(401);

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${client1Token}`)
      .send(payload)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/routines/client/${client1Id}`)
      .set('Authorization', `Bearer ${client1Token}`)
      .expect(403);
  });

  it('rechaza con 400 si la cantidad de días es menor a 2 o mayor a 5', async () => {
    const oneDayPayload = buildValidPayload();
    oneDayPayload.dias = [oneDayPayload.dias[0]];

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(oneDayPayload)
      .expect(400);

    const sixDaysPayload = buildValidPayload();
    sixDaysPayload.dias = [
      ...sixDaysPayload.dias,
      {
        diaNumero: 4,
        grupoMuscular: MuscleGroup.BRAZOS,
        ejercicios: sixDaysPayload.dias[1].ejercicios,
      },
      {
        diaNumero: 5,
        grupoMuscular: MuscleGroup.ZONA_MEDIA,
        ejercicios: sixDaysPayload.dias[1].ejercicios,
      },
      {
        diaNumero: 6,
        grupoMuscular: MuscleGroup.PECHO,
        ejercicios: sixDaysPayload.dias[1].ejercicios,
      },
    ];

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sixDaysPayload)
      .expect(400);
  });

  it('rechaza con 400 si algún grupo muscular se repite en la misma semana', async () => {
    const payload = buildValidPayload();
    payload.dias[1].grupoMuscular = MuscleGroup.ESPALDA; // igual que dias[0]

    const res = await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(400);

    expect(res.body.message).toContain('grupo muscular');
  });

  it('rechaza con 400 si algún día no tiene exactamente 2 ejercicios destacados', async () => {
    // 1 destacado
    const oneHighlight = buildValidPayload();
    oneHighlight.dias[0].ejercicios[0].esDestacado = false;

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(oneHighlight)
      .expect(400);

    // 3 destacados
    const threeHighlights = buildValidPayload();
    threeHighlights.dias[1].ejercicios[0].esDestacado = true; // los 3 en PECHO quedan destacados

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(threeHighlights)
      .expect(400);
  });

  it('rechaza con 400 si fechaFin <= fechaInicio', async () => {
    const payload = buildValidPayload();
    payload.fechaInicio = '2026-12-31';
    payload.fechaFin = '2026-12-01';

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(400);
  });

  it('rechaza con 400 si algún exerciseId referenciado no existe en el catálogo', async () => {
    const payload = buildValidPayload();
    payload.dias[0].ejercicios[0].exerciseId = randomUUID();

    await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(400);
  });

  let firstRoutineId: string;

  it('permite al ADMIN crear una rutina válida (201) ordenando días/ejercicios y calculando descansos', async () => {
    const payload = buildValidPayload();

    const res = await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.activa).toBe(true);
    expect(res.body.clienteId).toBe(client1Id);
    expect(res.body.dias).toHaveLength(3);

    // Días ordenados: 1, 2, 3
    expect(res.body.dias.map((d: { diaNumero: number }) => d.diaNumero)).toEqual([
      1, 2, 3,
    ]);

    // Día 1 (PECHO) ejercicios ordenados 1, 2, 3 y descansos 180, 120, 60
    const day1Exercises = res.body.dias[0].ejercicios;
    expect(day1Exercises.map((e: { orden: number }) => e.orden)).toEqual([
      1, 2, 3,
    ]);
    expect(
      day1Exercises.map((e: { descansoSegundos: number }) => e.descansoSegundos),
    ).toEqual([180, 120, 60]);

    firstRoutineId = res.body.id as string;
  });

  it('permite al CLIENTE consultar su rutina activa (200) y bloquea a otro CLIENTE en GET /routines/:id (403)', async () => {
    const activeRes = await request(app.getHttpServer())
      .get('/routines/me/active')
      .set('Authorization', `Bearer ${client1Token}`)
      .expect(200);

    expect(activeRes.body.id).toBe(firstRoutineId);
    expect(activeRes.body.dias[0].ejercicios[0].exercise.nombre).toBe(
      'Press Banca',
    );

    // Cliente 2 no tiene rutina activa
    await request(app.getHttpServer())
      .get('/routines/me/active')
      .set('Authorization', `Bearer ${client2Token}`)
      .expect(404);

    // Cliente 2 no puede ver la rutina del Cliente 1
    await request(app.getHttpServer())
      .get(`/routines/${firstRoutineId}`)
      .set('Authorization', `Bearer ${client2Token}`)
      .expect(403);

    // Cliente 1 sí puede ver su rutina por id, y ADMIN también
    await request(app.getHttpServer())
      .get(`/routines/${firstRoutineId}`)
      .set('Authorization', `Bearer ${client1Token}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/routines/${firstRoutineId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('desactiva la rutina anterior al crear una nueva y permite al ADMIN ver el historial', async () => {
    const secondPayload = buildValidPayload();
    secondPayload.objetivoTipo = ObjectiveType.RESISTENCIA;
    secondPayload.fechaInicio = '2027-01-01';
    secondPayload.fechaFin = '2027-01-31';

    const secondRes = await request(app.getHttpServer())
      .post('/routines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(secondPayload)
      .expect(201);

    const secondRoutineId = secondRes.body.id as string;
    expect(secondRoutineId).not.toBe(firstRoutineId);
    expect(secondRes.body.activa).toBe(true);

    // El cliente ve la nueva como activa
    const activeRes = await request(app.getHttpServer())
      .get('/routines/me/active')
      .set('Authorization', `Bearer ${client1Token}`)
      .expect(200);
    expect(activeRes.body.id).toBe(secondRoutineId);

    // El ADMIN consulta el historial del cliente (2 rutinas, solo la nueva activa)
    const historyRes = await request(app.getHttpServer())
      .get(`/routines/client/${client1Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(historyRes.body).toHaveLength(2);
    expect(historyRes.body[0].id).toBe(secondRoutineId);
    expect(historyRes.body[0].activa).toBe(true);
    expect(historyRes.body[1].id).toBe(firstRoutineId);
    expect(historyRes.body[1].activa).toBe(false);
  });
});
