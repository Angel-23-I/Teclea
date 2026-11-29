import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Quien toca: cada perfil tiene su progreso, sus récords y sus lecciones. */
export interface Profile {
  id: string;
  name: string;
  /** Color de fondo del avatar. */
  color: string;
  /** Dibujo del avatar. */
  icon: ProfileIcon;
  /** Perfil de niño o niña: abre «Aprende» al empezar. */
  kid: boolean;
}

export const PROFILE_ICONS = ['nota', 'estrella', 'corazon', 'sol', 'piano', 'luna'] as const;
export type ProfileIcon = (typeof PROFILE_ICONS)[number];

export const DEFAULT_PROFILE_ID = 'principal';
export const PROFILE_COLORS = ['#f3a35b', '#5bb8ea', '#62d892', '#f2656f', '#b48cf2', '#f2cf5b'];

interface ProfilesState {
  profiles: Profile[];
  currentId: string;
  /** Ya se ha elegido perfil en esta sesión (para no volver a preguntar). */
  chosen: boolean;
  add(p: Omit<Profile, 'id'>): Profile;
  update(id: string, p: Partial<Omit<Profile, 'id'>>): void;
  remove(id: string): void;
  select(id: string): void;
}

const newId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const useProfiles = create<ProfilesState>()(
  persist(
    (set, get) => ({
      profiles: [
        { id: DEFAULT_PROFILE_ID, name: 'Principal', color: PROFILE_COLORS[0]!, icon: 'nota', kid: false },
      ],
      currentId: DEFAULT_PROFILE_ID,
      chosen: false,
      add: (p) => {
        const profile: Profile = { ...p, name: p.name.trim() || 'Sin nombre', id: newId() };
        set({ profiles: [...get().profiles, profile] });
        return profile;
      },
      update: (id, p) =>
        set({
          profiles: get().profiles.map((x) =>
            x.id === id ? { ...x, ...p, name: (p.name ?? x.name).trim() || x.name } : x,
          ),
        }),
      remove: (id) => {
        const rest = get().profiles.filter((x) => x.id !== id);
        if (!rest.length) return; // siempre queda al menos uno
        set({ profiles: rest, currentId: get().currentId === id ? rest[0]!.id : get().currentId });
      },
      select: (id) => {
        if (get().profiles.some((x) => x.id === id)) set({ currentId: id, chosen: true });
      },
    }),
    {
      name: 'teclea-perfiles',
      // `chosen` es de esta sesión: al volver a abrir Teclea se pregunta otra vez quién toca.
      partialize: (s) => ({ profiles: s.profiles, currentId: s.currentId }),
    },
  ),
);

export const currentProfileId = () => useProfiles.getState().currentId;

export const useCurrentProfile = (): Profile =>
  useProfiles((s) => s.profiles.find((p) => p.id === s.currentId) ?? s.profiles[0]!);
