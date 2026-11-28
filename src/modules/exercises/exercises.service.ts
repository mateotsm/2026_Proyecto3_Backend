import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreateExerciseDto } from './dto/create-exercise.dto.js';
import type { FilterExercisesDto } from './dto/filter-exercises.dto.js';
import { Exercise } from './entities/exercise.entity.js';

@Injectable()
export class ExercisesService {
  constructor(
    @InjectRepository(Exercise)
    private readonly exercises: Repository<Exercise>,
  ) {}

  /** HU-02 */
  create(dto: CreateExerciseDto) {
    return this.exercises.save(this.exercises.create(dto));
  }

  /** HU-03: los filtros ausentes no restringen la búsqueda. */
  findAll({ grupoMuscular, tipo }: FilterExercisesDto) {
    return this.exercises.find({
      where: {
        ...(grupoMuscular && { grupoMuscular }),
        ...(tipo && { tipo }),
      },
      order: { nombre: 'ASC' },
    });
  }
}
