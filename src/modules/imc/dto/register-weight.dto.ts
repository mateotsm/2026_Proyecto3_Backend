import { IsNumber, Max, Min } from 'class-validator';

export class RegisterWeightDto {
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El peso admite hasta 2 decimales' },
  )
  @Min(20, { message: 'El peso mínimo es 20 kg' })
  @Max(400, { message: 'El peso máximo es 400 kg' })
  pesoKg: number;
}
