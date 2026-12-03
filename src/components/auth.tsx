'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { api } from '../lib/api';
import { DEFAULT_LEGAL_DOCUMENTS } from '../lib/legal';
import type { LegalDocument, PublicRole, User } from '../lib/types';
import { Field, SubmitForm, useResource, text } from './api-ui';

export function LegalText({ documents, expandFirst = true }: { documents: LegalDocument[]; expandFirst?: boolean }) {
  return (
    <div className="legal-list">
      {documents.map((d, index) => (
        <details key={d.id} className="legal-document" open={expandFirst && index === 0}>
          <summary>
            <span>{d.title}</span>
            <span className="meta">{d.version}</span>
          </summary>
          <div className="plain-text">{d.body}</div>
        </details>
      ))}
    </div>
  );
}

export function PrivacyPolicyView({ onBack, onRegister }: { onBack: () => void; onRegister?: () => void }) {
  const legal = useResource<{ items: LegalDocument[] }>('/legal-documents');
  const documents = legal.data?.items?.length ? legal.data.items : DEFAULT_LEGAL_DOCUMENTS;

  return (
    <section className="privacy-page" aria-labelledby="privacy-page-title">
      <div className="privacy-page-head">
        <button type="button" className="back" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver
        </button>
        <div className="privacy-title-row">
          <div className="norm-mark" aria-hidden="true">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 id="privacy-page-title">Aviso de Privacidad y Términos</h1>
            <p>Consulta cómo protegemos tus datos personales y cuáles son tus derechos ARCO dentro de ETHI-CODE.</p>
          </div>
        </div>
      </div>

      <LegalText documents={documents} expandFirst />

      {onRegister && (
        <div className="actions privacy-actions">
          <button type="button" className="primary" onClick={onRegister}>
            Continuar al registro
          </button>
          <button type="button" onClick={onBack}>
            Regresar al inicio
          </button>
        </div>
      )}
    </section>
  );
}

export function Auth({
  onLogin,
  onNorms,
  onBack,
  mode: initial = 'login'
}: {
  onLogin: (user: User) => void;
  onNorms: () => void;
  onBack?: () => void;
  mode?: string;
}) {
  const [mode, setMode] = useState(initial);
  const [role, setRole] = useState<PublicRole>('student');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [checkEmailNotice, setCheckEmailNotice] = useState('');
  const [token, setToken] = useState('');

  useEffect(() => {
    setMode(initial);
    setMessage('');
    setCheckEmailNotice('');
  }, [initial]);

  const legal = useResource<{ items: LegalDocument[] }>(mode === 'register' ? '/legal-documents' : null);
  const displayDocuments = legal.data?.items?.length ? legal.data.items : DEFAULT_LEGAL_DOCUMENTS;
  const acceptedDocumentIds = legal.data?.items?.length ? legal.data.items.map(d => d.id) : [];

  useEffect(() => {
    const value = new URLSearchParams(location.hash.slice(1)).get('token');
    if (value) {
      setToken(value);
      history.replaceState(null, '', location.pathname);
    }
  }, []);

  const titles: Record<string, string> = {
    login: 'Inicia sesión en tu aula',
    register: 'Crea tu cuenta',
    recover: 'Recupera tu acceso',
    resend: 'Reenviar verificación',
    verify: 'Verifica tu correo',
    reset: 'Elige una nueva contraseña'
  };

  return (
    <div className="access-layout">
      <section className="access-aside" aria-label="Información institucional">
        {onBack && (
          <button type="button" className="back" onClick={onBack}>
            <ArrowLeft size={16} aria-hidden="true" /> Volver al inicio
          </button>
        )}
        <img className="access-logo" src="/brand/logo.png" alt="ETHI-CODE" />
        <h1>
          Ética que llevas
          <br />a tu código.
        </h1>
        <p>Aprende, cuestiona y toma decisiones responsables al desarrollar software.</p>
        <img className="access-ethi" src="/brand/ethi.png" alt="ETHI, guía de ética profesional" />
      </section>

      <div>
        <SubmitForm
          key={mode}
          className="auth-form"
          onResendVerification={() => setMode('resend')}
          onSave={async f => {
            setMessage('');
            setCheckEmailNotice('');
            if (mode === 'login') {
              const s = await api.login(email, String(f.get('password')));
              onLogin(s.user);
              return;
            }
            if (mode === 'register') {
              const number = text(f, 'studentNumber');
              const res = await api.post<{ message?: string }>('/auth/register', {
                name: text(f, 'name'),
                email,
                password: String(f.get('password')),
                role,
                ...(role === 'student' && number && email.toLowerCase().endsWith('@ids.upchiapas.edu.mx')
                  ? { studentNumber: number }
                  : {}),
                acceptedDocumentIds,
                ageDeclaration: true,
                preferences: {
                  notifications: f.has('notifications'),
                  anonymousStatistics: f.has('anonymousStatistics')
                }
              });
              const msg = res?.message ?? 'Si los datos son válidos, recibirás un correo para verificar tu cuenta.';
              if (msg.toLowerCase().includes('ya puede iniciar sesión')) {
                setMessage(msg);
                setMode('login');
              } else {
                setCheckEmailNotice(msg);
                setMode('login');
              }
              return;
            }
            if (mode === 'verify' || mode === 'reset') {
              if (!token) throw new Error('Falta el enlace de tu correo. Solicita uno nuevo desde Acceso.');
              await api.post(
                mode === 'verify' ? '/auth/verify-email' : '/auth/reset-password',
                mode === 'verify' ? { token } : { token, newPassword: String(f.get('password')) }
              );
              setToken('');
              setMode('login');
              setMessage(
                mode === 'verify'
                  ? 'Correo verificado. Ya puedes iniciar sesión.'
                  : 'Contraseña actualizada. Inicia sesión nuevamente.'
              );
              return;
            }
            await api.post(mode === 'recover' ? '/auth/forgot-password' : '/auth/resend-verification', { email });
            setCheckEmailNotice('Si la cuenta corresponde, recibirás un enlace. Revisa tu correo.');
          }}
        >
          <h2>{titles[mode]}</h2>
          {checkEmailNotice && (
            <div role="status" className="info">
              <strong>Revisa tu correo</strong>
              <p>{checkEmailNotice}</p>
            </div>
          )}
          {message && (
            <p role="status" className="info">
              {message}
            </p>
          )}

          {mode === 'register' && (
            <>
              <fieldset className="role-selector">
                <legend>Tipo de cuenta</legend>
                <div className="role-options">
                  <label className={`role-card ${role === 'student' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="role"
                      value="student"
                      checked={role === 'student'}
                      onChange={() => setRole('student')}
                    />
                    <GraduationCap size={20} aria-hidden="true" />
                    <span>
                      <strong>Alumno</strong>
                      <span className="meta">Únete a clases con código, responde cuestionarios y revisa avisos.</span>
                    </span>
                  </label>

                  <label className={`role-card ${role === 'teacher' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="role"
                      value="teacher"
                      checked={role === 'teacher'}
                      onChange={() => setRole('teacher')}
                    />
                    <Users size={20} aria-hidden="true" />
                    <span>
                      <strong>Maestro</strong>
                      <span className="meta">Crea clases, diseña cuestionarios y publica anuncios con enlaces.</span>
                    </span>
                  </label>
                </div>
              </fieldset>
              <Field label="Nombre completo" name="name" autoComplete="name" maxLength={200} required />
            </>
          )}
          {!['verify', 'reset'].includes(mode) && (
            <Field
              label="Correo electrónico"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          )}
          {['login', 'register', 'reset'].includes(mode) && (
            <div>
              <Field
                label={mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'}
                name="password"
                type="password"
                required
                minLength={mode === 'login' ? undefined : 12}
                maxLength={128}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              {mode !== 'login' && (
                <span className="meta">Usa entre 12 y 128 caracteres para proteger tu cuenta.</span>
              )}
            </div>
          )}

          {mode === 'register' && (
            <>
              {role === 'student' && email.toLowerCase().endsWith('@ids.upchiapas.edu.mx') && (
                <Field
                  label="Matrícula institucional (opcional)"
                  name="studentNumber"
                  pattern="[0-9]{6,20}"
                  inputMode="numeric"
                />
              )}

              <div className="legal-consent-box">
                <p className="legal-consent-heading">
                  Revisa el Aviso de Privacidad y los Términos de Uso antes de continuar:
                </p>
                {legal.loading && <p className="meta">Cargando documentos legales…</p>}
                <LegalText documents={displayDocuments} expandFirst />
              </div>

              <label className="checkline">
                <input type="checkbox" required />
                <span>He leído y acepto el Aviso de Privacidad Integral y los Términos de Uso vigentes.</span>
              </label>
              <label className="checkline">
                <input type="checkbox" required />
                <span>Declaro ser mayor de 18 años o contar con autorización de mi tutor.</span>
              </label>

              <fieldset className="optional-prefs">
                <legend>Preferencias opcionales (no obligatorias)</legend>
                <label className="checkline">
                  <input type="checkbox" name="notifications" />
                  <span>Quiero recibir notificaciones opcionales sobre mis clases.</span>
                </label>
                <label className="checkline">
                  <input type="checkbox" name="anonymousStatistics" />
                  <span>Acepto aportar estadísticas anónimas para mejora académica.</span>
                </label>
              </fieldset>
            </>
          )}

          {['verify', 'reset'].includes(mode) && !token && (
            <p className="info">Abre el enlace que recibiste por correo. Si venció, solicita otro.</p>
          )}

          <button className="primary" disabled={['verify', 'reset'].includes(mode) && !token}>
            {mode === 'login'
              ? 'Iniciar sesión'
              : mode === 'register'
                ? 'Registrarme'
                : mode === 'verify'
                  ? 'Verificar correo'
                  : mode === 'reset'
                    ? 'Actualizar contraseña'
                    : 'Enviar enlace'}
          </button>

          <div className="actions">
            {mode !== 'login' && (
              <button type="button" onClick={() => setMode('login')}>
                Volver a iniciar sesión
              </button>
            )}
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => setMode('register')}>
                  Crear cuenta
                </button>
                <button type="button" onClick={() => setMode('recover')}>
                  Olvidé mi contraseña
                </button>
              </>
            )}
            <button type="button" onClick={() => setMode('resend')}>
              Reenviar verificación
            </button>
            <button type="button" onClick={onNorms}>
              Normativas públicas
            </button>
          </div>
        </SubmitForm>
      </div>
    </div>
  );
}

export function ConsentNotice({ onDone }: { onDone: () => void }) {
  const [missing, setMissing] = useState<LegalDocument[]>([]);
  const [error, setError] = useState<unknown>();
  const [revision, setRevision] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const c = new AbortController();
    Promise.all([
      api.get<{ items: LegalDocument[] }>('/legal-documents', c.signal),
      api.all<{ document: { id: string } }>('/me/consents', c.signal)
    ])
      .then(([legal, consents]) => {
        if (!c.signal.aborted) {
          setMissing(legal.items.filter(d => !consents.some(x => x.document.id === d.id)));
        }
      })
      .catch(e => {
        if (!c.signal.aborted) setError(e);
      });
    return () => c.abort();
  }, [revision]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (missing.length > 0 && !el.open) el.showModal();
    else if (missing.length === 0 && el.open) el.close();
  }, [missing.length]);

  if (error) {
    return (
      <div className="info">
        No se pudo consultar la actualización de documentos legales.{' '}
        <button
          type="button"
          onClick={() => {
            setError(undefined);
            setRevision(x => x + 1);
          }}
        >
          Reintentar
        </button>
      </div>
    );
  }
  if (!missing.length) return null;

  return (
    <dialog
      ref={dialogRef}
      className="consent-modal"
      aria-labelledby="consent-modal-title"
      onCancel={e => e.preventDefault()}
    >
      <SubmitForm
        onSave={async () => {
          for (const d of missing) await api.post('/me/consents', { documentId: d.id });
          setMissing([]);
          onDone();
        }}
      >
        <h2 id="consent-modal-title">Actualizamos nuestro aviso de privacidad y términos</h2>
        <p>Lee los cambios vigentes y confirma tu aceptación para continuar en el aula.</p>
        <LegalText documents={missing} expandFirst />
        <label className="checkline">
          <input type="checkbox" required />
          <span>He leído y acepto estas versiones.</span>
        </label>
        <button className="primary">Guardar aceptación</button>
      </SubmitForm>
    </dialog>
  );
}
