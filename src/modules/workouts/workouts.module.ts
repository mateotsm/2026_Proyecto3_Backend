import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkoutSession } from './entities/workout-session.entity.js';
import { SetLog } from './entities/set-log.entity.js';
import { RoutineExercise } from '../routines/entities/routine-exercise.entity.js';
import { WorkoutsController } from './workouts.controller.js';
import { WorkoutsService } from './workouts.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkoutSession, SetLog, RoutineExercise]),
  ],
  controllers: [WorkoutsController],
  providers: [WorkoutsService],
  exports: [TypeOrmModule],
})
export class WorkoutsModule {}
