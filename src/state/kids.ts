import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LESSONS } from '../core/kids/lessons';

interface KidsState {
  /** Estrellas (1–3) de cada lección por perfil. */
  stars: Record<string, Record<string, number>>;
  /** Guarda las estrellas si mejoran las anteriores. */
  record(profileId: string, lessonId: string, stars: number): void;
  clear(profileId: string): void;
}

export const useKids = create<KidsState>()(
  persist(
    (set, get) => ({
      stars: {},
      record: (profileId, lessonId, stars) => {
        const mine = get().stars[profileId] ?? {};
        if ((mine[lessonId] ?? 0) >= stars) return;
        set({ stars: { ...get().stars, [profileId]: { ...mine, [lessonId]: stars } } });
      },
      clear: (profileId) => {
        const rest = { ...get().stars };
        delete rest[profileId];
        set({ stars: rest });
      },
    }),
    { name: 'teclea-aprende' },
  ),
);

/** Una lección está abierta si es la primera o si la anterior tiene al menos una estrella. */
export function isUnlocked(stars: Record<string, number>, lessonId: string): boolean {
  const i = LESSONS.findIndex((l) => l.id === lessonId);
  return i <= 0 || (stars[LESSONS[i - 1]!.id] ?? 0) > 0;
}
