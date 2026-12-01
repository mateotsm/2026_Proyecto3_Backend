import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Routine } from './entities/routine.entity.js';
import { RoutineDay } from './entities/routine-day.entity.js';
import { RoutineExercise } from './entities/routine-exercise.entity.js';
import { RoutinesController } from './routines.controller.js';
import { RoutinesService } from './routines.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Routine, RoutineDay, RoutineExercise])],
  controllers: [RoutinesController],
  providers: [RoutinesService],
  exports: [TypeOrmModule],
})
export class RoutinesModule {}
