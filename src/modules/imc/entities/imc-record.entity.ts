import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
<<<<<<< HEAD
=======
  Unique,
>>>>>>> julian
  type Relation,
} from 'typeorm';
import { decimalTransformer } from '../../../common/transformers/decimal.transformer.js';
import { ImcClassification } from '../../../common/enums/index.js';
import { User } from '../../users/entities/user.entity.js';

/** Una medición por cliente y fecha. */
@Entity('imc_records')
@Unique(['userId', 'fechaRegistro'])
export class ImcRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.imcRecords, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ name: 'userId' })
  userId: string;

  @Column({
    type: 'decimal',
    transformer: decimalTransformer,
    precision: 5,
    scale: 2,
  })
  pesoKg: number;

  @Column({
    type: 'decimal',
    transformer: decimalTransformer,
    precision: 5,
    scale: 2,
  })
  alturaCm: number;

  @Column({
    type: 'decimal',
    transformer: decimalTransformer,
    precision: 5,
    scale: 2,
  })
  imcCalculado: number;

  @Column({
    type: 'enum',
    enum: ImcClassification,
  })
  clasificacion: ImcClassification;

  @Column({ type: 'int' })
  edadAlRegistrar: number;

  /** AAAA-MM-DD */
  @Column({ type: 'date' })
  fechaRegistro: string;
}
