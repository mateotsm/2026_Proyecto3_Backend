import {
  ExerciseType,
  Intensity,
  MuscleGroup,
} from '../../common/enums/index.js';
import {
  assertMonthlyPeriod,
  assertWeeklyRules,
  planExercise,
} from './routine-rules.js';

const item = (esDestacado: boolean) => ({
  exerciseId: 'x',
  series: 4,
  esDestacado,
});
const day = (groups: MuscleGroup[], featured = 2) => ({
  gruposMusculares: groups,
  ejercicios: [0, 1, 2].map((i) => item(i < featured)),
});

describe('Reglas de rutina', () => {
  it.each(['2026-12-29', '2027-01-01'])('acepta un fin de %s', (end) => {
    expect(() => assertMonthlyPeriod('2026-12-01', end)).not.toThrow();
  });

  it.each(['2026-11-30', '2026-12-28', '2027-01-02'])(
    'rechaza un fin de %s',
    (end) => {
      expect(() => assertMonthlyPeriod('2026-12-01', end)).toThrow('mensual');
    },
  );

  it('acepta varios grupos por día si no se repiten', () => {
    const dias = [
      day([MuscleGroup.PECHO, MuscleGroup.HOMBROS]),
      day([MuscleGroup.ESPALDA]),
    ];
    expect(() => assertWeeklyRules({ dias })).not.toThrow();
  });

  it('rechaza un grupo repetido en la semana', () => {
    const dias = [day([MuscleGroup.PECHO]), day([MuscleGroup.PECHO])];
    expect(() => assertWeeklyRules({ dias })).toThrow('repetir');
  });

  it.each([1, 3])('rechaza un día con %i destacados', (featured) => {
    const dias = [
      day([MuscleGroup.PECHO], featured),
      day([MuscleGroup.ESPALDA]),
    ];
    expect(() => assertWeeklyRules({ dias })).toThrow('exactamente 2');
  });

  it.each([
    [Intensity.SERIA, 180],
    [Intensity.MODERADA, 120],
    [Intensity.TRANQUILA, 60],
  ])('fuerza %s asigna %i s de descanso', (intensidad, rest) => {
    const planned = planExercise(
      { ...item(false), repeticiones: 8, intensidad, descansoSegundos: 5 },
      { nombre: 'Press', tipo: ExerciseType.FUERZA },
    );
    expect(planned.descansoSegundos).toBe(rest);
  });

  it('aeróbico conserva el descanso manual', () => {
    const planned = planExercise(
      { ...item(false), tiempoSegundos: 600, descansoSegundos: 90 },
      { nombre: 'Cinta', tipo: ExerciseType.AEROBICO },
    );
    expect(planned).toMatchObject({
      tiempoSegundos: 600,
      descansoSegundos: 90,
    });
  });
});
