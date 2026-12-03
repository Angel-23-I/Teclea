import { useEffect, useMemo, useRef, useState } from 'react';
import { LESSONS, UNITS, lessonById } from '../../core/kids/lessons';
import type { HandChoice } from '../../core/practice/session';
import type { Song } from '../../core/song/types';
import { isUnlocked, useKids } from '../../state/kids';
import { useLibrary } from '../../state/library';
import { useCurrentProfile } from '../../state/profiles';
import { LessonPlayer } from './LessonPlayer';

const LEVEL_LABEL = { 1: 'Para empezar', 2: 'Un poco más', 3: 'Reto' } as const;

/** Botones de tocar: naranja la derecha, azul la izquierda, y el principal para las dos manos. */
const handBtn = (hands: HandChoice) =>
  `self-start rounded-2xl px-4 py-2 font-display font-bold ${
    hands === 'both'
      ? 'bg-[#ff7a45] text-white shadow-[0_3px_0_#d9592a] hover:bg-[#ff8a5b]'
      : hands === 'left'
        ? 'border-2 border-[#9ccbe6] bg-[#eaf5fc] text-[#1d6f9c] hover:bg-[#dbeefa]'
        : 'border-2 border-[#f5c39c] bg-[#fff1e6] text-[#b4531a] hover:bg-[#ffe6d2]'
  }`;

function Stars({ n, size = 'text-lg' }: { n: number; size?: string }) {
  return (
    <span className={`${size} leading-none`} aria-label={`${n} de 3 estrellas`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'text-[#fbbf24]' : 'text-[#eadfcb]'} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
      <rect x="4" y="9" width="12" height="8" rx="2" fill="currentColor" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/**
 * «Aprende»: el camino de lecciones para niños, sus canciones y el reproductor de lecciones.
 * Ocupa toda la ventana, con un estilo más claro y alegre que el resto de Teclea.
 */
export function KidsScreen({
  onClose,
  onPlaySong,
}: {
  onClose: () => void;
  onPlaySong: (song: Song, hands: HandChoice) => void;
}) {
  const profile = useCurrentProfile();
  const allStars = useKids((k) => k.stars[profile.id]);
  const stars = allStars ?? {};
  const library = useLibrary((l) => l.songs);
  const songs = useMemo(
    () => library.filter((s) => s.level != null).sort((a, b) => a.level! - b.level!),
    [library],
  );
  const [lessonId, setLessonId] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lesson = lessonId ? lessonById(lessonId) : undefined;
  const totalStars = LESSONS.reduce((s, l) => s + (stars[l.id] ?? 0), 0);
  const nextIndex = LESSONS.findIndex((l) => !(stars[l.id] ?? 0));

  useEffect(() => {
    if (!lessonId) closeRef.current?.focus();
  }, [lessonId]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lessonId) setLessonId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lessonId, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aprende a tocar"
      className="fixed inset-0 z-30 overflow-auto bg-[#fff6e8] text-[#2b2340]"
    >
      {lesson ? (
        <LessonPlayer
          key={lesson.id}
          lesson={lesson}
          nextLesson={LESSONS[LESSONS.indexOf(lesson) + 1] ?? null}
          onExit={() => setLessonId(null)}
          onNext={() => setLessonId(LESSONS[LESSONS.indexOf(lesson) + 1]?.id ?? null)}
        />
      ) : (
        <div className="mx-auto flex max-w-[1080px] flex-col gap-8 px-6 py-6">
          <header className="flex flex-wrap items-center gap-4">
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="rounded-2xl border-2 border-[#f0dcc0] bg-white px-4 py-2 font-display font-bold hover:bg-[#fff3e2]"
            >
              ← Volver a Teclea
            </button>
            <div className="flex-1">
              <h1 className="font-display text-[34px] leading-tight font-extrabold">
                ¡Hola, {profile.name}!
              </h1>
              <p className="text-lg text-[#6b6280]">
                Aprende a tocar paso a paso. Cada lección dura unos minutos.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2 font-display text-xl font-bold shadow-sm">
              <span className="text-[#fbbf24]" aria-hidden="true">
                ★
              </span>
              {totalStars}{' '}
              <span className="text-base font-semibold text-[#6b6280]">de {LESSONS.length * 3}</span>
            </div>
          </header>

          {UNITS.map((u) => (
            <section key={u.n} className="flex flex-col gap-3" aria-labelledby={`unit-${u.n}`}>
              <h2 id={`unit-${u.n}`} className="font-display text-2xl font-extrabold">
                <span className="mr-2 text-[#ff7a45]">{u.n}</span>
                {u.title}
              </h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
                {LESSONS.filter((l) => l.unit === u.n).map((l) => {
                  const n = LESSONS.indexOf(l) + 1;
                  const open = isUnlocked(stars, l.id);
                  const s = stars[l.id] ?? 0;
                  const isNext = LESSONS.indexOf(l) === nextIndex;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      disabled={!open}
                      onClick={() => setLessonId(l.id)}
                      className={`flex items-start gap-3 rounded-3xl border-2 bg-white p-4 text-left transition-transform ${
                        open ? 'hover:-translate-y-0.5 hover:shadow-md' : 'cursor-not-allowed opacity-55'
                      } ${isNext ? 'border-[#ff7a45] shadow-[0_0_0_4px_#ffe3cf]' : 'border-[#f0dcc0]'}`}
                    >
                      <span
                        className={`grid size-12 shrink-0 place-items-center rounded-full font-display text-xl font-extrabold ${
                          s
                            ? 'bg-[#fbbf24] text-white'
                            : open
                              ? 'bg-[#ffe3cf] text-[#c2410c]'
                              : 'bg-[#eee4d4] text-[#9a93ab]'
                        }`}
                      >
                        {open ? n : <LockIcon />}
                      </span>
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="font-display text-lg leading-tight font-bold">{l.title}</span>
                        <span className="text-[15px] leading-snug text-[#6b6280]">{l.summary}</span>
                        {open && <Stars n={s} />}
                        {isNext && <span className="text-sm font-bold text-[#c2410c]">¡Te toca!</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <section className="flex flex-col gap-3" aria-labelledby="kid-songs">
            <h2 id="kid-songs" className="font-display text-2xl font-extrabold">
              <span className="mr-2 text-[#ff7a45]">♪</span>
              Mis canciones
            </h2>
            <p className="text-[17px] text-[#6b6280]">
              Las notas caen sobre el teclado y la canción te espera hasta que tocas la nota correcta. En las
              canciones a dos manos: primero cada mano sola y, cuando te salgan, ¡las dos juntas!
            </p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
              {songs.map((song) => (
                <div
                  key={song.id}
                  className="flex flex-col gap-2 rounded-3xl border-2 border-[#f0dcc0] bg-white p-4"
                >
                  <span className="text-sm font-bold text-[#c2410c]">{LEVEL_LABEL[song.level!]}</span>
                  <span className="font-display text-lg leading-tight font-bold">{song.title}</span>
                  <span className="text-[14px] text-[#6b6280]">{song.composer}</span>
                  {song.tracks.some((t) => t.role === 'left') ? (
                    <div
                      className="mt-1 flex flex-wrap gap-2"
                      role="group"
                      aria-label={`Tocar ${song.title}`}
                    >
                      <button
                        type="button"
                        onClick={() => onPlaySong(song, 'right')}
                        className={handBtn('right')}
                      >
                        Derecha
                      </button>
                      <button
                        type="button"
                        onClick={() => onPlaySong(song, 'left')}
                        className={handBtn('left')}
                      >
                        Izquierda
                      </button>
                      <button
                        type="button"
                        onClick={() => onPlaySong(song, 'both')}
                        className={handBtn('both')}
                      >
                        Dos manos
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPlaySong(song, 'right')}
                      className={handBtn('both')}
                    >
                      Tocar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
