import { whiteName } from '../../core/kids/lessons';

/** Un color por nota (el de los tubos sonoros de colores): ayuda a reconocerlas. */
export const NOTE_COLORS: Record<string, string> = {
  Do: '#ef4444',
  Re: '#f97316',
  Mi: '#eab308',
  Fa: '#22c55e',
  Sol: '#0ea5e9',
  La: '#3b82f6',
  Si: '#a855f7',
};
export const noteColor = (pitch: number) => NOTE_COLORS[whiteName(pitch)]!;
