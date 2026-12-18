import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
<<<<<<< HEAD
=======
  Unique,
>>>>>>> julian
  type Relation,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { RoutineDay } from '../../routines/entities/routine-day.entity.js';
import { SetLog } from './set-log.entity.js';

/** Una sesión por cliente, fecha y día de rutina. */
@Entity('workout_sessions')
@Unique(['clienteId', 'fecha', 'routineDayId'])
export class WorkoutSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.workoutSessions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'clienteId' })
  cliente: Relation<User>;

  @Column({ name: 'clienteId' })
  clienteId: string;

  @ManyToOne(() => RoutineDay, (day) => day.sesiones, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'routineDayId' })
  routineDay: Relation<RoutineDay>;

  @Column({ name: 'routineDayId' })
  routineDayId: string;

  /** AAAA-MM-DD */
  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'boolean', default: true })
  asistenciaConfirmada: boolean;

  @OneToMany(() => SetLog, (log) => log.session, {
    cascade: true,
  })
  setLogs: Relation<SetLog[]>;

  @CreateDateColumn()
  createdAt: Date;
}
