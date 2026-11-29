// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';

describe('base de datos', () => {
  it('pasa el progreso sin perfiles (versión 1) al perfil principal', async () => {
    const v1 = new Dexie('teclea');
    v1.version(1).stores({ songs: 'id, addedAt', sessions: '++id, songId, date', days: 'date' });
    await v1.table('days').put({ date: '2026-11-20', seconds: 300, hits: 40 });
    await v1.table('sessions').add({ songId: 'x', songTitle: 'X', accuracy: 90, date: 1 });
    v1.close();

    const { db } = await import('./db');
    expect(await db.practiceDays.toArray()).toEqual([
      { profileId: 'principal', date: '2026-11-20', seconds: 300, hits: 40 },
    ]);
    const sessions = await db.sessions.toArray();
    expect(sessions[0]).toMatchObject({ songId: 'x', profileId: 'principal' });
  });

  it('cada perfil ve solo su progreso', async () => {
    const { useProfiles } = await import('../state/profiles');
    const { useProgress } = await import('../state/progress');
    const kid = useProfiles.getState().add({ name: 'Lucía', color: '#62d892', icon: 'estrella', kid: true });
    const at = new Date(2026, 10, 24, 10).getTime();

    useProfiles.getState().select(kid.id);
    await useProgress.getState().load();
    await useProgress.getState().addTime(120, 10, at);
    expect(useProgress.getState().days.map((d) => d.seconds)).toEqual([120]);

    useProfiles.getState().select('principal');
    await useProgress.getState().load();
    expect(useProgress.getState().days.some((d) => d.date === '2026-11-24')).toBe(false);

    useProfiles.getState().select(kid.id);
    await useProgress.getState().load();
    expect(useProgress.getState().days).toHaveLength(1);
  });
});
