<<<<<<< HEAD
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
=======
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
>>>>>>> julian
  Min,
  MinLength,
} from 'class-validator';

export class RegisterDto {
<<<<<<< HEAD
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
=======
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'El correo no es válido' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de nacimiento debe tener el formato AAAA-MM-DD',
  })
  @IsISO8601({ strict: true }, { message: 'La fecha de nacimiento no existe' })
  fechaNacimiento: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(50, { message: 'La estatura mínima es 50 cm' })
  @Max(250, { message: 'La estatura máxima es 250 cm' })
>>>>>>> julian
  alturaCm: number;
}
