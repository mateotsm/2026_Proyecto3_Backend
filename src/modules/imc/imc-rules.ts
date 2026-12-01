import { ImcClassification } from '../../common/enums/index.js';

/** IMC = peso (kg) / estatura (m)², con 2 decimales. */
export function calculateImc(pesoKg: number, alturaCm: number) {
  return Math.round((pesoKg / (alturaCm / 100) ** 2) * 100) / 100;
}

/** Edad en años cumplidos. Ambas fechas en formato AAAA-MM-DD. */
export function ageAt(birthDate: string, date: string) {
  const years = Number(date.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return date.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

/** [desde normal, desde sobrepeso, desde obesidad] */
type CutOffs = [number, number, number];

/** OMS, personas de 18 a 64 años. */
const ADULT: CutOffs = [18.5, 25, 30];

/** Sociedad Española de Geriatría y Gerontología, desde los 65 años. */
const SENIOR: CutOffs = [22, 28, 30];

/**
 * Menores de 18: cortes internacionales IOTF (Cole). Son distintos para
 * varones y mujeres; como el sistema no registra el sexo, se promedian.
 */
const CHILDREN: Record<number, [boys: CutOffs, girls: CutOffs]> = {
  2: [
    [15.14, 18.41, 20.09],
    [14.83, 18.02, 19.81],
  ],
  3: [
    [14.74, 17.89, 19.57],
    [14.47, 17.56, 19.36],
  ],
  4: [
    [14.43, 17.55, 19.29],
    [14.19, 17.28, 19.15],
  ],
  5: [
    [14.21, 17.42, 19.3],
    [13.94, 17.15, 19.17],
  ],
  6: [
    [14.07, 17.55, 19.78],
    [13.82, 17.34, 19.65],
  ],
  7: [
    [14.04, 17.92, 20.63],
    [13.86, 17.75, 20.51],
  ],
  8: [
    [14.15, 18.44, 21.6],
    [14.02, 18.35, 21.57],
  ],
  9: [
    [14.35, 19.1, 22.77],
    [14.28, 19.07, 22.81],
  ],
  10: [
    [14.64, 19.84, 24],
    [14.61, 19.86, 24.11],
  ],
  11: [
    [14.97, 20.55, 25.1],
    [15.05, 20.74, 25.42],
  ],
  12: [
    [15.35, 21.22, 26.02],
    [15.62, 21.68, 26.67],
  ],
  13: [
    [15.84, 21.91, 26.84],
    [16.26, 22.58, 27.76],
  ],
  14: [
    [16.41, 22.62, 27.63],
    [16.88, 23.34, 28.57],
  ],
  15: [
    [16.98, 23.29, 28.3],
    [17.45, 23.94, 29.11],
  ],
  16: [
    [17.54, 23.9, 28.88],
    [17.91, 24.37, 29.43],
  ],
  17: [
    [18.05, 24.46, 29.41],
    [18.25, 24.7, 29.69],
  ],
};

function cutOffs(age: number): CutOffs {
  if (age >= 65) return SENIOR;
  if (age >= 18) return ADULT;
  const [boys, girls] = CHILDREN[Math.max(age, 2)];
  return boys.map((value, i) => (value + girls[i]) / 2) as CutOffs;
}

/** RN-07 */
export function classifyImc(imc: number, age: number): ImcClassification {
  const [normal, overweight, obesity] = cutOffs(age);
  if (imc < normal) return ImcClassification.BAJO_PESO;
  if (imc < overweight) return ImcClassification.NORMAL;
  if (imc < obesity) return ImcClassification.SOBREPESO;
  return ImcClassification.OBESIDAD;
}
