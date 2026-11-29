import { L, R, type BeatNote, type BeatSong } from './beatSong';
import type { Finger, Hand } from './types';

/**
 * Canciones tradicionales o de dominio público para empezar, escritas a mano.
 * Notación compacta: «C4/1/1» = Do4, una negra, dedo 1; «F#5/0.5» = Fa#5, una corchea, sin dedo.
 */

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function pitchOf(name: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) throw new Error(`Nota no válida: ${name}`);
  const alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (Number(m[3]) + 1) * 12 + STEPS[m[1]!]! + alter;
}

/** Convierte la notación compacta en notas, una tras otra desde `start` (en negras). */
export function melody(text: string, hand: Hand, start = 0): BeatNote[] {
  const out: BeatNote[] = [];
  let beat = start;
  for (const token of text.trim().split(/\s+/)) {
    const [name, dur, finger] = token.split('/');
    const d = Number(dur);
    if (name !== 'R') out.push([pitchOf(name!), beat, d, hand, finger ? (Number(finger) as Finger) : null]);
    beat += d;
  }
  return out;
}

const ESTRELLITA: BeatSong = {
  id: 'builtin-estrellita',
  title: 'Estrellita, ¿dónde estás?',
  composer: 'Melodía popular francesa',
  bpm: 92,
  timeSignature: [4, 4],
  pickup: 0,
  level: 1,
  notes: [
    ...melody(
      `C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2
       G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2
       C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2`,
      R,
    ),
    ...melody(
      `C3/4/5 F3/2/2 C3/2/5 F3/2/2 C3/2/5 G3/2/1 C3/2/5
       C3/2/5 F3/2/2 C3/2/5 G3/2/1 C3/2/5 F3/2/2 C3/2/5 G3/2/1
       C3/4/5 F3/2/2 C3/2/5 F3/2/2 C3/2/5 G3/2/1 C3/2/5`,
      L,
    ),
  ],
};

const MARTINILLO: BeatSong = {
  id: 'builtin-martinillo',
  title: 'Martinillo',
  composer: 'Canción popular francesa',
  bpm: 100,
  timeSignature: [4, 4],
  pickup: 0,
  level: 1,
  notes: melody(
    `C4/1/1 D4/1/2 E4/1/3 C4/1/1 C4/1/1 D4/1/2 E4/1/3 C4/1/1
     E4/1/3 F4/1/4 G4/2/5 E4/1/3 F4/1/4 G4/2/5
     G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4/1 C4/1 G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4/1 C4/1
     C4/1 G3/1 C4/2 C4/1 G3/1 C4/2`,
    R,
  ),
};

const MARY: BeatSong = {
  id: 'builtin-mary-corderito',
  title: 'Mary tenía un corderito',
  composer: 'Canción infantil tradicional',
  bpm: 100,
  timeSignature: [4, 4],
  pickup: 0,
  level: 1,
  notes: melody(
    `E4/1/3 D4/1/2 C4/1/1 D4/1/2 E4/1/3 E4/1/3 E4/2/3 D4/1/2 D4/1/2 D4/2/2 E4/1/3 G4/1/5 G4/2/5
     E4/1/3 D4/1/2 C4/1/1 D4/1/2 E4/1/3 E4/1/3 E4/1/3 E4/1/3 D4/1/2 D4/1/2 E4/1/3 D4/1/2 C4/4/1`,
    R,
  ),
};

const LUNA_PHRASE = 'C4/1/1 C4/1/1 C4/1/1 D4/1/2 E4/2/3 D4/2/2 C4/1/1 E4/1/3 D4/1/2 D4/1/2 C4/4/1';
const LUNA: BeatSong = {
  id: 'builtin-luz-luna',
  title: 'A la luz de la luna',
  composer: 'Canción popular francesa',
  bpm: 90,
  timeSignature: [4, 4],
  pickup: 0,
  level: 1,
  notes: melody(
    `${LUNA_PHRASE} ${LUNA_PHRASE}
     D4/1 D4/1 D4/1 D4/1 A3/2 A3/2 D4/1 C4/1 B3/1 A3/1 G3/4
     ${LUNA_PHRASE}`,
    R,
  ),
};

const REMA: BeatSong = {
  id: 'builtin-rema-rema',
  title: 'Rema, rema',
  composer: 'Canción infantil tradicional',
  bpm: 100,
  timeSignature: [6, 8],
  pickup: 0,
  level: 1,
  notes: melody(
    `C4/1.5/1 C4/1.5/1 C4/1/1 D4/0.5/2 E4/1.5/3 E4/1/3 D4/0.5/2 E4/1/3 F4/0.5/4 G4/3/5
     C5/0.5 C5/0.5 C5/0.5 G4/0.5 G4/0.5 G4/0.5 E4/0.5 E4/0.5 E4/0.5 C4/0.5 C4/0.5 C4/0.5
     G4/1/5 F4/0.5/4 E4/1/3 D4/0.5/2 C4/3/1`,
    R,
  ),
};

const CUMPLE: BeatSong = {
  id: 'builtin-cumpleanos',
  title: 'Cumpleaños feliz',
  composer: 'Mildred y Patty Hill',
  bpm: 100,
  timeSignature: [3, 4],
  pickup: 1,
  level: 2,
  notes: melody(
    `G4/0.75 G4/0.25 A4/1 G4/1 C5/1 B4/2 G4/0.75 G4/0.25 A4/1 G4/1 D5/1 C5/2
     G4/0.75 G4/0.25 G5/1 E5/1 C5/1 B4/1 A4/1 F5/0.75 F5/0.25 E5/1 C5/1 D5/1 C5/3`,
    R,
  ),
};

const JINGLE_A = 'E4/1/3 E4/1/3 E4/2/3 E4/1/3 E4/1/3 E4/2/3 E4/1/3 G4/1/5 C4/1.5/1 D4/0.5/2 E4/4/3';
const JINGLE_F = 'F4/1/4 F4/1/4 F4/1.5/4 F4/0.5/4 F4/1/4 E4/1/3 E4/1/3 E4/0.5/3 E4/0.5/3';
const JINGLE: BeatSong = {
  id: 'builtin-jingle-bells',
  title: 'Jingle Bells (estribillo)',
  composer: 'James Lord Pierpont',
  bpm: 116,
  timeSignature: [4, 4],
  pickup: 0,
  level: 2,
  notes: [
    ...melody(
      `${JINGLE_A} ${JINGLE_F} E4/1/3 D4/1/2 D4/1/2 E4/1/3 D4/2/2 G4/2/5
       ${JINGLE_A} ${JINGLE_F} G4/1/5 G4/1/5 F4/1/4 D4/1/2 C4/4/1`,
      R,
    ),
    ...melody(
      `C3/4/5 C3/4/5 C3/4/5 C3/4/5 F3/4/2 C3/4/5 G3/4/1 G3/4/1
       C3/4/5 C3/4/5 C3/4/5 C3/4/5 F3/4/2 C3/4/5 G3/4/1 C3/4/5`,
      L,
    ),
  ],
};

const NOCHE_A = 'G4/1.5 A4/0.5 G4/1 E4/3';
const NOCHE: BeatSong = {
  id: 'builtin-noche-paz',
  title: 'Noche de paz',
  composer: 'Franz Xaver Gruber',
  bpm: 72,
  timeSignature: [3, 4],
  pickup: 0,
  level: 2,
  notes: [
    ...melody(
      `${NOCHE_A} ${NOCHE_A} D5/2 D5/1 B4/3 C5/2 C5/1 G4/3
       A4/2 A4/1 C5/1.5 B4/0.5 A4/1 ${NOCHE_A} A4/2 A4/1 C5/1.5 B4/0.5 A4/1 ${NOCHE_A}
       D5/2 D5/1 F5/1.5 D5/0.5 B4/1 C5/3 E5/3 C5/1.5 G4/0.5 E4/1 G4/1.5 F4/0.5 D4/1 C4/3`,
      R,
    ),
    ...melody(
      `C3/3 C3/3 C3/3 C3/3 G2/3 G2/3 C3/3 C3/3 F3/3 F3/3 C3/3 C3/3
       F3/3 F3/3 C3/3 C3/3 G2/3 G2/3 C3/3 C3/3 C3/3 G2/3 C3/3`,
      L,
    ),
  ],
};

const MINUETO_A = `D5/1/5 G4/0.5/1 A4/0.5/2 B4/0.5/3 C5/0.5/4 D5/1/5 G4/1/1 G4/1/1
  E5/1/3 C5/0.5/1 D5/0.5/2 E5/0.5/3 F#5/0.5/4 G5/1/5 G4/1/1 G4/1/1
  C5/1 D5/0.5 C5/0.5 B4/0.5 A4/0.5 B4/1 C5/0.5 B4/0.5 A4/0.5 G4/0.5`;
const MINUETO_LH_A = 'G3/3 B3/3 C4/3 B3/3 A3/3 G3/3';
const MINUETO: BeatSong = {
  id: 'builtin-minueto-sol',
  title: 'Minueto en Sol (simplificado)',
  composer: 'Christian Petzold',
  bpm: 96,
  timeSignature: [3, 4],
  pickup: 0,
  level: 3,
  notes: [
    ...melody(
      `${MINUETO_A} F#4/1 G4/0.5 A4/0.5 B4/0.5 G4/0.5 A4/3
       ${MINUETO_A} A4/1 B4/0.5 A4/0.5 G4/0.5 F#4/0.5 G4/3`,
      R,
    ),
    ...melody(`${MINUETO_LH_A} D4/3 D3/3 ${MINUETO_LH_A} D3/3 G3/3`, L),
  ],
};

export const EXTRA_SONGS: BeatSong[] = [
  ESTRELLITA,
  MARTINILLO,
  MARY,
  LUNA,
  REMA,
  CUMPLE,
  JINGLE,
  NOCHE,
  MINUETO,
];
