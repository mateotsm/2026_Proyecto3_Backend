import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExercisesModule } from '../exercises/exercises.module.js';
import { UsersModule } from '../users/users.module.js';
import { RoutineDay } from './entities/routine-day.entity.js';
import { RoutineExercise } from './entities/routine-exercise.entity.js';
import { Routine } from './entities/routine.entity.js';
import { RoutinesController } from './routines.controller.js';
import { RoutinesService } from './routines.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Routine, RoutineDay, RoutineExercise]),
    UsersModule,
    ExercisesModule,
  ],
  controllers: [RoutinesController],
  providers: [RoutinesService],
  exports: [TypeOrmModule, RoutinesService],
})
export class RoutinesModule {}

