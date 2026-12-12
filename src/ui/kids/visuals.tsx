import type { PointerEvent } from 'react';
import type { KeyRange } from '../../core/kids/exercises';
import { whiteName } from '../../core/kids/lessons';
import { staffPosition, type Clef } from '../../core/kids/staff';
import { isBlackKey } from '../../core/music/notes';
import { pointerInput } from '../../input/setup';
import { noteColor } from './noteColors';

export type KeyMark = 'hint' | 'ok' | 'bad' | 'target';

/** Color del número de dedo según la mano (como los pasos del ejercicio). */
const handFill = (hand: 'left' | 'right' | undefined) =>
  hand === 'left' ? '#2f8fc4' : hand === 'right' ? '#e07b2f' : '#2b2340';

const MARK_FILL: Record<KeyMark, string> = {
  hint: '#fde047',
  target: '#fde047',
  ok: '#4ade80',
  bad: '#f87171',
};

/**
 * Teclado grande y de colores. Pulsar una tecla la toca de verdad (pasa por las entradas de la app,
 * igual que el teclado de verdad), así que suena y cuenta para el ejercicio.
 */
export function KidKeyboard({
  range,
  marks,
  marked = [],
  labels = false,
  fingers,
  fingerHands,
  pressed,
  interactive = true,
}: {
  range: KeyRange;
  /** Teclas iluminadas por el ejercicio. */
  marks?: ReadonlyMap<number, KeyMark>;
  /** Teclas destacadas con su color (en las explicaciones). */
  marked?: readonly number[];
  labels?: boolean;
  /** Número de dedo encima de algunas teclas. */
  fingers?: ReadonlyMap<number, number>;
  /** Mano de cada dedo: el círculo sale azul (izquierda) o naranja (derecha). */
  fingerHands?: ReadonlyMap<number, 'left' | 'right'>;
  /** Teclas que se están tocando ahora. */
  pressed?: ReadonlySet<number>;
  interactive?: boolean;
}) {
  const keys = Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i);
  const whites = keys.filter((p) => !isBlackKey(p));
  const W = 40;
  const H = 168;
  const width = whites.length * W;
  const xOfWhite = new Map(whites.map((p, i) => [p, i * W]));
  const small = whites.length > 21;

  const press = (e: PointerEvent<SVGElement>, pitch: number) => {
    if (!interactive) return;
    e.preventDefault();
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    pointerInput.move(e.pointerId, pitch);
  };
  const release = (e: PointerEvent<SVGElement>) => interactive && pointerInput.release(e.pointerId);

  const fillFor = (p: number, black: boolean) => {
    const m = marks?.get(p);
    if (m) return MARK_FILL[m];
    if (pressed?.has(p)) return black ? '#475569' : '#e2e8f0';
    if (marked.includes(p)) return black ? '#f59e0b' : `${noteColor(p)}55`;
    return black ? '#1f2333' : '#ffffff';
  };

  return (
    <svg
      viewBox={`-2 -30 ${width + 4} ${H + 34}`}
      className="mx-auto block w-full touch-none select-none"
      style={{ maxWidth: whites.length * 50 }}
      role="img"
      aria-label="Teclado"
    >
      {whites.map((p) => {
        const x = xOfWhite.get(p)!;
        const finger = fingers?.get(p);
        const mark = marks?.get(p);
        return (
          <g
            key={p}
            onPointerDown={(e) => press(e, p)}
            onPointerUp={release}
            onPointerLeave={release}
            className={interactive ? 'cursor-pointer' : undefined}
          >
            <rect
              x={x + 1}
              y={0}
              width={W - 2}
              height={H}
              rx={7}
              fill={fillFor(p, false)}
              stroke="#cbd5e1"
              strokeWidth={1.5}
              className={mark === 'hint' || mark === 'target' ? 'kid-pulse' : undefined}
            />
            {p === 60 && (
              <circle cx={x + W / 2} cy={H - 64} r={4} fill="#94a3b8">
                <title>Do central</title>
              </circle>
            )}
            {labels && !small && (
              <>
                <circle cx={x + W / 2} cy={H - 24} r={14} fill={noteColor(p)} />
                <text
                  x={x + W / 2}
                  y={H - 24}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-white font-display text-[11px] font-bold"
                >
                  {whiteName(p)}
                </text>
              </>
            )}
            {labels && small && <circle cx={x + W / 2} cy={H - 18} r={7} fill={noteColor(p)} />}
            {finger != null && (
              <>
                <circle cx={x + W / 2} cy={-15} r={12} fill={handFill(fingerHands?.get(p))} />
                <text
                  x={x + W / 2}
                  y={-15}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-white font-display text-[13px] font-bold"
                >
                  {finger}
                </text>
              </>
            )}
          </g>
        );
      })}
      {keys
        .filter((p) => isBlackKey(p))
        .map((p) => {
          const left = xOfWhite.get(p - 1);
          if (left == null) return null;
          const bw = W * 0.62;
          const x = left + W - bw / 2;
          const mark = marks?.get(p);
          const finger = fingers?.get(p);
          return (
            <g
              key={p}
              onPointerDown={(e) => press(e, p)}
              onPointerUp={release}
              onPointerLeave={release}
              className={interactive ? 'cursor-pointer' : undefined}
            >
              <rect
                x={x}
                y={0}
                width={bw}
                height={H * 0.62}
                rx={5}
                fill={fillFor(p, true)}
                stroke="#0f1320"
                strokeWidth={1}
                className={mark === 'hint' || mark === 'target' ? 'kid-pulse' : undefined}
              />
              {finger != null && (
                <text
                  x={x + bw / 2}
                  y={-15}
                  textAnchor="middle"
                  className="fill-[#2b2340] font-display text-[13px] font-bold"
                >
                  {finger}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}

/** Pentagrama con una o varias notas (redondas), su clave y sus líneas adicionales. */
export function Staff({
  clef,
  pitches,
  labels = false,
  highlight,
}: {
  clef: Clef;
  pitches: readonly number[];
  labels?: boolean;
  /** Nota destacada (la que se pregunta). */
  highlight?: number;
}) {
  const gap = 16; // entre líneas
  const top = 44;
  const bottomLine = top + gap * 4;
  const startX = 92;
  const step = pitches.length > 1 ? 64 : 0;
  const width = Math.max(260, startX + 60 + step * pitches.length);
  const yOf = (position: number) => bottomLine - (position * gap) / 2;
  const height = top + gap * 4 + 80;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block w-full"
      style={{ maxWidth: Math.min(640, width * 1.6) }}
      role="img"
      aria-label="Pentagrama"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <line
          key={i}
          x1={8}
          x2={width - 8}
          y1={top + i * gap}
          y2={top + i * gap}
          stroke="#2b2340"
          strokeWidth={1.6}
        />
      ))}
      <text
        x={14}
        y={clef === 'treble' ? bottomLine + 12 : top + gap * 2.35}
        className="fill-[#2b2340]"
        style={{
          fontFamily: "'Segoe UI Symbol', 'Noto Music', 'Bravura', serif",
          fontSize: clef === 'treble' ? 86 : 58,
        }}
      >
        {clef === 'treble' ? '𝄞' : '𝄢'}
      </text>
      {pitches.map((pitch, i) => {
        const { position, accidental, ledgerLines } = staffPosition(pitch, clef);
        const cx = startX + 40 + i * step;
        const cy = yOf(position);
        const color = highlight == null || highlight === pitch ? '#2b2340' : '#9a93ab';
        return (
          <g key={`${pitch}-${i}`}>
            {ledgerLines.map((l) => (
              <line
                key={l}
                x1={cx - 20}
                x2={cx + 20}
                y1={yOf(l)}
                y2={yOf(l)}
                stroke="#2b2340"
                strokeWidth={1.6}
              />
            ))}
            {accidental && (
              <text x={cx - 30} y={cy + 7} textAnchor="middle" className="text-[22px] font-bold" fill={color}>
                {accidental}
              </text>
            )}
            <ellipse
              cx={cx}
              cy={cy}
              rx={11}
              ry={7.5}
              fill="none"
              stroke={color}
              strokeWidth={3.2}
              transform={`rotate(-18 ${cx} ${cy})`}
            />
            {labels && (
              <text
                x={cx}
                y={height - 12}
                textAnchor="middle"
                className="font-display text-[15px] font-bold"
                fill={noteColor(pitch)}
              >
                {whiteName(pitch)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const FIGURE_NAME: Record<number, string> = { 1: 'negra', 2: 'blanca', 4: 'redonda' };

/** Figuras de un ritmo, con la que toca resaltada y, al terminar, cuáles se acertaron. */
export function RhythmFigures({
  pattern,
  active = -1,
  results,
}: {
  pattern: readonly number[];
  active?: number;
  results?: readonly boolean[];
}) {
  const unit = 64;
  const width = pattern.reduce((s, d) => s + Math.max(1, d) * unit, 0) + 40;
  let x = 20;
  return (
    <svg
      viewBox={`0 0 ${width} 158`}
      className="block w-full"
      style={{ maxWidth: Math.min(640, width * 1.5) }}
      role="img"
      aria-label="Ritmo"
    >
      <line x1={8} x2={width - 8} y1={96} y2={96} stroke="#d9cbb0" strokeWidth={2} />
      {pattern.map((d, i) => {
        const cx = x + 16;
        x += Math.max(1, d) * unit;
        const hollow = d >= 2;
        const res = results?.[i];
        const color =
          res === true ? '#16a34a' : res === false ? '#dc2626' : i === active ? '#ff7a45' : '#2b2340';
        return (
          <g key={i}>
            {i === active && <rect x={cx - 24} y={18} width={48} height={100} rx={12} fill="#ffe3cf" />}
            <ellipse
              cx={cx}
              cy={92}
              rx={11}
              ry={8}
              fill={hollow ? 'none' : color}
              stroke={color}
              strokeWidth={3}
              transform={`rotate(-18 ${cx} 92)`}
            />
            {d < 4 && <line x1={cx + 10} x2={cx + 10} y1={89} y2={34} stroke={color} strokeWidth={3} />}
            <text
              x={cx}
              y={128}
              textAnchor="middle"
              className="font-display text-[13px] font-bold"
              fill="#4b4260"
            >
              {FIGURE_NAME[d] ?? ''}
            </text>
            <text x={cx} y={146} textAnchor="middle" className="text-[11px]" fill="#6b6280">
              {d} {d === 1 ? 'tiempo' : 'tiempos'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Las dos manos con el número de cada dedo. */
export function HandsVisual() {
  const fingers = [
    { n: 1, x: 18, y: 72, h: 46, r: -38 },
    { n: 2, x: 50, y: 22, h: 72, r: -8 },
    { n: 3, x: 80, y: 12, h: 80, r: 0 },
    { n: 4, x: 110, y: 22, h: 72, r: 8 },
    { n: 5, x: 138, y: 44, h: 56, r: 16 },
  ];
  const hand = (mirror: boolean, label: string) => (
    <g transform={mirror ? 'translate(190 0) scale(-1 1)' : undefined}>
      <rect x={30} y={90} width={128} height={92} rx={34} fill="#ffd7b5" />
      {fingers.map((f) => (
        <g key={f.n} transform={`rotate(${f.r} ${f.x + 12} ${f.y + f.h})`}>
          <rect x={f.x} y={f.y} width={26} height={f.h + 30} rx={13} fill="#ffd7b5" />
          <circle cx={f.x + 13} cy={f.y + 15} r={11} fill="#2b2340" />
          <text
            x={f.x + 13}
            y={f.y + 15}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-white font-display text-[13px] font-bold"
            // Recto y sin reflejar aunque el dedo esté girado o la mano sea la izquierda (reflejada).
            transform={`rotate(${-f.r} ${f.x + 13} ${f.y + 15})${mirror ? ` translate(${2 * (f.x + 13)} 0) scale(-1 1)` : ''}`}
          >
            {f.n}
          </text>
        </g>
      ))}
      <text
        x={94}
        y={214}
        textAnchor="middle"
        className="fill-[#6b6280] font-display text-[15px] font-bold"
        transform={mirror ? 'scale(-1 1) translate(-188 0)' : undefined}
      >
        {label}
      </text>
    </g>
  );
  return (
    <svg
      viewBox="0 0 420 230"
      className="block w-full max-w-[520px]"
      role="img"
      aria-label="Números de los dedos"
    >
      {hand(true, 'Mano izquierda')}
      <g transform="translate(220 0)">{hand(false, 'Mano derecha')}</g>
    </svg>
  );
}
