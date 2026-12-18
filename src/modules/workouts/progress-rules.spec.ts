import {
  ExerciseType,
  FailureType as F,
  ObjectiveType,
} from '../../common/enums/index.js';
import { bySession, goalReached, type DatedSet } from './progress-rules.js';

const set = (
  fecha: string,
  pesoRealKg: number,
  repeticionesReales: number | null,
  tipoFallo = F.NINGUNO,
  tiempoRealSegundos: number | null = null,
): DatedSet => ({
  fecha,
  pesoRealKg,
  repeticionesReales,
  tipoFallo,
  tiempoRealSegundos,
});

const fuerza = {
  objetivo: ObjectiveType.FUERZA,
  tipo: ExerciseType.FUERZA,
  repeticiones: 8,
  tiempoSegundos: null,
};
const resistencia = { ...fuerza, objetivo: ObjectiveType.RESISTENCIA };

describe('Progreso en ejercicios destacados', () => {
  it('resume cada sesión en orden cronológico', () => {
    expect(
      bySession([
        set('2026-12-08', 65, 6),
        set('2026-12-01', 60, 8),
        set('2026-12-01', 62.5, 7),
      ]),
    ).toEqual([
      {
        fecha: '2026-12-01',
        pesoMaxKg: 62.5,
        repeticionesMax: 8,
        tiempoMaxSegundos: null,
      },
      {
        fecha: '2026-12-08',
        pesoMaxKg: 65,
        repeticionesMax: 6,
        tiempoMaxSegundos: null,
      },
    ]);
  });

  it('sin registros no hay objetivo cumplido', () => {
    expect(goalReached(fuerza, [])).toBe(false);
  });

  it('fuerza: exige superar el peso inicial con fallo muscular', () => {
    const start = set('2026-12-01', 60, 8, F.FALLO_MUSCULAR);
    expect(goalReached(fuerza, [start])).toBe(false);
    expect(
      goalReached(fuerza, [start, set('2026-12-08', 65, 5, F.FALLO_TECNICO)]),
    ).toBe(false);
    expect(
      goalReached(fuerza, [start, set('2026-12-08', 60, 9, F.FALLO_MUSCULAR)]),
    ).toBe(false);
    expect(
      goalReached(fuerza, [start, set('2026-12-08', 65, 5, F.FALLO_MUSCULAR)]),
    ).toBe(true);
  });

  it('resistencia: mantener el peso y lograr las repeticiones', () => {
    const start = set('2026-12-01', 40, 6, F.FALLO_TECNICO);
    expect(
      goalReached(resistencia, [
        start,
        set('2026-12-08', 35, 12, F.FALLO_TECNICO),
      ]),
    ).toBe(false);
    expect(
      goalReached(resistencia, [
        start,
        set('2026-12-08', 40, 8, F.FALLO_TECNICO),
      ]),
    ).toBe(true);
  });

  it('peso corporal: alcanzan las repeticiones', () => {
    expect(goalReached(resistencia, [set('2026-12-01', 0, 8)])).toBe(true);
  });

  it('aeróbico: alcanzar el tiempo objetivo', () => {
    const cardio = {
      objetivo: ObjectiveType.FUERZA,
      tipo: ExerciseType.AEROBICO,
      repeticiones: null,
      tiempoSegundos: 600,
    };
    const at = (time: number) => set('2026-12-01', 0, null, F.NINGUNO, time);
    expect(goalReached(cardio, [at(599)])).toBe(false);
    expect(goalReached(cardio, [at(600)])).toBe(true);
  });
});
