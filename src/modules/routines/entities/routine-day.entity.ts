import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import { MuscleGroup } from '../../../common/enums/index.js';
import { Routine } from './routine.entity.js';
import { RoutineExercise } from './routine-exercise.entity.js';
import { WorkoutSession } from '../../workouts/entities/workout-session.entity.js';

@Entity('routine_days')
export class RoutineDay {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Routine, (routine) => routine.dias, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'routineId' })
  routine: Relation<Routine>;

  @Column({ name: 'routineId' })
  routineId: string;

  @Column({ type: 'int' })
  diaNumero: number;

  /** Uno o más grupos; ninguno se repite entre días de la misma rutina (RN-03). */
  @Column({
    type: 'enum',
    enum: MuscleGroup,
    array: true,
  })
  gruposMusculares: MuscleGroup[];

  @OneToMany(() => RoutineExercise, (re) => re.routineDay, {
    cascade: true,
  })
  ejercicios: Relation<RoutineExercise[]>;

  @OneToMany(() => WorkoutSession, (ws) => ws.routineDay)
  sesiones: Relation<WorkoutSession[]>;
}
