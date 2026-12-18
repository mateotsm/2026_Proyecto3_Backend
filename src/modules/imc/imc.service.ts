import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { localDate } from '../../common/utils/local-date.js';
import { Routine } from '../routines/entities/routine.entity.js';
import { User } from '../users/entities/user.entity.js';
import { ImcRecord } from './entities/imc-record.entity.js';
import { ageAt, calculateImc, classifyImc } from './imc-rules.js';

/** Fuera de este rango hay un dato mal cargado en el peso o en la estatura. */
const IMC_RANGE = { min: 5, max: 150 };

@Injectable()
export class ImcService {
  constructor(private readonly dataSource: DataSource) {}

  /** HU-20 y HU-21. Una medición por día: volver a enviarla la corrige. */
  register(userId: string, pesoKg: number) {
    return this.dataSource.transaction(async (manager) => {
      // El bloqueo evita dos mediciones del mismo día por envíos simultáneos.
      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user) throw new NotFoundException('Usuario no encontrado');
      const { alturaCm, fechaNacimiento } = user;
      if (!alturaCm || !fechaNacimiento) {
        throw new BadRequestException(
          'Tu perfil no tiene estatura o fecha de nacimiento',
        );
      }

      const imcCalculado = calculateImc(pesoKg, alturaCm);
      if (imcCalculado < IMC_RANGE.min || imcCalculado > IMC_RANGE.max) {
        throw new BadRequestException(
          'El IMC resultante no es posible: revisá el peso ingresado',
        );
      }

      const fechaRegistro = localDate();
      const edadAlRegistrar = ageAt(fechaNacimiento, fechaRegistro);
      const key = { userId, fechaRegistro };
      const previous = await manager.findOneBy(ImcRecord, key);
      return manager.save(
        manager.create(ImcRecord, {
          ...previous,
          ...key,
          pesoKg,
          alturaCm,
          edadAlRegistrar,
          imcCalculado,
          clasificacion: classifyImc(imcCalculado, edadAlRegistrar),
        }),
      );
    });
  }

  /** HU-22: la serie histórica junto con la meta de la rutina activa. */
  async findHistory(userId: string) {
    const [records, routine] = await Promise.all([
      this.dataSource.getRepository(ImcRecord).find({
        where: { userId },
        order: { fechaRegistro: 'ASC' },
      }),
      this.dataSource.getRepository(Routine).findOneBy({
        clienteId: userId,
        activa: true,
      }),
    ]);
    return {
      fecha: localDate(),
      records,
      rutina: routine && {
        fechaInicio: routine.fechaInicio,
        fechaFin: routine.fechaFin,
        imcObjetivo: routine.imcObjetivo,
      },
    };
  }
}
