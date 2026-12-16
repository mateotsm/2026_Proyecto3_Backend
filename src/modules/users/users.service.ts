import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { hash } from 'bcryptjs';
import { QueryFailedError, Repository } from 'typeorm';
import { Role } from '../../common/enums/index.js';
import { User } from './entities/user.entity.js';

type NewUser = Pick<User, 'nombre' | 'email' | 'password' | 'rol'> &
  Partial<Pick<User, 'fechaNacimiento' | 'alturaCm'>>;

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  /** HU-01: crea la cuenta administrativa compartida si todavía no existe. */
  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim().toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn(
        'Sin ADMIN_EMAIL o ADMIN_PASSWORD: no se crea el administrador',
      );
      return;
    }
    if (await this.users.existsBy({ rol: Role.ADMIN })) return;

    await this.create({
      nombre: 'Profesores',
      email,
      password: await hash(password, 10),
      rol: Role.ADMIN,
    });
    this.logger.log(`Cuenta administrativa creada: ${email}`);
  }

  async create(data: NewUser): Promise<User> {
    try {
      return await this.users.save(this.users.create(data));
    } catch (error) {
      // La restricción UNIQUE cubre también dos registros simultáneos.
      // 23505 = unique_violation en PostgreSQL.
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('El correo ya está en uso');
      }
      throw error;
    }
  }

  findByEmailWithPassword(email: string) {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findById(id: string) {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  findClientes() {
    return this.users.find({
      where: { rol: Role.CLIENTE },
      order: { nombre: 'ASC' },
    });
  }
}
