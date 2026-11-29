import { isBlackKey } from '../music/notes';
import type { Exercise, KeyRange } from './exercises';
import type { Clef } from './staff';

/** Lecciones del modo «Aprende», para niños de 6 a 10 años que empiezan desde cero. */

export type Visual =
  | { kind: 'keyboard'; range: KeyRange; marked?: number[]; labels?: boolean }
  | { kind: 'staff'; clef: Clef; pitches: number[]; labels?: boolean }
  | { kind: 'rhythm'; pattern: number[] }
  | { kind: 'hands' };

export interface Card {
  title: string;
  text: string;
  visual?: Visual;
}

export interface Lesson {
  id: string;
  unit: number;
  title: string;
  /** Una línea para la tarjeta del camino. */
  summary: string;
  cards: Card[];
  /** Crea los ejercicios (otros cada vez que se repite la lección). */
  make(rand: () => number): Exercise[];
}

export const UNITS = [
  { n: 1, title: 'El teclado' },
  { n: 2, title: 'Las notas' },
  { n: 3, title: 'Leer partituras' },
  { n: 4, title: 'Ritmo y teclas negras' },
] as const;

/** Nombres de las 7 notas blancas y su posición dentro de la octava. */
export const WHITE_NAMES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const;
export type WhiteName = (typeof WHITE_NAMES)[number];
const WHITE_PC: Record<WhiteName, number> = { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
const BLACK_NAMES: Record<number, [string, string]> = {
  1: ['Do♯', 'Re♭'],
  3: ['Re♯', 'Mi♭'],
  6: ['Fa♯', 'Sol♭'],
  8: ['Sol♯', 'La♭'],
  10: ['La♯', 'Si♭'],
};

const pc = (p: number) => ((p % 12) + 12) % 12;
/** Nombre de una tecla blanca sin octava. */
export const whiteName = (p: number): WhiteName => WHITE_NAMES[[0, 2, 4, 5, 7, 9, 11].indexOf(pc(p))] ?? 'Do';
const keysIn = ([a, b]: KeyRange, test: (p: number) => boolean) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(test);

/** Generador pseudoaleatorio con semilla (para que se puedan repetir los mismos ejercicios). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)]!;
function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** Elige `n` cosas sin repetir la misma dos veces seguidas. */
function series<T>(xs: readonly T[], n: number, rand: () => number): T[] {
  const out: T[] = [];
  while (out.length < n) {
    const x = pick(xs, rand);
    if (xs.length > 1 && x === out[out.length - 1]) continue;
    out.push(x);
  }
  return out;
}
/** Opciones para elegir: la respuesta y otras `n − 1` del conjunto, desordenadas. */
function choicesFor(answer: string, pool: readonly string[], n: number, rand: () => number): string[] {
  const others = shuffle(
    pool.filter((x) => x !== answer),
    rand,
  ).slice(0, n - 1);
  return shuffle([answer, ...others], rand);
}

const TWO_OCTAVES: KeyRange = [60, 83];
const WIDE: KeyRange = [48, 83];
const FULL: KeyRange = [36, 96];
const C_POSITION: KeyRange = [60, 72];

function findWhite(name: WhiteName, range: KeyRange, labels = false): Exercise {
  const keys = keysIn(range, (p) => pc(p) === WHITE_PC[name]);
  return {
    kind: 'findKey',
    prompt: `Toca un ${name}`,
    accept: (p) => pc(p) === WHITE_PC[name],
    hint: keys,
    range,
    labels,
  };
}

function nameWhite(names: readonly WhiteName[], rand: () => number, range = TWO_OCTAVES): Exercise {
  const name = pick(names, rand);
  const pitch = pick(
    keysIn(range, (p) => pc(p) === WHITE_PC[name]),
    rand,
  );
  return {
    kind: 'nameKey',
    prompt: '¿Cómo se llama la tecla que brilla?',
    pitch,
    answer: name,
    choices: choicesFor(name, names, Math.min(4, names.length), rand),
    range,
  };
}

function readNotes(pitches: number[], clef: Clef, n: number, rand: () => number): Exercise[] {
  const pool = WHITE_NAMES as readonly string[];
  return series(pitches, n, rand).map((pitch) => ({
    kind: 'readNote' as const,
    prompt: '¿Qué nota es? Tócala o elige su nombre',
    pitch,
    clef,
    answer: whiteName(pitch),
    choices: choicesFor(whiteName(pitch), pool, 4, rand),
    range: clef === 'treble' ? ([60, 83] as KeyRange) : ([43, 64] as KeyRange),
  }));
}

export const LESSONS: Lesson[] = [
  {
    id: 'blancas-negras',
    unit: 1,
    title: 'Blancas y negras',
    summary: 'Conoce las dos clases de teclas',
    cards: [
      {
        title: '¡Hola, pianista!',
        text: 'Tu teclado tiene teclas blancas y teclas negras. Las negras son más cortas y están un poco más atrás.',
        visual: { kind: 'keyboard', range: TWO_OCTAVES },
      },
    ],
    make: (rand) =>
      series(['black', 'white'] as const, 6, rand).map((kind) => ({
        kind: 'findKey',
        prompt: kind === 'black' ? 'Toca una tecla negra' : 'Toca una tecla blanca',
        accept: (p: number) => isBlackKey(p) === (kind === 'black'),
        hint: keysIn(TWO_OCTAVES, (p) => isBlackKey(p) === (kind === 'black')),
        range: TWO_OCTAVES,
        labels: false,
      })),
  },
  {
    id: 'grupos',
    unit: 1,
    title: 'Grupos de negras',
    summary: 'Las negras van de 2 en 2 y de 3 en 3',
    cards: [
      {
        title: 'Grupitos de 2 y de 3',
        text: 'Mira las teclas negras: van juntas en grupos de 2 y grupos de 3, una y otra vez. ¡Son tu mapa del teclado!',
        visual: { kind: 'keyboard', range: TWO_OCTAVES, marked: keysIn(TWO_OCTAVES, (p) => isBlackKey(p)) },
      },
    ],
    make: (rand) =>
      series([2, 3] as const, 6, rand).map((g) => {
        const inGroup = (p: number) => (g === 2 ? [1, 3] : [6, 8, 10]).includes(pc(p));
        return {
          kind: 'findKey',
          prompt: `Toca una negra de un grupo de ${g}`,
          accept: inGroup,
          hint: keysIn(TWO_OCTAVES, inGroup),
          range: TWO_OCTAVES,
          labels: false,
        };
      }),
  },
  {
    id: 'donde-do',
    unit: 1,
    title: '¿Dónde está Do?',
    summary: 'Encuentra todos los Do y el Do central',
    cards: [
      {
        title: 'Do vive junto al grupo de 2',
        text: 'Do es la tecla blanca que está justo a la izquierda de las dos negras. ¡Hay un Do en cada grupo de 2!',
        visual: { kind: 'keyboard', range: TWO_OCTAVES, marked: [60, 72], labels: true },
      },
      {
        title: 'El Do central',
        text: 'En el medio de tu teclado está el Do central. Es el Do más importante: ahí empiezan muchas canciones.',
        visual: { kind: 'keyboard', range: FULL, marked: [60] },
      },
    ],
    make: () => [
      findWhite('Do', WIDE),
      findWhite('Do', WIDE),
      findWhite('Do', WIDE),
      findWhite('Do', WIDE),
      {
        kind: 'findKey',
        prompt: 'Toca el Do central',
        accept: (p) => p === 60,
        hint: [60],
        range: FULL,
        labels: false,
      },
      {
        kind: 'findKey',
        prompt: 'Otra vez: ¡el Do central!',
        accept: (p) => p === 60,
        hint: [60],
        range: FULL,
        labels: false,
      },
    ],
  },
  {
    id: 'do-re-mi',
    unit: 2,
    title: 'Do, Re, Mi',
    summary: 'Las tres notas del grupo de 2',
    cards: [
      {
        title: 'Do, Re, Mi',
        text: 'Después de Do vienen Re y Mi. Re está entre las dos negras y Mi justo a su derecha.',
        visual: { kind: 'keyboard', range: TWO_OCTAVES, marked: [60, 62, 64], labels: true },
      },
    ],
    make: (rand) => [
      ...series(['Do', 'Re', 'Mi'] as const, 5, rand).map((n) => findWhite(n, TWO_OCTAVES)),
      ...Array.from({ length: 3 }, () => nameWhite(['Do', 'Re', 'Mi'], rand)),
    ],
  },
  {
    id: 'fa-sol',
    unit: 2,
    title: 'Fa y Sol',
    summary: 'Las notas del grupo de 3',
    cards: [
      {
        title: 'Fa y Sol',
        text: 'Fa está justo a la izquierda de las tres negras, y después viene Sol. Ya conoces cinco notas: Do, Re, Mi, Fa y Sol.',
        visual: { kind: 'keyboard', range: TWO_OCTAVES, marked: [65, 67], labels: true },
      },
    ],
    make: (rand) => [
      ...series(['Fa', 'Sol', 'Fa', 'Sol', 'Do', 'Re', 'Mi'] as const, 5, rand).map((n) =>
        findWhite(n, TWO_OCTAVES),
      ),
      ...Array.from({ length: 3 }, () => nameWhite(['Do', 'Re', 'Mi', 'Fa', 'Sol'], rand)),
    ],
  },
  {
    id: 'la-si',
    unit: 2,
    title: 'La, Si y otra vez Do',
    summary: 'Las 7 notas blancas',
    cards: [
      {
        title: 'Las siete notas',
        text: 'Después de Sol vienen La y Si… ¡y luego otra vez Do! Do, Re, Mi, Fa, Sol, La, Si: se repiten por todo el teclado.',
        visual: { kind: 'keyboard', range: TWO_OCTAVES, labels: true },
      },
    ],
    make: (rand) => [
      ...series(WHITE_NAMES, 5, rand).map((n) => findWhite(n, TWO_OCTAVES)),
      ...Array.from({ length: 3 }, () => nameWhite(WHITE_NAMES, rand)),
    ],
  },
  {
    id: 'dedos',
    unit: 2,
    title: 'Tus dedos',
    summary: 'Cada dedo tiene un número',
    cards: [
      {
        title: 'Cada dedo, un número',
        text: 'El pulgar es el 1, el índice el 2, el corazón el 3, el anular el 4 y el meñique el 5. ¡En las dos manos!',
        visual: { kind: 'hands' },
      },
      {
        title: 'La posición de Do',
        text: 'Pon el pulgar derecho en el Do central. Cada dedo descansa en una tecla: Do, Re, Mi, Fa y Sol.',
        visual: { kind: 'keyboard', range: C_POSITION, marked: [60, 62, 64, 65, 67], labels: true },
      },
    ],
    make: (rand) => {
      const pos = [60, 62, 64, 65, 67];
      const seq = (pitches: number[], prompt: string): Exercise => ({
        kind: 'sequence',
        prompt,
        pitches,
        fingers: pitches.map((p) => pos.indexOf(p) + 1),
        range: C_POSITION,
      });
      const random = Array.from({ length: 5 }, () => pick(pos, rand));
      return [
        seq(pos, 'Sube: dedos 1, 2, 3, 4 y 5'),
        seq([...pos].reverse(), 'Baja: dedos 5, 4, 3, 2 y 1'),
        seq([60, 62, 64, 62, 60], 'Do, Re, Mi y vuelta'),
        seq([64, 65, 67, 65, 64], 'Mi, Fa, Sol y vuelta'),
        seq(random, 'Sigue los números de los dedos'),
      ];
    },
  },
  {
    id: 'clave-sol',
    unit: 3,
    title: 'El pentagrama',
    summary: 'Clave de Sol: de Do a Sol',
    cards: [
      {
        title: 'Cinco líneas',
        text: 'La música se escribe en el pentagrama: 5 líneas y 4 espacios. Cuanto más arriba está la nota, más aguda suena.',
        visual: { kind: 'staff', clef: 'treble', pitches: [60, 62, 64, 65, 67], labels: true },
      },
      {
        title: 'El Do central en la partitura',
        text: 'El Do central lleva una rayita propia por debajo del pentagrama. Las demás notas van subiendo: línea, espacio, línea…',
        visual: { kind: 'staff', clef: 'treble', pitches: [60], labels: true },
      },
    ],
    make: (rand) => readNotes([60, 62, 64, 65, 67], 'treble', 7, rand),
  },
  {
    id: 'clave-sol-2',
    unit: 3,
    title: 'Más notas en clave de Sol',
    summary: 'De Do central a Do agudo',
    cards: [
      {
        title: 'Seguimos subiendo',
        text: 'Después de Sol vienen La, Si y el Do agudo, que está en el tercer espacio del pentagrama.',
        visual: { kind: 'staff', clef: 'treble', pitches: [67, 69, 71, 72], labels: true },
      },
    ],
    make: (rand) => readNotes([60, 62, 64, 65, 67, 69, 71, 72], 'treble', 8, rand),
  },
  {
    id: 'clave-fa',
    unit: 3,
    title: 'Clave de Fa',
    summary: 'Las notas de la mano izquierda',
    cards: [
      {
        title: 'La clave de la mano izquierda',
        text: 'Las notas graves, las de la mano izquierda, se escriben en clave de Fa. Aquí el Do central está arriba, con su rayita.',
        visual: { kind: 'staff', clef: 'bass', pitches: [48, 50, 52, 53, 55, 57, 59, 60], labels: true },
      },
    ],
    make: (rand) => readNotes([48, 50, 52, 53, 55, 57, 59, 60], 'bass', 7, rand),
  },
  {
    id: 'ritmo',
    unit: 4,
    title: 'Negra, blanca y redonda',
    summary: 'Cuánto dura cada nota',
    cards: [
      {
        title: 'Cada figura dura un tiempo distinto',
        text: 'La negra dura 1 tiempo, la blanca 2 y la redonda 4. Los tiempos son como los pasos de un reloj: tic, tic, tic.',
        visual: { kind: 'rhythm', pattern: [1, 2, 4] },
      },
      {
        title: 'Toca al ritmo',
        text: 'Primero suenan 4 clics para contar. Después toca una tecla, la que quieras, al empezar cada figura.',
        visual: { kind: 'rhythm', pattern: [1, 1, 2] },
      },
    ],
    make: (rand) => [
      { kind: 'rhythm', prompt: 'Cuatro negras', pattern: [1, 1, 1, 1], bpm: 72 },
      { kind: 'rhythm', prompt: 'Dos blancas', pattern: [2, 2], bpm: 72 },
      ...shuffle(
        [
          [1, 1, 2],
          [2, 1, 1],
          [1, 2, 1],
          [4, 1, 1, 2],
        ],
        rand,
      ).map((pattern) => ({ kind: 'rhythm' as const, prompt: 'Toca este ritmo', pattern, bpm: 72 })),
    ],
  },
  {
    id: 'sostenidos',
    unit: 4,
    title: 'Sostenidos y bemoles',
    summary: 'Los nombres de las teclas negras',
    cards: [
      {
        title: 'Las negras también tienen nombre',
        text: 'El sostenido (♯) sube a la tecla de la derecha: Do♯ es la negra después de Do. El bemol (♭) baja a la de la izquierda: Re♭ es la negra antes de Re.',
        visual: { kind: 'keyboard', range: [60, 71], marked: [61], labels: true },
      },
      {
        title: '¡Dos nombres, una tecla!',
        text: 'Do♯ y Re♭ son la misma tecla. Cada tecla negra tiene un nombre con ♯ y otro con ♭.',
        visual: { kind: 'keyboard', range: [60, 71], marked: [61, 63, 66, 68, 70] },
      },
    ],
    make: (rand) =>
      series([1, 3, 6, 8, 10], 6, rand).map((k) => {
        const names = BLACK_NAMES[k]!;
        const name = pick(names, rand);
        return {
          kind: 'findKey' as const,
          prompt: `Toca ${name}`,
          accept: (p: number) => pc(p) === k,
          hint: keysIn(TWO_OCTAVES, (p) => pc(p) === k),
          range: TWO_OCTAVES,
          labels: true,
        };
      }),
  },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
