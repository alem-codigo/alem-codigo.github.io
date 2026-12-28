import { describe, expect, it } from 'vitest';
import { mentorExterno } from './mentores';

describe('mentorExterno', () => {
  it.each([
    ['convidado', 'TCS', true],
    ['convidado', undefined, true],
    ['convidado', 'Unicesumar', false],
    ['convidado', 'UniCesumar EaD', false],
    ['fixo', 'Unicesumar', false],
    ['fixo', undefined, false],
  ] as const)('%s, %s → %s', (tipo, empresa, esperado) => {
    expect(mentorExterno({ tipo, empresa })).toBe(esperado);
  });
});
