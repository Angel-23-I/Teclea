import type { Clef } from './staff';

/** Tramo de teclado que se ve en un ejercicio [primera, última nota MIDI]. */
export type KeyRange = [number, number];

interface Base {
  /** Lo que se le pide al niño, corto y claro. */
  prompt: string;
}

/** Tocar una tecla que cumpla algo: «Toca una tecla negra», «Toca un Re». */
export interface FindKey extends Base {
  kind: 'findKey';
  accept: (pitch: number) => boolean;
  /** Teclas que se iluminan como pista si se equivoca (y que suenan con «Escuchar»). */
  hint: number[];
  range: KeyRange;
  /** Mostrar los nombres de las notas en las teclas. */
  labels: boolean;
  /** Tecla marcada desde el principio (p. ej. un Do de referencia). */
  marked?: number[];
}

/** Se ilumina una tecla y hay que elegir su nombre. */
export interface NameKey extends Base {
  kind: 'nameKey';
  pitch: number;
  choices: string[];
  answer: string;
  range: KeyRange;
}

/** Una nota en el pentagrama: tocarla o elegir su nombre. */
export interface ReadNote extends Base {
  kind: 'readNote';
  pitch: number;
  clef: Clef;
  choices: string[];
  answer: string;
  range: KeyRange;
}

/** Tocar varias notas seguidas, con su dedo. */
export interface Sequence extends Base {
  kind: 'sequence';
  pitches: number[];
  fingers: (number | null)[];
  range: KeyRange;
}

/** Tocar al ritmo un patrón de figuras (cualquier tecla). */
export interface Rhythm extends Base {
  kind: 'rhythm';
  /** Duración de cada figura en pulsos: 1 negra, 2 blanca, 4 redonda. */
  pattern: number[];
  bpm: number;
}

/** Un paso de un ejercicio a dos manos: una nota, o varias que se tocan a la vez. */
export interface HandStep {
  pitches: number[];
  /** Dedo y mano de cada nota (en el mismo orden que `pitches`). */
  fingers: number[];
  hands: ('left' | 'right')[];
}

/** Tocar con las dos manos, por turnos o a la vez, paso a paso. */
export interface TwoHands extends Base {
  kind: 'twoHands';
  steps: HandStep[];
  range: KeyRange;
}

export type Exercise = FindKey | NameKey | ReadNote | Sequence | Rhythm | TwoHands;

/** Segundos de margen para que dos notas cuenten como tocadas «a la vez». */
export const TOGETHER_WINDOW = 0.45;

/**
 * Si un paso está completo: todas sus notas tocadas y, si son varias, casi a la vez (la más
 * antigua no más de `window` segundos antes de la última).
 * @param hits última vez (en segundos) que se tocó cada nota del paso
 */
export function stepComplete(
  step: HandStep,
  hits: ReadonlyMap<number, number>,
  window = TOGETHER_WINDOW,
): boolean {
  const times = step.pitches.map((p) => hits.get(p));
  if (times.some((t) => t == null)) return false;
  const ts = times as number[];
  return Math.max(...ts) - Math.min(...ts) <= window;
}

/** Momentos (en segundos desde el primer pulso) en que hay que tocar cada figura del patrón. */
export function rhythmOnsets(pattern: readonly number[], bpm: number): number[] {
  const beat = 60 / bpm;
  const out: number[] = [];
  let t = 0;
  for (const d of pattern) {
    out.push(t);
    t += d * beat;
  }
  return out;
}

export interface RhythmResult {
  /** Si cada figura se tocó a tiempo. */
  hits: boolean[];
  /** Pulsaciones que no correspondían a ninguna figura. */
  extra: number;
  ok: boolean;
}

/**
 * Compara cuándo se tocó con cuándo tocaba (segundos desde el primer pulso). Cada figura se
 * empareja con la pulsación más cercana que no se haya usado, dentro de ±`window`.
 */
export function judgeRhythm(
  expected: readonly number[],
  taps: readonly number[],
  window = 0.18,
): RhythmResult {
  const used = new Set<number>();
  const hits = expected.map((t) => {
    let best = -1;
    let bestErr = Infinity;
    taps.forEach((tap, i) => {
      const err = Math.abs(tap - t);
      if (!used.has(i) && err <= window && err < bestErr) {
        best = i;
        bestErr = err;
      }
    });
    if (best >= 0) used.add(best);
    return best >= 0;
  });
  const extra = taps.length - used.size;
  return { hits, extra, ok: hits.every(Boolean) && extra <= 1 };
}

/** Estrellas de una lección según los ejercicios acertados a la primera. */
export function lessonStars(firstTry: number, total: number): 1 | 2 | 3 {
  const r = total ? firstTry / total : 1;
  return r >= 0.9 ? 3 : r >= 0.7 ? 2 : 1;
}
