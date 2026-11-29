import { create } from 'zustand';
import { dayKey } from '../core/progress/stats';
import { db, type PracticeDay, type PracticeRecord } from '../storage/db';
import { currentProfileId, useProfiles } from './profiles';

interface ProgressState {
  /** Perfil cuyo progreso está cargado. */
  profileId: string | null;
  days: PracticeDay[];
  sessions: PracticeRecord[];
  loaded: boolean;
  /** Lee el progreso del perfil actual. */
  load(): Promise<void>;
  /** Suma tiempo y aciertos al día de hoy del perfil actual (en memoria y en la base de datos). */
  addTime(seconds: number, hits: number, at?: number, profileId?: string): Promise<void>;
  addSession(record: Omit<PracticeRecord, 'id' | 'profileId'>): Promise<void>;
  /** Borra el historial (días y canciones tocadas) del perfil actual. */
  clear(): Promise<void>;
}

export const useProgress = create<ProgressState>()((set, get) => ({
  profileId: null,
  days: [],
  sessions: [],
  loaded: false,

  load: async () => {
    const profileId = currentProfileId();
    try {
      const [days, sessions] = await Promise.all([
        db.practiceDays.where('profileId').equals(profileId).toArray(),
        db.sessions.where('profileId').equals(profileId).sortBy('date'),
      ]);
      if (currentProfileId() !== profileId) return; // se cambió de perfil mientras tanto
      set({ profileId, days, sessions, loaded: true });
    } catch (e) {
      console.error('No se pudo leer el progreso', e);
      set({ profileId, days: [], sessions: [], loaded: true });
    }
  },

  addTime: async (seconds, hits, at = Date.now(), profileId = currentProfileId()) => {
    if (seconds <= 0 && hits <= 0) return;
    const date = dayKey(at);
    if (get().profileId === profileId) {
      const prev = get().days.find((d) => d.date === date);
      const day: PracticeDay = {
        profileId,
        date,
        seconds: (prev?.seconds ?? 0) + seconds,
        hits: (prev?.hits ?? 0) + hits,
      };
      set({ days: [...get().days.filter((d) => d.date !== date), day] });
    }
    try {
      await db.transaction('rw', db.practiceDays, async () => {
        const stored = await db.practiceDays.get([profileId, date]);
        await db.practiceDays.put({
          profileId,
          date,
          seconds: (stored?.seconds ?? 0) + seconds,
          hits: (stored?.hits ?? 0) + hits,
        });
      });
    } catch (e) {
      console.error('No se pudo guardar el tiempo practicado', e);
    }
  },

  addSession: async (record) => {
    const full = { ...record, profileId: currentProfileId() };
    let id: number | undefined;
    try {
      id = await db.sessions.add(full);
    } catch (e) {
      console.error('No se pudo guardar la sesión', e);
    }
    if (get().profileId === full.profileId) set({ sessions: [...get().sessions, { ...full, id }] });
  },

  clear: async () => {
    const profileId = currentProfileId();
    set({ days: [], sessions: [] });
    try {
      await Promise.all([
        db.practiceDays.where('profileId').equals(profileId).delete(),
        db.sessions.where('profileId').equals(profileId).delete(),
      ]);
    } catch (e) {
      console.error('No se pudo borrar el progreso', e);
    }
  },
}));

// Al cambiar de perfil, se carga su progreso.
useProfiles.subscribe((s, prev) => {
  if (s.currentId !== prev.currentId) void useProgress.getState().load();
});

/** Borra todo el historial de un perfil (al eliminarlo). */
export async function deleteProfileProgress(profileId: string): Promise<void> {
  try {
    await Promise.all([
      db.practiceDays.where('profileId').equals(profileId).delete(),
      db.sessions.where('profileId').equals(profileId).delete(),
    ]);
  } catch (e) {
    console.error('No se pudo borrar el progreso del perfil', e);
  }
}
