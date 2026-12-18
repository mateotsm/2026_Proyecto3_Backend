<<<<<<< HEAD
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Role } from '../../common/enums/index.js';
import { User } from './entities/user.entity.js';

export interface CreateClienteInput {
  email: string;
  passwordHash: string;
  nombre: string;
  fechaNacimiento: Date;
  alturaCm: number;
}

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedAdminIfMissing();
  }

  /**
   * Garantiza la existencia de la cuenta única de Administrador compartida por los profesores.
   */
  async seedAdminIfMissing(): Promise<void> {
    const existingAdmin = await this.usersRepository.findOne({
      where: { rol: Role.ADMIN },
    });

    if (existingAdmin) {
      return;
    }

    const email = this.configService.get<string>(
      'ADMIN_EMAIL',
      'admin@gimnasio.com',
    );
    const rawPassword = this.configService.get<string>(
      'ADMIN_PASSWORD',
      'Admin123!',
    );
    const nombre = this.configService.get<string>(
      'ADMIN_NAME',
      'Profesor Administrador',
    );

    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const admin = this.usersRepository.create({
      email,
      password: passwordHash,
      nombre,
      rol: Role.ADMIN,
      fechaNacimiento: null,
      alturaCm: null,
    });

    await this.usersRepository.save(admin);
    this.logger.log(`Cuenta maestra ADMIN inicializada: ${email}`);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async createCliente(input: CreateClienteInput): Promise<User> {
    const user = this.usersRepository.create({
      email: input.email,
      password: input.passwordHash,
      nombre: input.nombre,
      rol: Role.CLIENTE,
      fechaNacimiento: input.fechaNacimiento,
      alturaCm: input.alturaCm,
    });

    return this.usersRepository.save(user);
  }

  async findAllClientes(): Promise<Omit<User, 'password'>[]> {
    const clientes = await this.usersRepository.find({
      where: { rol: Role.CLIENTE },
      order: { createdAt: 'DESC' },
    });

    return clientes.map(({ password: _password, ...rest }) => rest);
=======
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
>>>>>>> julian
  }
}
