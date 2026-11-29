import Dexie, { type EntityTable } from 'dexie';
import type { HandChoice, PracticeMode } from '../core/practice/session';
import type { Song } from '../core/song/types';
import { DEFAULT_PROFILE_ID } from '../state/profiles';

/** Canción importada: el resultado ya leído y el archivo original (para la partitura o reimportar). */
export interface StoredSong {
  id: string;
  song: Song;
  fileName: string;
  file: Uint8Array;
  /** Date.now() al importarla. */
  addedAt: number;
}

/** Una canción tocada de principio a fin en modo espera o ritmo. */
export interface PracticeRecord {
  id?: number;
  /** Perfil de quien tocó. */
  profileId: string;
  songId: string;
  songTitle: string;
  mode: Exclude<PracticeMode, 'listen'>;
  hands: HandChoice;
  speed: number;
  accuracy: number;
  stars: 0 | 1 | 2 | 3;
  hits: number;
  misses: number;
  wrong: number;
  total: number;
  bestStreak: number;
  meanOffsetMs: number | null;
  /** Date.now() al terminar. */
  date: number;
}

/** Lo practicado en un día (fecha local AAAA-MM-DD) por un perfil. */
export interface PracticeDay {
  profileId: string;
  date: string;
  /** Segundos con la canción en marcha. */
  seconds: number;
  /** Notas acertadas. */
  hits: number;
}

class TecleaDb extends Dexie {
  songs!: EntityTable<StoredSong, 'id'>;
  sessions!: EntityTable<PracticeRecord, 'id'>;
  /** Versión 1, sin perfiles: solo se lee para pasarla a `practiceDays`. */
  days!: EntityTable<Omit<PracticeDay, 'profileId'>, 'date'>;
  practiceDays!: Dexie.Table<PracticeDay, [string, string]>;

  constructor() {
    super('teclea');
    this.version(1).stores({
      songs: 'id, addedAt',
      sessions: '++id, songId, date',
      days: 'date',
    });
    // Versión 2: perfiles. El progreso que ya había pasa al perfil principal.
    this.version(2)
      .stores({
        sessions: '++id, songId, date, profileId',
        practiceDays: '[profileId+date], profileId',
      })
      .upgrade(async (tx) => {
        await tx
          .table('sessions')
          .toCollection()
          .modify((r: { profileId?: string }) => {
            r.profileId ??= DEFAULT_PROFILE_ID;
          });
        const old = (await tx.table('days').toArray()) as Omit<PracticeDay, 'profileId'>[];
        await tx.table('practiceDays').bulkPut(old.map((d) => ({ ...d, profileId: DEFAULT_PROFILE_ID })));
      });
  }
}

/** Base de datos local (IndexedDB). En la app de escritorio vive en la carpeta de datos de Teclea. */
export const db = new TecleaDb();
