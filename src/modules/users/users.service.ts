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
  }
}
