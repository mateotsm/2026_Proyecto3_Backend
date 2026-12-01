import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreateExerciseDto } from './dto/create-exercise.dto.js';
import { FilterExercisesDto } from './dto/filter-exercises.dto.js';
import { UpdateExerciseDto } from './dto/update-exercise.dto.js';
import { Exercise } from './entities/exercise.entity.js';

@Injectable()
export class ExercisesService {
  constructor(
    @InjectRepository(Exercise)
    private readonly exercisesRepository: Repository<Exercise>,
  ) {}

  async create(dto: CreateExerciseDto): Promise<Exercise> {
    const exercise = this.exercisesRepository.create({
      nombre: dto.nombre,
      descripcion: dto.descripcion ?? null,
      grupoMuscular: dto.grupoMuscular,
      subgrupoMuscular: dto.subgrupoMuscular ?? null,
      tipo: dto.tipo,
    });

    return this.exercisesRepository.save(exercise);
  }

  async findAll(filter: FilterExercisesDto): Promise<Exercise[]> {
    const where: FindOptionsWhere<Exercise> = {};

    if (filter.grupoMuscular !== undefined) {
      where.grupoMuscular = filter.grupoMuscular;
    }
    if (filter.tipo !== undefined) {
      where.tipo = filter.tipo;
    }

    return this.exercisesRepository.find({
      where,
      order: { nombre: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Exercise> {
    const exercise = await this.exercisesRepository.findOne({ where: { id } });
    if (!exercise) {
      throw new NotFoundException('Ejercicio no encontrado');
    }
    return exercise;
  }

  async update(id: string, dto: UpdateExerciseDto): Promise<Exercise> {
    const exercise = await this.findOne(id);

    if (dto.nombre !== undefined) {
      exercise.nombre = dto.nombre;
    }
    if (dto.descripcion !== undefined) {
      exercise.descripcion = dto.descripcion;
    }
    if (dto.grupoMuscular !== undefined) {
      exercise.grupoMuscular = dto.grupoMuscular;
    }
    if (dto.subgrupoMuscular !== undefined) {
      exercise.subgrupoMuscular = dto.subgrupoMuscular;
    }
    if (dto.tipo !== undefined) {
      exercise.tipo = dto.tipo;
    }

    return this.exercisesRepository.save(exercise);
  }
}
