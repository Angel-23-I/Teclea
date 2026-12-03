import { useEffect, useMemo, useRef, useState } from 'react';
import { MetronomeClick } from '../../audio/metronome';
import {
  judgeRhythm,
  lessonStars,
  rhythmOnsets,
  stepComplete,
  type Exercise,
  type HandStep,
} from '../../core/kids/exercises';
import { seededRandom, whiteName, type Card, type Lesson } from '../../core/kids/lessons';
import { ACCENT } from '../../core/song/beats';
import type { SongNote } from '../../core/song/types';
import { inputHub } from '../../input/setup';
import type { NoteEvent } from '../../input/types';
import { piano, useFrameValue } from '../../playback/usePlayback';
import { useKids } from '../../state/kids';
import { currentProfileId } from '../../state/profiles';
import { useSoundSettings } from '../../state/soundSettings';
import { HandsVisual, KidKeyboard, RhythmFigures, Staff, type KeyMark } from './visuals';

const PRAISE = ['¡Muy bien!', '¡Genial!', '¡Eso es!', '¡Bravo!', '¡Perfecto!', '¡Qué bien lo haces!'];
const btnPrimary =
  'rounded-2xl bg-[#ff7a45] px-6 py-3 font-display text-lg font-bold text-white shadow-[0_4px_0_#d9592a] hover:bg-[#ff8a5b] active:translate-y-[2px] active:shadow-[0_2px_0_#d9592a]';
const btnSoft =
  'rounded-2xl border-2 border-[#f0dcc0] bg-white px-5 py-2.5 font-display text-base font-bold text-[#2b2340] hover:bg-[#fff3e2]';

const isAudio = (e: NoteEvent) => e.source === 'audio-line' || e.source === 'audio-mic';

/** Una nota corta por el piano de la app. */
function playNote(pitch: number, ms = 600) {
  piano.noteOn(pitch, 0.8);
  setTimeout(() => piano.noteOff(pitch), ms);
}
function chime(notes = [72, 76, 79]) {
  notes.forEach((p, i) => setTimeout(() => playNote(p, 260), i * 110));
}

const click = new MetronomeClick();
const clickNote = (accent: boolean): SongNote => ({
  pitch: accent ? ACCENT : 0,
  start: 0,
  duration: 0.05,
  hand: 'right',
  track: -1,
  finger: null,
});

function CardView({ card }: { card: Card }) {
  const v = card.visual;
  return (
    <div className="kid-pop flex flex-col items-center gap-5 text-center">
      <h2 className="font-display text-[32px] leading-tight font-extrabold text-balance">{card.title}</h2>
      <p className="max-w-[640px] text-[21px] leading-snug text-pretty text-[#4b4260]">{card.text}</p>
      {v?.kind === 'keyboard' && (
        <div className="w-full max-w-[820px]">
          <KidKeyboard range={v.range} marked={v.marked} labels={v.labels} />
        </div>
      )}
      {v?.kind === 'staff' && <Staff clef={v.clef} pitches={v.pitches} labels={v.labels} />}
      {v?.kind === 'rhythm' && <RhythmFigures pattern={v.pattern} />}
      {v?.kind === 'hands' && <HandsVisual />}
    </div>
  );
}

type Phase =
  { kind: 'cards'; i: number } | { kind: 'exercise'; i: number } | { kind: 'done'; stars: 1 | 2 | 3 };
type Feedback = { tone: 'ok' | 'bad' | 'info'; text: string } | null;
type RhythmState =
  | { status: 'idle' }
  | { status: 'playing'; t0: number; end: number; taps: number[] }
  | { status: 'judged'; results: boolean[]; ok: boolean };

export function LessonPlayer({
  lesson,
  nextLesson,
  onExit,
  onNext,
}: {
  lesson: Lesson;
  nextLesson: Lesson | null;
  onExit: () => void;
  onNext: () => void;
}) {
  const [seed, setSeed] = useState(() => Date.now());
  const exercises = useMemo(() => lesson.make(seededRandom(seed)), [lesson, seed]);
  const [phase, setPhase] = useState<Phase>({ kind: 'cards', i: 0 });
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [marks, setMarks] = useState<Map<number, KeyMark>>(new Map());
  const [step, setStep] = useState(0); // secuencias y ejercicios a dos manos
  /** Cuándo se tocó cada nota del paso actual (para saber si dos notas fueron «a la vez»). */
  const chordHits = useRef(new Map<number, number>());
  const [rhythm, setRhythm] = useState<RhythmState>({ status: 'idle' });
  const [activeFigure, setActiveFigure] = useState(-1);
  const firstTry = useRef(0);
  const missed = useRef(false);
  const busy = useRef(false);
  /** Ignora lo que llega por audio mientras suena la propia app (con micrófono se oiría a sí misma). */
  const muteAudioUntil = useRef(0);
  const pressed = useFrameValue(
    () => inputHub.pressed(),
    (p) => [...p].join(),
  );

  const ex: Exercise | null = phase.kind === 'exercise' ? exercises[phase.i]! : null;

  const say = (pitch: number, ms?: number) => {
    muteAudioUntil.current = performance.now() + (ms ?? 600) + 250;
    playNote(pitch, ms);
  };

  const resetExercise = () => {
    setFeedback(null);
    setMarks(new Map());
    setStep(0);
    chordHits.current.clear();
    setRhythm({ status: 'idle' });
    setActiveFigure(-1);
    missed.current = false;
    busy.current = false;
  };

  const goTo = (i: number) => {
    resetExercise();
    if (i < exercises.length) setPhase({ kind: 'exercise', i });
    else {
      const stars = lessonStars(firstTry.current, exercises.length);
      useKids.getState().record(currentProfileId(), lesson.id, stars);
      muteAudioUntil.current = performance.now() + 1200;
      chime([72, 76, 79, 84]);
      setPhase({ kind: 'done', stars });
    }
  };

  const correct = (extraMarks?: Map<number, KeyMark>) => {
    if (!missed.current) firstTry.current++;
    busy.current = true;
    if (extraMarks) setMarks(extraMarks);
    setFeedback({ tone: 'ok', text: PRAISE[Math.floor(Math.random() * PRAISE.length)]! });
    muteAudioUntil.current = performance.now() + 900;
    setTimeout(() => chime(), 250);
    const i = phase.kind === 'exercise' ? phase.i : 0;
    setTimeout(() => goTo(i + 1), 1100);
  };

  const wrong = (text: string, m: Map<number, KeyMark>, sound?: number) => {
    missed.current = true;
    setFeedback({ tone: 'bad', text });
    setMarks(m);
    if (sound != null) setTimeout(() => say(sound), 350);
  };

  const answerName = (name: string) => {
    if (!ex || busy.current || (ex.kind !== 'nameKey' && ex.kind !== 'readNote')) return;
    if (name === ex.answer) correct(new Map([[ex.pitch, 'ok']]));
    else
      wrong(
        `No es ${name}. Es la tecla que brilla: escucha cómo suena.`,
        new Map([[ex.pitch, 'hint']]),
        ex.pitch,
      );
  };

  // Lo que se toca (en el teclado de verdad, el del ordenador o el de la pantalla).
  const onNoteRef = useRef<(e: NoteEvent) => void>(() => {});
  onNoteRef.current = (e) => {
    if (e.type !== 'on' || !ex || busy.current) return;
    if (isAudio(e) && performance.now() < muteAudioUntil.current) return;
    const p = e.pitch;
    switch (ex.kind) {
      case 'findKey': {
        if (ex.accept(p)) return correct(new Map([[p, 'ok']]));
        const m = new Map<number, KeyMark>(ex.hint.map((h) => [h, 'hint']));
        m.set(p, 'bad');
        return wrong('¡Casi! Prueba con una de las teclas amarillas.', m);
      }
      case 'nameKey':
        if (p === ex.pitch)
          setFeedback({ tone: 'info', text: '¡Esa es la tecla! Ahora elige su nombre abajo.' });
        return;
      case 'readNote': {
        if (p === ex.pitch) return correct(new Map([[p, 'ok']]));
        const sameName = whiteName(p) === ex.answer && !Number.isNaN(p);
        const m = new Map<number, KeyMark>([
          [p, 'bad'],
          [ex.pitch, 'hint'],
        ]);
        return wrong(
          sameName
            ? `¡Es un ${ex.answer}, pero de otra altura! Busca el que brilla.`
            : 'Esa no es. Mira la tecla que brilla y escucha cómo suena.',
          m,
          ex.pitch,
        );
      }
      case 'sequence': {
        const target = ex.pitches[step]!;
        // Lo que se practica son los dedos: vale la misma nota en cualquier octava.
        if ((((p - target) % 12) + 12) % 12 === 0) {
          if (step + 1 >= ex.pitches.length) return correct(new Map([[p, 'ok']]));
          setStep(step + 1);
          setMarks(new Map([[p, 'ok']]));
          setFeedback(null);
          return;
        }
        return wrong(
          `Ahora toca ${whiteName(target)} con el dedo ${ex.fingers[step]}.`,
          new Map<number, KeyMark>([
            [p, 'bad'],
            [target, 'hint'],
          ]),
        );
      }
      case 'twoHands': {
        const s = ex.steps[step]!;
        if (!s.pitches.includes(p)) {
          chordHits.current.clear();
          const m = new Map<number, KeyMark>(s.pitches.map((q) => [q, 'hint']));
          m.set(p, 'bad');
          return wrong(`Ahora: ${describeStep(s)}.`, m);
        }
        chordHits.current.set(p, e.time / 1000);
        if (stepComplete(s, chordHits.current)) {
          chordHits.current.clear();
          const ok = new Map<number, KeyMark>(s.pitches.map((q) => [q, 'ok']));
          if (step + 1 >= ex.steps.length) return correct(ok);
          setStep(step + 1);
          setMarks(ok);
          setFeedback(null);
          return;
        }
        // Una de las dos ya sonaba hace rato: hay que tocarlas juntas.
        if (s.pitches.some((q) => q !== p && chordHits.current.has(q))) {
          setFeedback({ tone: 'info', text: '¡Casi! Tienen que sonar a la vez, como una palmada.' });
        }
        return;
      }
      case 'rhythm': {
        // Con micrófono, los clics agudos del metrónomo podrían parecer notas.
        if (isAudio(e) && p >= 84) return;
        if (rhythm.status === 'playing') rhythm.taps.push(e.time / 1000 - rhythm.t0);
        return;
      }
    }
  };
  useEffect(() => inputHub.subscribe((e) => onNoteRef.current(e)), []);

  // Ritmo: figura que suena y juicio al terminar.
  useEffect(() => {
    if (rhythm.status !== 'playing' || ex?.kind !== 'rhythm') return;
    const onsets = rhythmOnsets(ex.pattern, ex.bpm);
    let raf = 0;
    const loop = () => {
      const t = performance.now() / 1000 - rhythm.t0;
      let a = -1;
      onsets.forEach((o, i) => {
        if (t >= o - 0.05) a = i;
      });
      setActiveFigure(a);
      if (performance.now() / 1000 > rhythm.end + 0.4) {
        const r = judgeRhythm(onsets, rhythm.taps);
        setRhythm({ status: 'judged', results: r.hits, ok: r.ok });
        setActiveFigure(-1);
        if (r.ok) correct();
        else {
          missed.current = true;
          setFeedback({
            tone: 'bad',
            text:
              r.extra > 1
                ? 'Has tocado de más: una sola vez al empezar cada figura. ¡Otra vez!'
                : 'Casi. Las rojas llegaron tarde o pronto. ¡Otra vez!',
          });
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rhythm, ex]);

  const startRhythm = async () => {
    if (ex?.kind !== 'rhythm') return;
    await piano.unlock().catch(() => undefined);
    click.setVolume(useSoundSettings.getState().metronomeVolume || 0.6);
    const beat = 60 / ex.bpm;
    const now = performance.now() / 1000;
    const t0 = now + 0.3 + 4 * beat;
    const total = ex.pattern.reduce((s, d) => s + d, 0);
    for (let k = 0; k < 4; k++) click.scheduleNote(clickNote(k === 0), t0 - (4 - k) * beat - now);
    for (let b = 0; b < total; b++) click.scheduleNote(clickNote(b === 0), t0 + b * beat - now);
    setFeedback({ tone: 'info', text: 'Escucha: 1, 2, 3, 4… ¡y toca!' });
    setRhythm({ status: 'playing', t0, end: t0 + total * beat, taps: [] });
  };

  const listen = () => {
    if (!ex) return;
    if (ex.kind === 'findKey') {
      const near = [...ex.hint].sort((a, b) => Math.abs(a - 62) - Math.abs(b - 62))[0];
      if (near != null) say(near);
    } else if (ex.kind === 'nameKey' || ex.kind === 'readNote') say(ex.pitch);
    else if (ex.kind === 'sequence') {
      muteAudioUntil.current = performance.now() + ex.pitches.length * 450 + 400;
      ex.pitches.forEach((p, i) => setTimeout(() => playNote(p, 380), i * 450));
    } else if (ex.kind === 'twoHands') {
      muteAudioUntil.current = performance.now() + ex.steps.length * 500 + 400;
      ex.steps.forEach((st, i) => setTimeout(() => st.pitches.forEach((p) => playNote(p, 420)), i * 500));
    }
  };

  const skip = () => {
    missed.current = true;
    if (phase.kind === 'exercise') goTo(phase.i + 1);
  };

  const restart = () => {
    firstTry.current = 0;
    setSeed(Date.now());
    resetExercise();
    setPhase({ kind: 'exercise', i: 0 });
  };

  const total = exercises.length;
  const progress = phase.kind === 'cards' ? 0 : phase.kind === 'exercise' ? phase.i / total : 1;

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center gap-4 px-6 py-4">
        <button type="button" onClick={onExit} aria-label="Salir de la lección" className={`${btnSoft} px-4`}>
          ✕
        </button>
        <div className="font-display text-lg font-bold">{lesson.title}</div>
        <div
          className="ml-2 h-4 flex-1 overflow-hidden rounded-full bg-[#f3e4cc]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={phase.kind === 'exercise' ? phase.i : phase.kind === 'done' ? total : 0}
          aria-label="Avance de la lección"
        >
          <div
            className="h-full rounded-full bg-[#4ade80] transition-[width] duration-500"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-8">
        {phase.kind === 'cards' && (
          <>
            <CardView key={phase.i} card={lesson.cards[phase.i]!} />
            <div className="flex gap-3">
              {phase.i > 0 && (
                <button
                  type="button"
                  className={btnSoft}
                  onClick={() => setPhase({ kind: 'cards', i: phase.i - 1 })}
                >
                  Atrás
                </button>
              )}
              <button
                type="button"
                className={btnPrimary}
                onClick={() =>
                  phase.i + 1 < lesson.cards.length ? setPhase({ kind: 'cards', i: phase.i + 1 }) : goTo(0)
                }
              >
                {phase.i + 1 < lesson.cards.length ? 'Siguiente' : '¡A jugar!'}
              </button>
            </div>
          </>
        )}

        {ex && phase.kind === 'exercise' && (
          <div key={phase.i} className="kid-pop flex w-full max-w-[880px] flex-col items-center gap-5">
            <h2 className="text-center font-display text-[34px] leading-tight font-extrabold text-balance">
              {ex.prompt}
            </h2>

            {ex.kind === 'readNote' && <Staff clef={ex.clef} pitches={[ex.pitch]} />}
            {ex.kind === 'rhythm' && (
              <RhythmFigures
                pattern={ex.pattern}
                active={activeFigure}
                results={rhythm.status === 'judged' ? rhythm.results : undefined}
              />
            )}
            {ex.kind === 'sequence' && (
              <div className="flex gap-2" aria-label="Notas de la serie">
                {ex.pitches.map((p, i) => (
                  <span
                    key={i}
                    className={`grid size-14 place-items-center rounded-2xl border-2 font-display text-lg font-bold ${
                      i < step
                        ? 'border-[#4ade80] bg-[#dcfce7] text-[#166534]'
                        : i === step
                          ? 'border-[#ff7a45] bg-white'
                          : 'border-[#f0dcc0] bg-white text-[#9a93ab]'
                    }`}
                  >
                    {whiteName(p)}
                    <span className="-mt-2 text-[11px] font-semibold">dedo {ex.fingers[i]}</span>
                  </span>
                ))}
              </div>
            )}

            {ex.kind === 'twoHands' && <StepChips steps={ex.steps} current={step} />}

            {ex.kind !== 'rhythm' && (
              <div className="w-full">
                <KidKeyboard
                  range={ex.range}
                  labels={
                    ex.kind === 'findKey' ? ex.labels : ex.kind === 'sequence' || ex.kind === 'twoHands'
                  }
                  marked={ex.kind === 'findKey' ? ex.marked : undefined}
                  marks={
                    ex.kind === 'nameKey'
                      ? new Map([...marks, [ex.pitch, marks.get(ex.pitch) ?? 'target']])
                      : ex.kind === 'sequence'
                        ? new Map([...marks, [ex.pitches[step]!, marks.get(ex.pitches[step]!) ?? 'target']])
                        : ex.kind === 'twoHands'
                          ? new Map([
                              ...marks,
                              ...ex.steps[step]!.pitches.map(
                                (q) => [q, marks.get(q) ?? 'target'] as [number, KeyMark],
                              ),
                            ])
                          : marks
                  }
                  fingers={
                    ex.kind === 'sequence'
                      ? new Map(ex.pitches.map((p, i) => [p, ex.fingers[i]!] as [number, number]))
                      : ex.kind === 'twoHands'
                        ? new Map(
                            ex.steps.flatMap((st) =>
                              st.pitches.map((p, i) => [p, st.fingers[i]!] as [number, number]),
                            ),
                          )
                        : undefined
                  }
                  fingerHands={
                    ex.kind === 'twoHands'
                      ? new Map(
                          ex.steps.flatMap((st) =>
                            st.pitches.map((p, i) => [p, st.hands[i]!] as [number, 'left' | 'right']),
                          ),
                        )
                      : ex.kind === 'sequence' && ex.pitches.every((p) => p < 60)
                        ? new Map(ex.pitches.map((p) => [p, 'left'] as [number, 'left' | 'right']))
                        : ex.kind === 'sequence'
                          ? new Map(ex.pitches.map((p) => [p, 'right'] as [number, 'left' | 'right']))
                          : undefined
                  }
                  pressed={pressed}
                />
              </div>
            )}
            {ex.kind === 'rhythm' && (
              <button
                type="button"
                className={btnPrimary}
                onClick={() => void startRhythm()}
                disabled={rhythm.status === 'playing'}
              >
                {rhythm.status === 'idle' ? 'Empezar' : rhythm.status === 'playing' ? 'Toca…' : 'Otra vez'}
              </button>
            )}

            {(ex.kind === 'nameKey' || ex.kind === 'readNote') && (
              <div className="flex flex-wrap justify-center gap-3">
                {ex.choices.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => answerName(c)}
                    className="min-w-24 rounded-2xl border-2 border-[#f0dcc0] bg-white px-5 py-3 font-display text-xl font-bold hover:bg-[#fff3e2]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            <div className="min-h-9" aria-live="polite">
              {feedback && (
                <p
                  key={feedback.text}
                  className={`kid-pop rounded-2xl px-5 py-2 text-center font-display text-xl font-bold ${
                    feedback.tone === 'ok'
                      ? 'bg-[#dcfce7] text-[#166534]'
                      : feedback.tone === 'bad'
                        ? 'bg-[#fee2e2] text-[#991b1b]'
                        : 'bg-[#fff3e2] text-[#7c4a12]'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              {ex.kind !== 'rhythm' && (
                <button type="button" className={btnSoft} onClick={listen}>
                  🔊 Escuchar
                </button>
              )}
              <button type="button" className={btnSoft} onClick={skip}>
                Saltar
              </button>
            </div>
          </div>
        )}

        {phase.kind === 'done' && (
          <div className="kid-pop flex flex-col items-center gap-5 text-center">
            <div className="flex gap-3" aria-label={`${phase.stars} de 3 estrellas`}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`kid-pop text-[72px] leading-none ${i < phase.stars ? 'text-[#fbbf24]' : 'text-[#eadfcb]'}`}
                  style={{ animationDelay: `${i * 0.15}s` }}
                  aria-hidden="true"
                >
                  ★
                </span>
              ))}
            </div>
            <h2 className="font-display text-[36px] font-extrabold">
              {phase.stars === 3
                ? '¡Lección superada!'
                : phase.stars === 2
                  ? '¡Muy bien!'
                  : '¡Lo has terminado!'}
            </h2>
            <p className="text-xl text-[#4b4260]">
              {firstTry.current} de {total} a la primera.
              {phase.stars < 3 ? ' Repite para conseguir las 3 estrellas.' : ''}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" className={btnSoft} onClick={restart}>
                Repetir
              </button>
              {nextLesson ? (
                <button type="button" className={btnPrimary} onClick={onNext}>
                  Siguiente: {nextLesson.title}
                </button>
              ) : (
                <button type="button" className={btnPrimary} onClick={onExit}>
                  Volver al camino
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const HAND_NAME = { left: 'izquierda', right: 'derecha' } as const;

/** «Do con la izquierda y Mi con la derecha, a la vez». */
function describeStep(s: HandStep): string {
  const parts = s.pitches.map((p, i) => `${whiteName(p)} con la ${HAND_NAME[s.hands[i]!]}`);
  return parts.length > 1 ? `${parts.join(' y ')}, a la vez` : parts[0]!;
}

/** Los pasos del ejercicio: naranja la derecha, azul la izquierda; los de dos notas, juntos. */
function StepChips({ steps, current }: { steps: HandStep[]; current: number }) {
  return (
    <div className="flex max-w-full flex-wrap justify-center gap-2" aria-label="Pasos">
      {steps.map((s, i) => (
        <span
          key={i}
          aria-current={i === current ? 'step' : undefined}
          className={`flex flex-col gap-1 rounded-2xl border-2 p-1.5 ${
            i < current
              ? 'border-[#4ade80] bg-[#dcfce7]'
              : i === current
                ? 'border-[#ff7a45] bg-white shadow-[0_0_0_4px_#ffe3cf]'
                : 'border-[#f0dcc0] bg-white opacity-70'
          }`}
        >
          {/* La derecha arriba y la izquierda abajo, como en la partitura. */}
          {[...s.pitches.keys()]
            .sort((a, b) => s.pitches[b]! - s.pitches[a]!)
            .map((k) => (
              <span
                key={k}
                className={`grid min-w-12 place-items-center rounded-xl px-2 py-0.5 font-display text-[15px] leading-tight font-bold text-white ${
                  s.hands[k] === 'left' ? 'bg-[#2f8fc4]' : 'bg-[#e07b2f]'
                }`}
              >
                {whiteName(s.pitches[k]!)}
                <span className="text-[10.5px] font-semibold opacity-90">dedo {s.fingers[k]}</span>
              </span>
            ))}
        </span>
      ))}
    </div>
  );
}
