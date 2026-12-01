import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, Repository } from 'typeorm';
import { Role } from '../../common/enums/index.js';
import { localDate } from '../../common/utils/local-date.js';
import { RoutineExercise } from '../routines/entities/routine-exercise.entity.js';
import { Routine } from '../routines/entities/routine.entity.js';
import { User } from '../users/entities/user.entity.js';
import type { AttendanceQueryDto } from './dto/attendance-query.dto.js';
import type { RegisterSetDto } from './dto/register-set.dto.js';
import { SetLog } from './entities/set-log.entity.js';
import { WorkoutSession } from './entities/workout-session.entity.js';
import { bySession, goalReached } from './progress-rules.js';
import { assertRoutineInForce, performedSet } from './workout-rules.js';

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(WorkoutSession)
    private readonly sessions: Repository<WorkoutSession>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * HU-17 a HU-19. Guarda (o corrige) una serie del día. La primera crea la
   * sesión y confirma la asistencia (RN-06), todo en la misma transacción.
   */
  registerSet(clienteId: string, dto: RegisterSetDto) {
    return this.dataSource.transaction(async (manager) => {
      // Serializa las escrituras del cliente: dos envíos simultáneos no
      // duplican la sesión ni la serie. También espera si le están cambiando
      // la rutina. Debe ser la primera consulta de la transacción.
      await manager.findOne(User, {
        where: { id: clienteId },
        select: { id: true },
        lock: { mode: 'pessimistic_write' },
      });

      const planned = await manager.findOne(RoutineExercise, {
        where: {
          id: dto.routineExerciseId,
          routineDay: { routine: { clienteId, activa: true } },
        },
        relations: { exercise: true, routineDay: { routine: true } },
      });
      if (!planned) {
        throw new NotFoundException(
          'El ejercicio no pertenece a tu rutina activa',
        );
      }

      const fecha = localDate();
      assertRoutineInForce(planned.routineDay.routine, fecha);
      const performed = performedSet(dto, {
        series: planned.series,
        tipo: planned.exercise.tipo,
      });

      const key = { clienteId, fecha, routineDayId: planned.routineDayId };
      const session =
        (await manager.findOneBy(WorkoutSession, key)) ??
        (await manager.save(
          manager.create(WorkoutSession, {
            ...key,
            asistenciaConfirmada: true,
          }),
        ));

      const setKey = {
        sessionId: session.id,
        routineExerciseId: planned.id,
        numeroSerie: dto.numeroSerie,
      };
      const previous = await manager.findOneBy(SetLog, setKey);
      const setLog = await manager.save(
        manager.create(SetLog, { ...previous, ...setKey, ...performed }),
      );

      return {
        setLog,
        session: {
          id: session.id,
          fecha,
          routineDayId: session.routineDayId,
          asistenciaConfirmada: session.asistenciaConfirmada,
        },
      };
    });
  }

  /** Lo que el cliente ya registró hoy, con la fecha que usa el servidor. */
  async findToday(clienteId: string) {
    const fecha = localDate();
    const sessions = await this.sessions.find({
      where: { clienteId, fecha },
      relations: { setLogs: true },
      order: { createdAt: 'ASC', setLogs: { numeroSerie: 'ASC' } },
    });
    return { fecha, sessions };
  }

  /** HU-12: asistencias confirmadas de un cliente, de la más reciente a la más antigua. */
  async findAttendance({ clienteId, desde, hasta }: AttendanceQueryDto) {
    if (desde && hasta && desde > hasta) {
      throw new BadRequestException(
        'La fecha "desde" no puede ser posterior a "hasta"',
      );
    }
    const isClient = await this.dataSource
      .getRepository(User)
      .existsBy({ id: clienteId, rol: Role.CLIENTE });
    if (!isClient) throw new NotFoundException('Cliente no encontrado');

    const found = await this.sessions.find({
      where: {
        clienteId,
        asistenciaConfirmada: true,
        fecha: Between(desde ?? '1000-01-01', hasta ?? '9999-12-31'),
      },
      relations: { routineDay: { ejercicios: true }, setLogs: true },
      relationLoadStrategy: 'query',
      order: { fecha: 'DESC', createdAt: 'DESC' },
    });

    const sesiones = found.map(({ id, fecha, routineDay, setLogs }) => {
      const seriesPlanificadas = routineDay.ejercicios.reduce(
        (total, exercise) => total + exercise.series,
        0,
      );
      return {
        id,
        fecha,
        diaNumero: routineDay.diaNumero,
        gruposMusculares: routineDay.gruposMusculares,
        seriesRegistradas: setLogs.length,
        seriesPlanificadas,
        completo: setLogs.length >= seriesPlanificadas,
      };
    });

    return {
      resumen: {
        asistencias: new Set(sesiones.map((s) => s.fecha)).size,
        entrenamientos: sesiones.length,
        completos: sesiones.filter((s) => s.completo).length,
      },
      sesiones,
    };
  }

  /** HU-23: evolución de los ejercicios destacados de la rutina activa. */
  async findProgress(clienteId: string) {
    const routine = await this.dataSource.getRepository(Routine).findOne({
      where: { clienteId, activa: true },
      relations: {
        dias: { ejercicios: { exercise: true, logs: { session: true } } },
      },
      relationLoadStrategy: 'query',
    });
    if (!routine) return { objetivoTipo: null, ejercicios: [] };

    const ejercicios = [...routine.dias]
      .sort((a, b) => a.diaNumero - b.diaNumero)
      .flatMap((day) =>
        day.ejercicios
          .filter((item) => item.esDestacado)
          .sort((a, b) => a.orden - b.orden)
          .map((item) => {
            const sets = item.logs.map((log) => ({
              ...log,
              fecha: log.session.fecha,
            }));
            const target = {
              objetivo: routine.objetivoTipo,
              tipo: item.exercise.tipo,
              repeticiones: item.repeticiones,
              tiempoSegundos: item.tiempoSegundos,
            };
            const sesiones = bySession(sets);
            return {
              routineExerciseId: item.id,
              nombre: item.exercise.nombre,
              tipo: item.exercise.tipo,
              diaNumero: day.diaNumero,
              repeticionesObjetivo: item.repeticiones,
              tiempoObjetivoSegundos: item.tiempoSegundos,
              pesoInicialKg: sesiones[0]?.pesoMaxKg ?? null,
              objetivoCumplido: goalReached(target, sets),
              sesiones,
            };
          }),
      );

    return { objetivoTipo: routine.objetivoTipo, ejercicios };
  }
}
