import { describe, expect, it } from 'vitest';
import { KEY_MAX, KEY_MIN } from '../music/notes';
import { judgeRhythm, lessonStars, rhythmOnsets, stepComplete } from './exercises';
import { LESSONS, UNITS, seededRandom, whiteName } from './lessons';
import { diatonicStep, staffPosition } from './staff';

describe('pentagrama', () => {
  it('coloca las notas en clave de Sol', () => {
    expect(staffPosition(64, 'treble').position).toBe(0); // Mi4, línea de abajo
    expect(staffPosition(67, 'treble').position).toBe(2); // Sol4, segunda línea
    expect(staffPosition(77, 'treble').position).toBe(8); // Fa5, línea de arriba
    expect(staffPosition(60, 'treble')).toEqual({ position: -2, accidental: null, ledgerLines: [-2] });
    expect(staffPosition(81, 'treble').ledgerLines).toEqual([10]); // La5
  });

  it('coloca las notas en clave de Fa', () => {
    expect(staffPosition(43, 'bass').position).toBe(0); // Sol2
    expect(staffPosition(57, 'bass').position).toBe(8); // La3
    expect(staffPosition(60, 'bass')).toMatchObject({ position: 10, ledgerLines: [10] }); // Do central
  });

  it('escribe las negras con sostenido o bemol', () => {
    expect(staffPosition(61, 'treble')).toMatchObject({ position: -2, accidental: '♯' });
    expect(staffPosition(61, 'treble', 'flat')).toMatchObject({ position: -1, accidental: '♭' });
    expect(diatonicStep(60)).toBe(35);
  });
});

describe('ritmo', () => {
  const onsets = rhythmOnsets([1, 1, 2], 60);

  it('calcula cuándo empieza cada figura', () => {
    expect(onsets).toEqual([0, 1, 2]);
  });

  it('acepta pequeños desajustes y rechaza los grandes', () => {
    expect(judgeRhythm(onsets, [0.05, 0.92, 2.1]).ok).toBe(true);
    const late = judgeRhythm(onsets, [0.05, 1.4, 2.1]);
    expect(late.hits).toEqual([true, false, true]);
    expect(late.ok).toBe(false);
  });

  it('no da por bueno tocar sin parar', () => {
    const spam = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    expect(judgeRhythm(onsets, spam).ok).toBe(false);
  });
});

describe('lecciones', () => {
  it('reparte las estrellas', () => {
    expect(lessonStars(6, 6)).toBe(3);
    expect(lessonStars(5, 7)).toBe(2);
    expect(lessonStars(2, 6)).toBe(1);
  });

  it('todas las unidades tienen lecciones y los ids no se repiten', () => {
    for (const u of UNITS) expect(LESSONS.some((l) => l.unit === u.n)).toBe(true);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
  });

  it.each(LESSONS.map((l) => [l.title, l] as const))(
    '«%s» crea ejercicios que se pueden resolver',
    (_, lesson) => {
      for (let seed = 1; seed <= 20; seed++) {
        const exercises = lesson.make(seededRandom(seed));
        expect(exercises.length).toBeGreaterThanOrEqual(5);
        expect(exercises.length).toBeLessThanOrEqual(8);
        for (const ex of exercises) {
          expect(ex.prompt.length).toBeGreaterThan(3);
          if (ex.kind === 'rhythm') {
            expect(ex.pattern.length).toBeGreaterThan(0);
            continue;
          }
          const [a, b] = ex.range;
          expect(a).toBeGreaterThanOrEqual(KEY_MIN);
          expect(b).toBeLessThanOrEqual(KEY_MAX);
          if (ex.kind === 'findKey') {
            // La pista enseña teclas que de verdad son correctas y que se ven.
            expect(ex.hint.length).toBeGreaterThan(0);
            expect(ex.hint.every((p) => ex.accept(p) && p >= a && p <= b)).toBe(true);
          } else if (ex.kind === 'sequence') {
            expect(ex.pitches.every((p) => p >= a && p <= b)).toBe(true);
            expect(ex.fingers.every((f) => f != null && f >= 1 && f <= 5)).toBe(true);
          } else if (ex.kind === 'twoHands') {
            for (const s of ex.steps) {
              expect(s.pitches.every((p) => p >= a && p <= b)).toBe(true);
              expect(s.fingers.every((f) => f >= 1 && f <= 5)).toBe(true);
              expect(s.hands).toHaveLength(s.pitches.length);
              // La izquierda siempre toca por debajo del Do central y la derecha desde él.
              s.pitches.forEach((p, i) => expect(s.hands[i] === 'left' ? p < 60 : p >= 60).toBe(true));
            }
          } else {
            expect(ex.pitch).toBeGreaterThanOrEqual(a);
            expect(ex.pitch).toBeLessThanOrEqual(b);
            expect(ex.choices).toContain(ex.answer);
            expect(new Set(ex.choices).size).toBe(ex.choices.length);
            expect(whiteName(ex.pitch)).toBe(ex.answer);
          }
        }
      }
    },
  );
});

describe('dos manos', () => {
  const together = { pitches: [48, 60], fingers: [5, 1], hands: ['left', 'right'] as ('left' | 'right')[] };

  it('un paso a la vez se completa si las dos notas se tocan casi juntas', () => {
    expect(stepComplete(together, new Map([[48, 10]]))).toBe(false);
    expect(
      stepComplete(
        together,
        new Map([
          [48, 10],
          [60, 10.2],
        ]),
      ),
    ).toBe(true);
    expect(
      stepComplete(
        together,
        new Map([
          [48, 10],
          [60, 11],
        ]),
      ),
    ).toBe(false); // demasiado separadas
  });

  it('un paso de una sola nota se completa al tocarla', () => {
    expect(stepComplete({ pitches: [62], fingers: [2], hands: ['right'] }, new Map([[62, 3]]))).toBe(true);
  });

  it('hay una unidad de dos manos con lecciones a la vez y por turnos', () => {
    const unit5 = LESSONS.filter((l) => l.unit === 5);
    expect(unit5.length).toBeGreaterThanOrEqual(4);
    const all = unit5.flatMap((l) => l.make(seededRandom(1)));
    expect(all.some((e) => e.kind === 'twoHands' && e.steps.some((s) => s.pitches.length === 2))).toBe(true);
    expect(all.some((e) => e.kind === 'sequence' && e.pitches.every((p) => p < 60))).toBe(true);
  });
});
