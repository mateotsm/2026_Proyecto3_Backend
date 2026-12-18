import {
<<<<<<< HEAD
  ConflictException,
=======
  BadRequestException,
>>>>>>> julian
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
<<<<<<< HEAD
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

export type SanitizedUser = Omit<User, 'password'>;
=======
import { compare, hash } from 'bcryptjs';
import { Role } from '../../common/enums/index.js';
import type { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';
>>>>>>> julian

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

<<<<<<< HEAD
  private sanitizeUser(user: User): SanitizedUser {
    const { password: _password, ...rest } = user;
    return rest;
  }

  async register(dto: RegisterDto): Promise<SanitizedUser> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.usersService.createCliente({
      email: dto.email,
      passwordHash,
      nombre: dto.nombre,
      fechaNacimiento: new Date(dto.fechaNacimiento),
      alturaCm: dto.alturaCm,
    });

    return this.sanitizeUser(created);
  }

  async login(dto: LoginDto): Promise<{
    accessToken: string;
    user: SanitizedUser;
  }> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload = {
=======
  /** HU-13: el registro público siempre crea cuentas con rol CLIENTE. */
  async register(dto: RegisterDto) {
    if (dto.fechaNacimiento > new Date().toISOString().slice(0, 10)) {
      throw new BadRequestException(
        'La fecha de nacimiento no puede ser futura',
      );
    }
    const user = await this.usersService.create({
      ...dto,
      password: await hash(dto.password, 10),
      rol: Role.CLIENTE,
    });
    return this.buildSession(user);
  }

  /** HU-01 y HU-14: mismo endpoint, el rol viaja dentro del token. */
  async login({ email, password }: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user || !(await compare(password, user.password))) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    return this.buildSession(user);
  }

  private async buildSession(user: User) {
    const payload: JwtPayload = {
>>>>>>> julian
      sub: user.id,
      email: user.email,
      rol: user.rol,
    };
<<<<<<< HEAD

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: this.sanitizeUser(user),
    };
  }

  async getProfile(userId: string): Promise<SanitizedUser> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }
    return this.sanitizeUser(user);
  }
=======
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    };
  }
>>>>>>> julian
}
