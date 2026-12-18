import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { type AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { Intensity, Role } from '../../common/enums/index.js';
import { Exercise } from '../exercises/entities/exercise.entity.js';
import { UsersService } from '../users/users.service.js';
import { CreateRoutineDto } from './dto/create-routine.dto.js';
import { RoutineDay } from './entities/routine-day.entity.js';
import { RoutineExercise } from './entities/routine-exercise.entity.js';
import { Routine } from './entities/routine.entity.js';

@Injectable()
export class RoutinesService {
  constructor(
    @InjectRepository(Routine)
    private readonly routinesRepository: Repository<Routine>,
    @InjectRepository(Exercise)
    private readonly exercisesRepository: Repository<Exercise>,
    private readonly usersService: UsersService,
  ) {}

  private sortRoutineHierarchy(routine: Routine): Routine {
    if (routine.dias) {
      routine.dias = [...routine.dias]
        .sort((a, b) => a.diaNumero - b.diaNumero)
        .map((day) => ({
          ...day,
          ejercicios: day.ejercicios
            ? [...day.ejercicios].sort((a, b) => a.orden - b.orden)
            : [],
        }));
    }
    return routine;
  }

  private resolveRestSeconds(
    intensidad?: Intensity,
    explicitRest?: number,
  ): number {
    if (explicitRest !== undefined) {
      return explicitRest;
    }

    switch (intensidad) {
      case Intensity.SERIA:
        return 180;
      case Intensity.MODERADA:
        return 120;
      case Intensity.TRANQUILA:
        return 60;
      default:
        return 60;
    }
  }

  async create(entrenadorId: string, dto: CreateRoutineDto): Promise<Routine> {
    const cliente = await this.usersService.findById(dto.clienteId);
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado');
    }
    if (cliente.rol !== Role.CLIENTE) {
      throw new BadRequestException('El usuario especificado no es un cliente');
    }

    const inicio = new Date(dto.fechaInicio);
    const fin = new Date(dto.fechaFin);
    if (fin <= inicio) {
      throw new BadRequestException(
        'La fecha de fin debe ser posterior a la fecha de inicio',
      );
    }

    if (dto.dias.length < 2 || dto.dias.length > 5) {
      throw new BadRequestException(
        'La rutina debe tener entre 2 y 5 días de entrenamiento por semana',
      );
    }

    const dayNumbers = new Set(dto.dias.map((d) => d.diaNumero));
    if (dayNumbers.size !== dto.dias.length) {
      throw new BadRequestException(
        'Los números de día no pueden repetirse en la rutina',
      );
    }

    const muscleGroups = new Set(dto.dias.map((d) => d.grupoMuscular));
    if (muscleGroups.size !== dto.dias.length) {
      throw new BadRequestException(
        'No se puede repetir un grupo muscular en la misma semana',
      );
    }

    for (const day of dto.dias) {
      const destacados = day.ejercicios.filter((e) => e.esDestacado).length;
      if (destacados !== 2) {
        throw new BadRequestException(
          `El día ${day.diaNumero} debe tener exactamente 2 ejercicios destacados`,
        );
      }
    }

    const uniqueExerciseIds = Array.from(
      new Set(
        dto.dias.flatMap((day) => day.ejercicios.map((ex) => ex.exerciseId)),
      ),
    );
    const foundExercises = await this.exercisesRepository.find({
      where: { id: In(uniqueExerciseIds) },
    });
    if (foundExercises.length !== uniqueExerciseIds.length) {
      throw new BadRequestException(
        'Uno o más ejercicios referenciados no existen en el catálogo',
      );
    }

    const previousActives = await this.routinesRepository.find({
      where: { clienteId: dto.clienteId, activa: true },
    });
    if (previousActives.length > 0) {
      for (const prev of previousActives) {
        prev.activa = false;
      }
      await this.routinesRepository.save(previousActives);
    }

    const routine = this.routinesRepository.create({
      clienteId: dto.clienteId,
      entrenadorId,
      objetivoTipo: dto.objetivoTipo,
      objetivoDescripcion: dto.objetivoDescripcion ?? null,
      imcObjetivo: dto.imcObjetivo ?? null,
      fechaInicio: inicio,
      fechaFin: fin,
      activa: true,
      dias: dto.dias.map((dayDto) => {
        const day = new RoutineDay();
        day.diaNumero = dayDto.diaNumero;
        day.grupoMuscular = dayDto.grupoMuscular;
        day.ejercicios = dayDto.ejercicios.map((exDto) => {
          const re = new RoutineExercise();
          re.exerciseId = exDto.exerciseId;
          re.orden = exDto.orden;
          re.series = exDto.series;
          re.repeticiones = exDto.repeticiones ?? null;
          re.tiempoSegundos = exDto.tiempoSegundos ?? null;
          re.pesoSugeridoKg = exDto.pesoSugeridoKg ?? null;
          re.intensidad = exDto.intensidad ?? null;
          re.descansoSegundos = this.resolveRestSeconds(
            exDto.intensidad,
            exDto.descansoSegundos,
          );
          re.esDestacado = exDto.esDestacado;
          return re;
        });
        return day;
      }),
    });

    const saved = await this.routinesRepository.save(routine);
    return this.sortRoutineHierarchy(saved);
  }

  async findActiveForClient(clienteId: string): Promise<Routine> {
    const routine = await this.routinesRepository.findOne({
      where: { clienteId, activa: true },
      relations: {
        dias: {
          ejercicios: {
            exercise: true,
          },
        },
      },
    });
    if (!routine) {
      throw new NotFoundException('No tienes una rutina activa asignada');
    }
    return this.sortRoutineHierarchy(routine);
  }

  async findByClient(clienteId: string): Promise<Routine[]> {
    const cliente = await this.usersService.findById(clienteId);
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const routines = await this.routinesRepository.find({
      where: { clienteId },
      relations: {
        dias: {
          ejercicios: {
            exercise: true,
          },
        },
      },
      order: { createdAt: 'DESC' },
    });

    return routines.map((r) => this.sortRoutineHierarchy(r));
  }

  async findOne(id: string, requester: AuthenticatedUser): Promise<Routine> {
    const routine = await this.routinesRepository.findOne({
      where: { id },
      relations: {
        dias: {
          ejercicios: {
            exercise: true,
          },
        },
      },
    });
    if (!routine) {
      throw new NotFoundException('Rutina no encontrada');
    }

    if (requester.rol === Role.CLIENTE && routine.clienteId !== requester.userId) {
      throw new ForbiddenException('No tienes permisos para ver esta rutina');
    }

    return this.sortRoutineHierarchy(routine);
  }
}
