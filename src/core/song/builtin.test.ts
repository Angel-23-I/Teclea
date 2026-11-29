import { describe, expect, it } from 'vitest';
import { KEY_MAX, KEY_MIN } from '../music/notes';
import { BUILTIN_SONGS } from './builtin';
import { EXTRA_SONGS, melody, pitchOf } from './builtinExtra';

describe('canciones incluidas', () => {
  it('todas caben en el teclado y la mano derecha va primero', () => {
    for (const song of BUILTIN_SONGS) {
      expect(song.notes.every((n) => n.pitch >= KEY_MIN && n.pitch <= KEY_MAX)).toBe(true);
      expect(song.tracks[0]!.role).toBe('right');
      expect(song.tracks.every((t) => t.noteCount > 0)).toBe(true);
    }
  });

  it('las tres primeras siguen en su sitio y tienen las dos manos', () => {
    expect(BUILTIN_SONGS.slice(0, 3).map((s) => s.id)).toEqual([
      'builtin-escala-do',
      'builtin-himno-alegria',
      'builtin-para-elisa',
    ]);
    for (const song of BUILTIN_SONGS.slice(0, 3))
      expect(song.tracks.map((t) => t.role)).toEqual(['right', 'left']);
  });

  it('los ids no se repiten', () => {
    const ids = BUILTIN_SONGS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(EXTRA_SONGS.map((s) => [s.title, s] as const))(
    '«%s» llena compases completos con cada mano',
    (_, def) => {
      const bar = (def.timeSignature[0] * 4) / def.timeSignature[1];
      const ends = (['right', 'left'] as const)
        .map((h) => def.notes.filter((n) => n[3] === h))
        .filter((list) => list.length)
        .map((list) => Math.max(...list.map(([, start, dur]) => start + dur)));
      for (const end of ends) {
        const bars = (end - def.pickup) / bar;
        expect(bars).toBeCloseTo(Math.round(bars), 6);
      }
      // Si hay dos manos, terminan a la vez.
      if (ends.length === 2) expect(ends[0]).toBeCloseTo(ends[1]!, 6);
    },
  );

  it('lee la notación compacta', () => {
    expect(pitchOf('C4')).toBe(60);
    expect(pitchOf('F#5')).toBe(78);
    expect(pitchOf('Bb3')).toBe(58);
    expect(melody('C4/1/1 R/1 E4/0.5', 'right')).toEqual([
      [60, 0, 1, 'right', 1],
      [64, 2, 0.5, 'right', null],
    ]);
  });

  it('Para Elisa empieza con anacrusa y compases de 3/8', () => {
    const elisa = BUILTIN_SONGS.find((s) => s.id === 'builtin-para-elisa')!;
    const spq = 60 / 64;
    expect(elisa.measures[0]).toBe(0);
    expect(elisa.measures[1]).toBeCloseTo(0.5 * spq);
    expect(elisa.measures[2]).toBeCloseTo(2 * spq);
    expect(elisa.measures).toHaveLength(9); // anacrusa + 8 compases
  });

  it('el Himno tiene 8 compases de 4/4', () => {
    const ode = BUILTIN_SONGS.find((s) => s.id === 'builtin-himno-alegria')!;
    expect(ode.measures).toHaveLength(8);
    expect(ode.measures[1]).toBeCloseTo(4 * 0.6);
  });

  it('Cumpleaños feliz tiene anacrusa de una negra y 8 compases de 3/4', () => {
    const s = BUILTIN_SONGS.find((x) => x.id === 'builtin-cumpleanos')!;
    expect(s.measures).toHaveLength(9);
    expect(s.measures[1]).toBeCloseTo(0.6);
  });
});
