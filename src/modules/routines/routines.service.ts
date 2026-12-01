import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { ExerciseType, Role } from '../../common/enums/index.js';
import { Exercise } from '../exercises/entities/exercise.entity.js';
import { User } from '../users/entities/user.entity.js';
import type { CreateRoutineDto } from './dto/create-routine.dto.js';
import { Routine } from './entities/routine.entity.js';
import {
  assertMonthlyPeriod,
  assertWeeklyRules,
  planExercise,
} from './routine-rules.js';

const RELATIONS = { dias: { ejercicios: { exercise: true } } } as const;
const ORDER = {
  dias: { diaNumero: 'ASC', ejercicios: { orden: 'ASC' } },
} as const;

@Injectable()
export class RoutinesService {
  constructor(
    @InjectRepository(Routine) private readonly routines: Repository<Routine>,
    private readonly dataSource: DataSource,
  ) {}

  /** HU-04 a HU-10. Todo o nada: rutina, días y ejercicios en una transacción. */
  async create(dto: CreateRoutineDto, entrenadorId: string) {
    assertMonthlyPeriod(dto.fechaInicio, dto.fechaFin);
    assertWeeklyRules(dto);

    const id = await this.dataSource.transaction(async (manager) => {
      // El bloqueo evita que dos altas simultáneas dejen dos rutinas activas.
      const cliente = await manager.findOne(User, {
        where: { id: dto.clienteId, rol: Role.CLIENTE },
        lock: { mode: 'pessimistic_write' },
      });
      if (!cliente) throw new NotFoundException('Cliente no encontrado');

      const ids = dto.dias.flatMap((d) =>
        d.ejercicios.map((e) => e.exerciseId),
      );
      const found = await manager.findBy(Exercise, { id: In(ids) });
      const catalog = new Map(found.map((e) => [e.id, e]));

      const dias = dto.dias.map((day, dayIndex) => ({
        diaNumero: dayIndex + 1,
        gruposMusculares: day.gruposMusculares,
        ejercicios: day.ejercicios.map((item, index) => {
          const exercise = catalog.get(item.exerciseId);
          if (!exercise) {
            throw new BadRequestException(
              `El día ${dayIndex + 1} incluye un ejercicio inexistente`,
            );
          }
          if (
            exercise.tipo === ExerciseType.FUERZA &&
            !day.gruposMusculares.includes(exercise.grupoMuscular)
          ) {
            throw new BadRequestException(
              `"${exercise.nombre}" no corresponde a los grupos del día ${dayIndex + 1}`,
            );
          }
          return { ...planExercise(item, exercise), orden: index + 1 };
        }),
      }));

      await manager.update(
        Routine,
        { clienteId: cliente.id, activa: true },
        { activa: false },
      );
      const routine = await manager.save(
        manager.create(Routine, { ...dto, entrenadorId, activa: true, dias }),
      );
      return routine.id;
    });

    return this.routines.findOneOrFail({
      where: { id },
      relations: RELATIONS,
      order: ORDER,
    });
  }

  /** HU-15 y HU-16: lo que el cliente tiene que entrenar. */
  async findActive(clienteId: string) {
    const rutina = await this.routines.findOne({
      where: { clienteId, activa: true },
      relations: RELATIONS,
      order: ORDER,
    });
    return { rutina };
  }

  /** HU-11: de la más reciente a la más antigua. */
  findByCliente(clienteId: string) {
    return this.routines.find({
      where: { clienteId },
      relations: RELATIONS,
      order: {
        activa: 'DESC',
        fechaInicio: 'DESC',
        createdAt: 'DESC',
        ...ORDER,
      },
    });
  }
}
