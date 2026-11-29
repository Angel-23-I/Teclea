/** Error de importación con un mensaje pensado para mostrar al usuario. */
export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportError';
  }
}

/** Hash FNV-1a de 32 bits: id estable para el mismo archivo importado dos veces. */
export function hashBytes(bytes: Uint8Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]!;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function baseName(fileName: string): string {
  return fileName.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
}

/** Título a partir del nombre de archivo: «fur_Elise-WoO59.mid» → «Fur Elise WoO59». */
export function titleFromFileName(fileName: string): string {
  const t = baseName(fileName).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Sin título';
}
