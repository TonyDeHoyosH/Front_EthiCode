'use client';
import { useEffect, useId, useRef, useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { ApiError, api } from '../lib/api';
import type { Page, Source } from '../lib/types';

export function useResource<T>(path: string | null, revision = 0) {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: !!path });
  useEffect(() => {
    if (!path) {
      setState({ loading: false });
      return;
    }
    const controller = new AbortController();
    setState({ loading: true });
    api
      .get<T>(path, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ data, loading: false });
      })
      .catch(error => {
        if (!controller.signal.aborted) setState({ error, loading: false });
      });
    return () => controller.abort();
  }, [path, revision]);
  return state;
}

const CODE_HINTS: Record<string, string> = {
  BAD_REQUEST: 'La solicitud tiene un formato inválido. Revisa los datos e intenta de nuevo.',
  UNAUTHENTICATED: 'Correo o contraseña incorrectos.',
  FORBIDDEN: 'Tu cuenta no tiene permisos para realizar esta acción.',
  CSRF_INVALID: 'La sesión de seguridad caducó. Intenta nuevamente.',
  ORIGIN_REJECTED: 'Origen no autorizado. Verifica la configuración del proxy.',
  EMAIL_NOT_VERIFIED: 'Verifica tu correo electrónico antes de iniciar sesión.',
  ACCOUNT_INACTIVE: 'Tu cuenta se encuentra suspendida o cerrada. Contacta a administración.',
  FILTER_FORBIDDEN: 'Solo puedes consultar tu propia información.',
  NOT_FOUND: 'No encontrado.',
  TOKEN_INVALID: 'El enlace es inválido o ya venció. Solicita uno nuevo.',
  INVITE_INVALID: 'El código de clase es inválido o ya venció.',
  IDEMPOTENCY_KEY_REUSED: 'La operación ya se había enviado con datos distintos. Recarga e intenta de nuevo.',
  STUDENT_NUMBER_TAKEN: 'Esta matrícula institucional ya está registrada.',
  ENROLLMENT_REMOVED: 'Fuiste dado de baja de esta clase. Pide a tu profesor que te reinscriba.',
  CLASS_ARCHIVED: 'La clase está archivada y es de solo lectura.',
  POSITION_TAKEN: 'Ya existe otro módulo activo en esa posición.',
  TITLE_TAKEN: 'Ya tienes otro contenido no archivado con ese título.',
  CONTENT_ARCHIVED: 'No se pueden crear versiones de un contenido archivado.',
  INVALID_TRANSITION: 'Ese cambio de estado no está permitido.',
  CONTENT_NOT_PUBLISHED: 'Solo se puede asignar contenido en estado publicado.',
  POLICY_FROZEN: 'Ya hay alumnos trabajando; crea una nueva actividad para cambiar las reglas.',
  MODULE_ARCHIVED: 'El módulo está archivado.',
  NOT_A_LESSON: 'Esta acción solo aplica a lecturas.',
  NOT_AN_EVALUATION: 'Las lecturas no tienen intentos de evaluación.',
  WINDOW_CLOSED: 'La actividad está fuera de su ventana de apertura y cierre.',
  ATTEMPTS_EXHAUSTED: 'Ya utilizaste todos los intentos permitidos.',
  ATTEMPT_CLOSED: 'Este intento ya fue enviado.',
  ATTEMPT_NOT_SUBMITTED: 'Solo se pueden calificar intentos ya enviados.',
  ATTEMPT_NOT_GRADED: 'Aún no hay calificación publicada para solicitar revisión.',
  REVIEW_ALREADY_OPEN: 'Ya existe una solicitud de revisión abierta para este intento.',
  BADGE_ARCHIVED: 'La insignia está archivada.',
  AWARD_EXISTS: 'El estudiante ya tiene esta insignia activa.',
  LAST_ADMIN: 'No se puede quitar o desactivar al último administrador activo.',
  TEACHER_HAS_ACTIVE_CLASSES: 'Archiva todas sus clases activas antes de cambiarle el rol.',
  STUDENT_HAS_ACTIVE_ENROLLMENTS: 'Da de baja sus inscripciones activas antes de cambiarle el rol.',
  LEGAL_VERSION_EXISTS: 'Ya existe esa versión para este tipo de documento legal.',
  REQUEST_CLOSED: 'Esta solicitud de privacidad ya fue cerrada y no puede reabrirse.',
  PAYLOAD_TOO_LARGE: 'El contenido enviado excede el tamaño máximo permitido (1 MiB).',
  UNSUPPORTED_MEDIA_TYPE: 'Formato de petición no compatible.',
  INTERNAL: 'Ocurrió un error interno en el servidor.'
};

export function Failure({
  error,
  onResendVerification,
  onContinueAttempt
}: {
  error: unknown;
  onResendVerification?: () => void;
  onContinueAttempt?: (attemptId: string) => void;
}) {
  if (!error) return null;
  if (error instanceof ApiError) {
    const headline =
      error.status === 404
        ? 'No encontrado.'
        : error.message || CODE_HINTS[error.code] || 'No se pudo completar la operación.';
    const extraHint =
      error.code === 'POLICY_FROZEN'
        ? CODE_HINTS.POLICY_FROZEN
        : error.code === 'EMAIL_NOT_VERIFIED'
          ? 'Verifica tu correo electrónico para poder iniciar sesión.'
          : error.code === 'RATE_LIMITED' && error.retryAfter !== undefined
            ? `Demasiados intentos. Intenta de nuevo en ${error.retryAfter} segundos.`
            : undefined;

    return (
      <div className="api-error" role="alert">
        <strong>{headline}</strong>
        {extraHint && <p>{extraHint}</p>}
        {error.code === 'EMAIL_NOT_VERIFIED' && onResendVerification && (
          <div className="actions">
            <button type="button" onClick={onResendVerification}>
              Reenviar verificación
            </button>
          </div>
        )}
        {error.code === 'ATTEMPT_OPEN' && error.details[0]?.issue && onContinueAttempt && (
          <div className="actions">
            <button type="button" className="primary" onClick={() => onContinueAttempt(error.details[0].issue)}>
              Continuar intento
            </button>
          </div>
        )}
        {error.code !== 'ATTEMPT_OPEN' &&
          error.code !== 'REVISION_MISMATCH' &&
          error.details.map((d, i) => (
            <p key={i}>
              {d.field ? `${d.field}: ` : ''}
              {d.issue}
            </p>
          ))}
        {error.status >= 500 && error.requestId && <small> Código de soporte: {error.requestId}</small>}
      </div>
    );
  }
  return (
    <div className="api-error" role="alert">
      <strong>{error instanceof Error ? error.message : 'No se pudo completar la operación.'}</strong>
    </div>
  );
}

export function Resource<T>({
  state,
  children
}: {
  state: { data?: T; error?: unknown; loading: boolean };
  children: (data: T) => ReactNode;
}) {
  if (state.loading) return <p role="status" className="info">Cargando…</p>;
  if (state.error) return <Failure error={state.error} />;
  return state.data === undefined ? null : <>{children(state.data)}</>;
}

export function Field({
  label,
  errorText,
  ...props
}: { label: string; errorText?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const errId = useId();
  const describedBy = errorText ? `${errId} ${props['aria-describedby'] ?? ''}`.trim() : props['aria-describedby'];
  return (
    <label>
      <span>{label}</span>
      <input {...props} aria-invalid={errorText ? true : props['aria-invalid']} aria-describedby={describedBy} />
      {errorText && (
        <span id={errId} className="field-error" role="alert">
          {errorText}
        </span>
      )}
    </label>
  );
}

export function SubmitForm({
  onSave,
  children,
  className = 'inline-form',
  onResendVerification
}: {
  onSave: (data: FormData) => Promise<unknown>;
  children: ReactNode;
  className?: string;
  onResendVerification?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const lock = useRef(false);
  return (
    <form
      className={className}
      onSubmit={async e => {
        e.preventDefault();
        if (lock.current) return;
        const data = new FormData(e.currentTarget);
        lock.current = true;
        setBusy(true);
        setError(undefined);
        try {
          await onSave(data);
        } catch (err) {
          setError(err);
        } finally {
          lock.current = false;
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="form-fields">
        {children}
      </fieldset>
      <Failure error={error} onResendVerification={onResendVerification} />
      {busy && <p role="status">Guardando…</p>}
    </form>
  );
}

export function Action({
  run,
  children,
  className = '',
  disabled = false
}: {
  run: () => Promise<unknown>;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const lock = useRef(false);
  return (
    <span className="action-control">
      <button
        type="button"
        disabled={disabled || busy}
        className={className}
        onClick={async () => {
          if (lock.current) return;
          lock.current = true;
          setBusy(true);
          setError(undefined);
          try {
            await run();
          } catch (e) {
            setError(e);
          } finally {
            lock.current = false;
            setBusy(false);
          }
        }}
      >
        {busy ? 'Procesando…' : children}
      </button>
      <Failure error={error} />
    </span>
  );
}

export const text = (data: FormData, key: string) => String(data.get(key) ?? '').trim();

export function date(value?: string | null) {
  return value
    ? new Date(value).toLocaleString('es-MX', {
        timeZone: 'America/Mexico_City',
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Sin fecha';
}

export function Sources({ sources = [] }: { sources?: Source[] }) {
  return (
    <div className="sources">
      {sources.map((s, i) => (
        <a key={i} href={/^https:\/\//i.test(s.url) ? s.url : undefined} target="_blank" rel="noopener noreferrer">
          {s.label}
        </a>
      ))}
    </div>
  );
}

export function Pager({ page, setPage, data }: { page: number; setPage: (n: number) => void; data?: Page<unknown> }) {
  return (
    <div className="actions pagination">
      <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page}
        {data ? ` de ${Math.max(1, Math.ceil(data.total / data.pageSize))}` : ''}
      </span>
      <button type="button" disabled={!data || page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>
        Siguiente
      </button>
    </div>
  );
}

export const labels: Record<string, string> = {
  student: 'Alumno',
  teacher: 'Maestro',
  admin: 'Administrador',
  lesson: 'Lectura',
  announcement: 'Anuncio',
  quiz: 'Cuestionario',
  exercise: 'Ejercicio',
  pending: 'Pendiente',
  in_progress: 'En curso',
  submitted: 'Entregado',
  graded: 'Calificado, no acreditado',
  accredited: 'Acreditado',
  completed: 'Completada',
  draft: 'Borrador',
  published: 'Publicado',
  archived: 'Archivado',
  active: 'Activo',
  suspended: 'Suspendido',
  closed: 'Cerrado',
  received: 'Recibida',
  in_review: 'En revisión',
  resolved: 'Resuelta',
  rejected: 'Rechazada',
  access: 'Acceso',
  rectification: 'Rectificación',
  cancellation: 'Cancelación',
  opposition: 'Oposición',
  revocation: 'Revocación',
  portability: 'Portabilidad'
};
