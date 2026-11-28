import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { Role } from '../../common/enums/index.js';
import type { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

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
      sub: user.id,
      email: user.email,
      rol: user.rol,
    };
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
}
