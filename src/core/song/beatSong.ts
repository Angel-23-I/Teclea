import { measureStartsInQuarters } from './measures';
import { averagePitch, sortNotes, type Finger, type Hand, type Song, type SongNote } from './types';

/** [nota MIDI, inicio en negras, duración en negras, mano, dedo] */
export type BeatNote = [number, number, number, Hand, Finger | null];

export interface BeatSong {
  id: string;
  title: string;
  composer: string;
  bpm: number;
  timeSignature: [number, number];
  /** Negras de anacrusa antes del primer compás completo. */
  pickup: number;
  level?: 1 | 2 | 3;
  notes: BeatNote[];
}

export const R: Hand = 'right';
export const L: Hand = 'left';

export function sequence(list: [number, number, Finger | null][], hand: Hand, start = 0): BeatNote[] {
  const out: BeatNote[] = [];
  let b = start;
  for (const [pitch, dur, finger] of list) {
    out.push([pitch, b, dur, hand, finger]);
    b += dur;
  }
  return out;
}

export function buildSong(def: BeatSong): Song {
  const spq = 60 / def.bpm;
  const notes: SongNote[] = sortNotes(
    def.notes.map(([pitch, beat, dur, hand, finger]) => ({
      pitch,
      start: beat * spq,
      duration: dur * spq * 0.96,
      hand,
      track: hand === 'right' ? 0 : 1,
      finger,
    })),
  );
  const duration = Math.max(...notes.map((n) => n.start + n.duration));
  const [beats, beatType] = def.timeSignature;
  const right = notes.filter((n) => n.track === 0);
  const left = notes.filter((n) => n.track === 1);
  return {
    id: def.id,
    title: def.title,
    composer: def.composer,
    source: 'builtin',
    tracks: [
      { name: 'Mano derecha', role: 'right', noteCount: right.length, averagePitch: averagePitch(right) },
      // Canciones solo para la mano derecha: sin pista vacía de la izquierda.
      ...(left.length
        ? [
            {
              name: 'Mano izquierda',
              role: 'left' as const,
              noteCount: left.length,
              averagePitch: averagePitch(left),
            },
          ]
        : []),
    ],
    notes,
    measures: [
      ...(def.pickup ? [0] : []),
      ...measureStartsInQuarters([{ quarter: 0, beats, beatType }], duration / spq - def.pickup).map(
        (q) => (q + def.pickup) * spq,
      ),
    ].filter((t) => t <= duration),
    timeSignature: def.timeSignature,
    tempo: [{ time: 0, bpm: def.bpm }],
    duration,
    shiftedNotes: 0,
    warnings: [],
    ...(def.level ? { level: def.level } : {}),
  };
}
