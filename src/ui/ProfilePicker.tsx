import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useKids } from '../state/kids';
import { usePracticeSettings } from '../state/practice';
import {
  PROFILE_COLORS,
  PROFILE_ICONS,
  useProfiles,
  type Profile,
  type ProfileIcon,
} from '../state/profiles';
import { deleteProfileProgress } from '../state/progress';
import { Switch } from './controls';

/** Dibujos de los avatares, en blanco sobre el color del perfil. */
const ICONS: Record<ProfileIcon, ReactNode> = {
  nota: (
    <>
      <ellipse cx="19" cy="34" rx="7.5" ry="5.5" transform="rotate(-20 19 34)" />
      <rect x="24.5" y="8" width="3.4" height="26" rx="1.7" />
      <path d="M27 8c5 2 9 5 9 11-2-3-5-4-9-4z" />
    </>
  ),
  estrella: <path d="M24 6l5.3 11.2 12.2 1.6-9 8.4 2.3 12.1L24 33.4l-10.8 5.9 2.3-12.1-9-8.4 12.2-1.6z" />,
  corazon: (
    <path d="M24 40S7 29.5 7 17.8C7 12.4 11.2 8 16.4 8c3.2 0 6 1.7 7.6 4.3C25.6 9.7 28.4 8 31.6 8 36.8 8 41 12.4 41 17.8 41 29.5 24 40 24 40z" />
  ),
  sol: (
    <>
      <circle cx="24" cy="24" r="8.5" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x="22.4" y="4" width="3.2" height="8" rx="1.6" transform={`rotate(${i * 45} 24 24)`} />
      ))}
    </>
  ),
  piano: (
    <>
      <rect x="7" y="12" width="34" height="24" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />
      {[14.5, 21, 27.5, 34].map((x) => (
        <rect key={x} x={x - 1} y="12" width="2" height="24" />
      ))}
      {[12, 18.5, 30.5].map((x) => (
        <rect key={x} x={x} y="12" width="4.5" height="13" rx="1" />
      ))}
    </>
  ),
  luna: <path d="M30 7a17 17 0 1 0 11 27A14 14 0 0 1 30 7z" />,
};

/** Avatar cuadrado de un perfil (como en las plataformas de vídeo). `fill` ocupa todo el ancho. */
export function Avatar({
  profile,
  size = 36,
}: {
  profile: Pick<Profile, 'color' | 'icon'>;
  size?: number | 'fill';
}) {
  const fill = size === 'fill';
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden text-white"
      style={{
        width: fill ? '100%' : size,
        aspectRatio: '1',
        borderRadius: fill ? 14 : Math.max(6, size * 0.12),
        background: `linear-gradient(145deg, ${profile.color}, color-mix(in oklab, ${profile.color} 62%, #141824))`,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" style={{ width: '56%', height: '56%' }} fill="currentColor">
        {ICONS[profile.icon] ?? ICONS.nota}
      </svg>
    </span>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-9" aria-hidden="true">
      <path
        d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const pillPrimary =
  'rounded-md bg-fg px-6 py-2.5 text-[15px] font-semibold text-ink hover:bg-white disabled:opacity-40';
const pillGhost =
  'rounded-md border border-[#5b6478] px-6 py-2.5 text-[15px] font-semibold tracking-wide text-muted hover:border-fg hover:text-fg';

function ProfileForm({
  initial,
  onSave,
  onCancel,
  onDelete,
}: {
  initial?: Profile;
  onSave: (p: Omit<Profile, 'id'>) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? PROFILE_COLORS[1]!);
  const [icon, setIcon] = useState<ProfileIcon>(initial?.icon ?? 'estrella');
  const [kid, setKid] = useState(initial?.kid ?? true);
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  return (
    <form
      className="flex w-[min(620px,100%)] flex-col gap-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave({ name: name.trim(), color, icon, kid });
      }}
    >
      <h2 id="profiles-title" className="font-display text-[clamp(30px,4vw,44px)] font-bold">
        {initial ? 'Editar perfil' : 'Añadir perfil'}
      </h2>
      <div className="flex flex-wrap items-start gap-6 border-y border-line py-7">
        <Avatar profile={{ color, icon }} size={120} />
        <div className="flex min-w-[260px] flex-1 flex-col gap-5">
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            aria-label="Nombre"
            placeholder="Nombre"
            className="rounded-md border border-line bg-panel-2 px-4 py-3 text-lg placeholder:text-muted"
          />
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-muted" id="icon-label">
              Dibujo
            </span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="icon-label">
              {PROFILE_ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={icon === i}
                  aria-label={i}
                  onClick={() => setIcon(i)}
                  className={`rounded-lg p-0.5 ${icon === i ? 'ring-2 ring-fg' : 'opacity-70 hover:opacity-100'}`}
                >
                  <Avatar profile={{ color, icon: i }} size={44} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-muted" id="color-label">
              Color
            </span>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-labelledby="color-label">
              {PROFILE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`Color ${PROFILE_COLORS.indexOf(c) + 1}`}
                  onClick={() => setColor(c)}
                  className={`size-8 rounded-full ${color === c ? 'ring-2 ring-fg ring-offset-2 ring-offset-ink' : ''}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div id="kid-label" className="font-semibold">
                Perfil infantil
              </div>
              <p className="text-[13px] text-muted">Al entrar se abre «Aprende», con lecciones desde cero.</p>
            </div>
            <Switch checked={kid} onChange={setKid} labelId="kid-label" />
          </div>
        </div>
      </div>

      {confirming && onDelete ? (
        <div role="alert" className="flex flex-col gap-3 rounded-md border border-bad/50 bg-bad/10 p-4">
          <p>
            Se borrarán el progreso, los récords y las estrellas de {initial?.name}. No se puede deshacer.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onDelete}
              className="rounded-md bg-bad px-5 py-2 font-semibold text-[#1d0a0c]"
            >
              Borrar perfil
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={pillGhost}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={pillPrimary} disabled={!name.trim()}>
            Guardar
          </button>
          <button type="button" className={pillGhost} onClick={onCancel}>
            Cancelar
          </button>
          {onDelete && (
            <button type="button" className={`${pillGhost} sm:ml-auto`} onClick={() => setConfirming(true)}>
              Borrar perfil
            </button>
          )}
        </div>
      )}
    </form>
  );
}

/**
 * «¿Quién va a tocar?», como en las plataformas de vídeo: avatares grandes en fila, «Añadir perfil»
 * como uno más y «Administrar perfiles» para editarlos.
 */
export function ProfilePicker({ onDone, onCancel }: { onDone: (p: Profile) => void; onCancel?: () => void }) {
  const { profiles, add, update, remove, select } = useProfiles();
  const [view, setView] = useState<
    { kind: 'choose' } | { kind: 'manage' } | { kind: 'new' } | { kind: 'edit'; id: string }
  >({ kind: 'choose' });
  const editing = view.kind === 'edit' ? profiles.find((p) => p.id === view.id) : undefined;
  const firstRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (view.kind === 'choose' || view.kind === 'manage') firstRef.current?.focus();
  }, [view.kind]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (view.kind !== 'choose') setView({ kind: view.kind === 'edit' ? 'manage' : 'choose' });
      else onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view.kind, onCancel]);

  const managing = view.kind === 'manage';

  const destroy = (p: Profile) => {
    remove(p.id);
    usePracticeSettings.getState().clearBest(p.id);
    useKids.getState().clear(p.id);
    void deleteProfileProgress(p.id);
    setView({ kind: 'manage' });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profiles-title"
      className="fixed inset-0 z-40 flex flex-col overflow-auto bg-[radial-gradient(120%_80%_at_50%_0%,#151b2c_0%,#070a12_70%)]"
    >
      <header className="flex items-center gap-2.5 px-[4vw] py-5">
        <img src="/teclea.svg" alt="" className="size-8" />
        <span className="font-display text-2xl font-bold tracking-tight">Teclea</span>
        {onCancel && view.kind === 'choose' && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="ml-auto grid size-10 place-items-center rounded-full text-2xl text-muted hover:text-fg"
          >
            ×
          </button>
        )}
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-10 px-[4vw] pb-16">
        {(view.kind === 'choose' || managing) && (
          <>
            <h1
              id="profiles-title"
              className="text-center font-display text-[clamp(32px,4.4vw,56px)] font-bold"
            >
              {managing ? 'Administrar perfiles' : '¿Quién va a tocar?'}
            </h1>
            <ul className="flex max-w-[1100px] flex-wrap justify-center gap-[clamp(16px,2.4vw,36px)]">
              {profiles.map((p, i) => (
                <li key={p.id}>
                  <button
                    ref={i === 0 ? firstRef : undefined}
                    type="button"
                    onClick={() =>
                      managing ? setView({ kind: 'edit', id: p.id }) : (select(p.id), onDone(p))
                    }
                    aria-label={managing ? `Editar ${p.name}` : `Entrar como ${p.name}`}
                    className="group flex w-[clamp(110px,11vw,160px)] flex-col items-center gap-3 outline-none"
                  >
                    <span className="relative block w-full rounded-[14px] ring-fg ring-offset-4 ring-offset-[#0b0f1a] transition-[box-shadow,transform] duration-200 group-hover:ring-4 group-focus-visible:ring-4 motion-safe:group-hover:scale-[1.04]">
                      <Avatar profile={p} size="fill" />
                      {managing && (
                        <span className="absolute inset-0 grid place-items-center rounded-[14px] bg-black/55 text-white">
                          <PencilIcon />
                        </span>
                      )}
                    </span>
                    <span className="max-w-full truncate text-[17px] text-muted group-hover:text-fg group-focus-visible:text-fg">
                      {p.name}
                    </span>
                    {p.kid && (
                      <span className="-mt-2 rounded-sm bg-rh/15 px-2 py-0.5 text-[11px] font-bold tracking-[0.12em] text-rh uppercase">
                        Infantil
                      </span>
                    )}
                  </button>
                </li>
              ))}
              {profiles.length < 6 && (
                <li>
                  <button
                    type="button"
                    onClick={() => setView({ kind: 'new' })}
                    className="group flex w-[clamp(110px,11vw,160px)] flex-col items-center gap-3 outline-none"
                  >
                    <span className="grid aspect-square w-full place-items-center rounded-[14px] border-2 border-[#2c3550] text-[64px] leading-none font-light text-muted ring-fg ring-offset-4 ring-offset-[#0b0f1a] transition-[box-shadow,background-color] group-hover:bg-panel-2 group-hover:text-fg group-hover:ring-4 group-focus-visible:ring-4">
                      +
                    </span>
                    <span className="text-[17px] text-muted group-hover:text-fg">Añadir perfil</span>
                  </button>
                </li>
              )}
            </ul>
            <button
              type="button"
              className={managing ? pillPrimary : pillGhost}
              onClick={() => setView({ kind: managing ? 'choose' : 'manage' })}
            >
              {managing ? 'Listo' : 'Administrar perfiles'}
            </button>
          </>
        )}

        {view.kind === 'new' && (
          <ProfileForm
            onCancel={() => setView({ kind: 'choose' })}
            onSave={(p) => {
              const created = add(p);
              setView({ kind: 'choose' });
              select(created.id);
              onDone(created);
            }}
          />
        )}

        {editing && (
          <ProfileForm
            key={editing.id}
            initial={editing}
            onCancel={() => setView({ kind: 'manage' })}
            onSave={(p) => {
              update(editing.id, p);
              setView({ kind: 'manage' });
            }}
            onDelete={profiles.length > 1 ? () => destroy(editing) : undefined}
          />
        )}
      </main>
    </div>
  );
}
