import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Role } from '../../common/enums/index.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CreateExerciseDto } from './dto/create-exercise.dto.js';
import { FilterExercisesDto } from './dto/filter-exercises.dto.js';
import { ExercisesService } from './exercises.service.js';

@Roles(Role.ADMIN)
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Post()
  create(@Body() dto: CreateExerciseDto) {
    return this.exercisesService.create(dto);
  }

  @Get()
  findAll(@Query() filters: FilterExercisesDto) {
    return this.exercisesService.findAll(filters);
  }
}
