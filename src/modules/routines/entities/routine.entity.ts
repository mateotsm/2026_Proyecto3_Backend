import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import { decimalTransformer } from '../../../common/transformers/decimal.transformer.js';
import { ObjectiveType } from '../../../common/enums/index.js';
import { User } from '../../users/entities/user.entity.js';
import { RoutineDay } from './routine-day.entity.js';

@Entity('routines')
export class Routine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.rutinasRecibidas, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'clienteId' })
  cliente: Relation<User>;

  @Column({ name: 'clienteId' })
  clienteId: string;

  @ManyToOne(() => User, (user) => user.rutinasCreadas, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'entrenadorId' })
  entrenador: Relation<User>;

  @Column({ name: 'entrenadorId' })
  entrenadorId: string;

  @Column({
    type: 'enum',
    enum: ObjectiveType,
  })
  objetivoTipo: ObjectiveType;

  @Column({ type: 'text', nullable: true })
  objetivoDescripcion: string | null;

  @Column({
    type: 'decimal',
    transformer: decimalTransformer,
    precision: 5,
    scale: 2,
    nullable: true,
  })
  imcObjetivo: number | null;

  @Column({ type: 'date' })
  fechaInicio: string;

  @Column({ type: 'date' })
  fechaFin: string;

  @Column({ type: 'boolean', default: true })
  activa: boolean;

  @OneToMany(() => RoutineDay, (day) => day.routine, {
    cascade: true,
  })
  dias: Relation<RoutineDay[]>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
