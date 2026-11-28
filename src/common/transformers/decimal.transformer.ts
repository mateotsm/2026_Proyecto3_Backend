import type { ValueTransformer } from 'typeorm';

/** MySQL devuelve las columnas DECIMAL como texto; esto las convierte a número. */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? value : Number(value),
};
