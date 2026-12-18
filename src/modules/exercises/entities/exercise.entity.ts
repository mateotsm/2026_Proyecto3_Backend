import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import { MuscleGroup, ExerciseType } from '../../../common/enums/index.js';
import { MediaType } from '../exercise-media.js';
import { RoutineExercise } from '../../routines/entities/routine-exercise.entity.js';

@Entity('exercises')
export class Exercise {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({
    type: 'enum',
    enum: MuscleGroup,
  })
  grupoMuscular: MuscleGroup;

<<<<<<< HEAD
  @Column({ type: 'varchar', length: 255, nullable: true })
=======
  @Column({ type: 'varchar', length: 100, nullable: true })
>>>>>>> julian
  subgrupoMuscular: string | null;

  @Column({
    type: 'enum',
    enum: ExerciseType,
    default: ExerciseType.FUERZA,
  })
  tipo: ExerciseType;

  /** Archivo subido (`/uploads/exercises/...`) o enlace https a una imagen, video o YouTube. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  mediaUrl: string | null;

  @Column({ type: 'enum', enum: MediaType, nullable: true })
  mediaTipo: MediaType | null;

  @OneToMany(() => RoutineExercise, (re) => re.exercise)
  routineExercises: Relation<RoutineExercise[]>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
