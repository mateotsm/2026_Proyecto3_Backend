import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { localDate } from '../../common/utils/local-date.js';
import { RoutineExercise } from '../routines/entities/routine-exercise.entity.js';
import { User } from '../users/entities/user.entity.js';
import type { RegisterSetDto } from './dto/register-set.dto.js';
import { SetLog } from './entities/set-log.entity.js';
import { WorkoutSession } from './entities/workout-session.entity.js';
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
}
