import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  nombre: string;

  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @IsDateString(
    {},
    { message: 'La fecha de nacimiento debe tener formato ISO (YYYY-MM-DD)' },
  )
  fechaNacimiento: string;

  @IsNumber({}, { message: 'La estatura en cm debe ser un número' })
  @Min(50, { message: 'La estatura mínima permitida es 50 cm' })
  @Max(260, { message: 'La estatura máxima permitida es 260 cm' })
  alturaCm: number;
}
