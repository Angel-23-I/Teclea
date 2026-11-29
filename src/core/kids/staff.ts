/** Dónde va cada nota en el pentagrama (para las lecciones de lectura). */

export type Clef = 'treble' | 'bass';
export type Spelling = 'sharp' | 'flat';

const LETTER_OF_PC: Record<Spelling, number[]> = {
  // Índice de letra (Do=0 … Si=6) de cada nota, escribiendo las negras con ♯ o con ♭.
  sharp: [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6],
  flat: [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6],
};
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];

/** Escalón diatónico desde Do-1: Do4 = 35, Re4 = 36… (las negras usan la letra según la grafía). */
export function diatonicStep(pitch: number, spelling: Spelling = 'sharp'): number {
  const pc = ((pitch % 12) + 12) % 12;
  const octave = Math.floor(pitch / 12) - 1;
  return (octave + 1) * 7 + LETTER_OF_PC[spelling][pc]!;
}

/** Escalón de la línea de abajo del pentagrama: Mi4 en clave de Sol, Sol2 en clave de Fa. */
const BOTTOM_LINE: Record<Clef, number> = { treble: diatonicStep(64), bass: diatonicStep(43) };

export interface StaffPosition {
  /** 0 = línea de abajo, 1 = primer espacio, 2 = segunda línea… 8 = línea de arriba. */
  position: number;
  accidental: '♯' | '♭' | null;
  /** Posiciones (pares) de las líneas adicionales que necesita, por debajo o por encima. */
  ledgerLines: number[];
}

export function staffPosition(pitch: number, clef: Clef, spelling: Spelling = 'sharp'): StaffPosition {
  const position = diatonicStep(pitch, spelling) - BOTTOM_LINE[clef];
  const pc = ((pitch % 12) + 12) % 12;
  const natural = NATURAL_PC.includes(pc);
  const ledgerLines: number[] = [];
  for (let p = -2; p >= position; p -= 2) ledgerLines.push(p);
  for (let p = 10; p <= position; p += 2) ledgerLines.push(p);
  return { position, accidental: natural ? null : spelling === 'sharp' ? '♯' : '♭', ledgerLines };
}
