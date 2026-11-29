import { beforeEach, describe, expect, it } from 'vitest';
import { bestKey, migratePractice, usePracticeSettings } from './practice';

describe('mejores marcas', () => {
  beforeEach(() => usePracticeSettings.setState({ best: {} }));

  it('la primera vez guarda la marca pero no la anuncia como récord', () => {
    const { recordBest } = usePracticeSettings.getState();
    expect(recordBest('elisa|wait|right', 40)).toBe(false);
    expect(usePracticeSettings.getState().best['elisa|wait|right']).toBe(40);
  });

  it('anuncia récord solo al superar la marca anterior', () => {
    const { recordBest } = usePracticeSettings.getState();
    recordBest('elisa|wait|right', 80);
    expect(recordBest('elisa|wait|right', 75)).toBe(false);
    expect(recordBest('elisa|wait|right', 92)).toBe(true);
    expect(usePracticeSettings.getState().best['elisa|wait|right']).toBe(92);
  });
});

describe('récords por perfil', () => {
  it('pasa los récords antiguos al perfil principal', () => {
    const migrated = migratePractice({ mode: 'wait', best: { 'elisa|wait|right': 80 } }, 0);
    expect(migrated.best).toEqual({ 'principal|elisa|wait|right': 80 });
    expect(migratePractice({ best: { 'principal|x|wait|right': 1 } }, 1).best).toEqual({
      'principal|x|wait|right': 1,
    });
  });

  it('borrar los récords de un perfil no toca los de otro', () => {
    usePracticeSettings.setState({
      best: { [bestKey('a', 's', 'wait', 'right')]: 50, [bestKey('b', 's', 'wait', 'right')]: 70 },
    });
    usePracticeSettings.getState().clearBest('a');
    expect(usePracticeSettings.getState().best).toEqual({ 'b|s|wait|right': 70 });
  });
});
