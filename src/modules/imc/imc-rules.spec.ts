import { ImcClassification as C } from '../../common/enums/index.js';
import { ageAt, calculateImc, classifyImc } from './imc-rules.js';

describe('Reglas del IMC', () => {
  it('HU-21: 75 kg y 175 cm dan 24,49 y es normal en un adulto', () => {
    expect(calculateImc(75, 175)).toBe(24.49);
    expect(classifyImc(24.49, 30)).toBe(C.NORMAL);
  });

  it('cuenta años cumplidos', () => {
    expect(ageAt('2000-12-02', '2026-12-01')).toBe(25);
    expect(ageAt('2000-12-01', '2026-12-01')).toBe(26);
    expect(ageAt('2000-01-15', '2026-12-01')).toBe(26);
  });

  it.each([
    [18.49, C.BAJO_PESO],
    [18.5, C.NORMAL],
    [24.99, C.NORMAL],
    [25, C.SOBREPESO],
    [29.99, C.SOBREPESO],
    [30, C.OBESIDAD],
  ])('adulto con IMC %s: %s', (imc, expected) => {
    expect(classifyImc(imc, 40)).toBe(expected);
  });

  it('RN-07: el mismo IMC se clasifica distinto según la edad', () => {
    expect(classifyImc(21, 40)).toBe(C.NORMAL);
    expect(classifyImc(21, 70)).toBe(C.BAJO_PESO);
    expect(classifyImc(26, 40)).toBe(C.SOBREPESO);
    expect(classifyImc(26, 70)).toBe(C.NORMAL);
    expect(classifyImc(24, 12)).toBe(C.SOBREPESO);
    expect(classifyImc(28, 12)).toBe(C.OBESIDAD);
    expect(classifyImc(15, 12)).toBe(C.BAJO_PESO);
  });
});
