import { ExerciseType, FailureType } from '../../common/enums/index.js';
import { localDate } from '../../common/utils/local-date.js';
import { assertRoutineInForce, performedSet } from './workout-rules.js';

describe('Reglas del registro de series', () => {
  const routine = { fechaInicio: '2026-12-01', fechaFin: '2026-12-31' };
  const fuerza = { series: 4, tipo: ExerciseType.FUERZA };
  const aerobico = { series: 1, tipo: ExerciseType.AEROBICO };
  const set = { routineExerciseId: 'x', numeroSerie: 1 };

  it('admite el primer y el último día de la vigencia', () => {
    expect(() => assertRoutineInForce(routine, '2026-12-01')).not.toThrow();
    expect(() => assertRoutineInForce(routine, '2026-12-31')).not.toThrow();
  });

  it('rechaza fuera de la vigencia', () => {
    expect(() => assertRoutineInForce(routine, '2026-11-30')).toThrow(
      'empieza el 01/12/2026',
    );
    expect(() => assertRoutineInForce(routine, '2027-01-01')).toThrow(
      'venció el 31/12/2026',
    );
  });

  it('fuerza: exige peso y repeticiones, y admite 0', () => {
    expect(
      performedSet({ ...set, pesoRealKg: 0, repeticionesReales: 0 }, fuerza),
    ).toEqual({
      pesoRealKg: 0,
      repeticionesReales: 0,
      tiempoRealSegundos: null,
      tipoFallo: FailureType.NINGUNO,
    });
    expect(() => performedSet({ ...set, pesoRealKg: 60 }, fuerza)).toThrow(
      'repeticiones',
    );
    expect(() =>
      performedSet({ ...set, repeticionesReales: 10 }, fuerza),
    ).toThrow('peso');
  });

  it('aeróbico: alcanza con tiempo o repeticiones', () => {
    expect(
      performedSet({ ...set, tiempoRealSegundos: 600 }, aerobico),
    ).toMatchObject({ pesoRealKg: 0, repeticionesReales: null });
    expect(() => performedSet(set, aerobico)).toThrow('tiempo');
  });

  it('rechaza una serie que no está planificada', () => {
    expect(() =>
      performedSet(
        { ...set, numeroSerie: 5, pesoRealKg: 1, repeticionesReales: 1 },
        fuerza,
      ),
    ).toThrow('4 series');
  });

  it('usa la fecha local aunque en UTC ya sea el día siguiente', () => {
    expect(localDate(new Date(2026, 11, 1, 23, 59))).toBe('2026-12-01');
  });
});
