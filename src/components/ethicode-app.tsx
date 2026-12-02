'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  LayoutDashboard,
  Users,
  Library,
  Scale,
  ShieldCheck,
  Menu,
  X,
  Settings,
  GraduationCap,
  LogOut
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { Dashboard, User } from '../lib/types';
import { Action, Failure, Resource, date, labels, useResource } from '../components/api-ui';
import { Auth, ConsentNotice, PrivacyPolicyView } from '../components/auth';
import { Classes, Classroom } from '../components/classroom';
import { ActivityView } from '../components/activity';
import { Contents } from '../components/content-editor';
import { Admin, Norms, Profile } from '../components/account';
import { Landing } from '../components/landing';
import EthiGuide from '../components/ethi-guide';

type View = 'landing' | 'access' | 'norms' | 'privacy' | 'home' | 'classes' | 'class' | 'activity' | 'content' | 'admin';

export function EthicodeApp({ authMode = 'login' }: { authMode?: string }) {
  const isSpecialAuth = authMode !== 'login';
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<unknown>();
  const [retry, setRetry] = useState(0);
  const [view, setView] = useState<View>(isSpecialAuth ? 'access' : 'landing');
  const [authTargetMode, setAuthTargetMode] = useState<string>(authMode);
  const hadSessionRef = useRef(false);
  const [classId, setClassId] = useState('');
  const [activityId, setActivityId] = useState('');
  const [mobile, setMobile] = useState(false);
  const [profile, setProfile] = useState(false);
  const [hint, setHint] = useState<string>();
  const [notice, setNotice] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  function clear() {
    hadSessionRef.current = false;
    setUser(null);
    setView('landing');
    setAuthTargetMode('login');
    setProfile(false);
    setClassId('');
    setActivityId('');
    setHint(undefined);
  }

  useEffect(() => {
    let alive = true;
    api.onUnauthorized = () => {
      if (alive) {
        const had = hadSessionRef.current;
        clear();
        setView('access');
        if (had) setNotice('Tu sesión terminó. Inicia sesión nuevamente.');
      }
    };
    setError(undefined);
    setReady(false);
    api
      .session()
      .then(s => {
        if (alive) {
          hadSessionRef.current = true;
          setUser(s.user);
          if (authMode === 'login') setView('home');
        }
      })
      .catch(e => {
        if (alive && !(e instanceof ApiError && e.status === 401)) setError(e);
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
      api.onUnauthorized = undefined;
    };
  }, [retry, authMode]);

  useEffect(() => {
    if (profile) dialog.current?.showModal();
    else dialog.current?.close();
  }, [profile]);

  function go(next: View) {
    setView(next);
    setMobile(false);
    setProfile(false);
    setHint(undefined);
    window.scrollTo({ top: 0 });
  }

  function openAuth(mode: 'login' | 'register') {
    setAuthTargetMode(mode);
    go('access');
  }

  function openClass(id: string) {
    setClassId(id);
    go('class');
  }

  function openActivity(id: string) {
    setActivityId(id);
    go('activity');
  }

  if (!user) {
    return (
      <div className="public-app">
        <a className="skip" href="#main">
          Saltar al contenido
        </a>
        <header className="public-topbar">
          <div className="public-topbar-inner">
            <div className="public-brand-group">
              <button
                type="button"
                className="public-brand-btn"
                aria-label="ETHI-CODE, ir al inicio"
                onClick={() => go('landing')}
              >
                <img src="/brand/logo.png" alt="ETHI-CODE" />
              </button>
              <span className="public-inst">Universidad Politécnica de Chiapas · Ética profesional</span>
            </div>
            <nav className="public-nav" aria-label="Navegación pública">
              <button
                type="button"
                className={view === 'norms' ? 'nav-link active' : 'nav-link'}
                onClick={() => go('norms')}
              >
                Normativas
              </button>
              <button
                type="button"
                className={view === 'privacy' ? 'nav-link active' : 'nav-link'}
                onClick={() => go('privacy')}
              >
                Aviso de privacidad
              </button>
              <button type="button" onClick={() => openAuth('login')}>
                Iniciar sesión
              </button>
              <button type="button" className="primary" onClick={() => openAuth('register')}>
                Crear cuenta
              </button>
            </nav>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="public-main">
          {!ready && isSpecialAuth ? (
            <p role="status" className="info">
              Comprobando sesión…
            </p>
          ) : (
            <>
              {error && view === 'access' && (
                <>
                  <Failure error={error} />
                  <button type="button" onClick={() => setRetry(x => x + 1)}>
                    Reintentar conexión
                  </button>
                </>
              )}
              {notice && (
                <p role="status" className="info">
                  {notice}{' '}
                  <button type="button" onClick={() => setNotice('')}>
                    Cerrar aviso
                  </button>
                </p>
              )}
              {view === 'landing' && (
                <Landing
                  onLogin={() => openAuth('login')}
                  onRegister={() => openAuth('register')}
                  onNorms={() => go('norms')}
                  onPrivacy={() => go('privacy')}
                />
              )}
              {view === 'access' && (
                <Auth
                  mode={authTargetMode}
                  onNorms={() => go('norms')}
                  onBack={isSpecialAuth ? undefined : () => go('landing')}
                  onLogin={u => {
                    hadSessionRef.current = true;
                    setUser(u);
                    setError(undefined);
                    setNotice('');
                    go('home');
                  }}
                />
              )}
              {view === 'norms' && (
                <div>
                  <button type="button" className="back" onClick={() => go('landing')}>
                    <ArrowLeft size={16} aria-hidden="true" /> Volver al inicio
                  </button>
                  <Norms />
                </div>
              )}
              {view === 'privacy' && (
                <PrivacyPolicyView onBack={() => go('landing')} onRegister={() => openAuth('register')} />
              )}
            </>
          )}
        </main>

        <footer className="public-footer">
          <div className="public-footer-inner">
            <span>ETHI-CODE · Aprendizaje ético en ingeniería de software</span>
            <div className="public-footer-links">
              <button type="button" className="text-button" onClick={() => go('norms')}>
                Normativas públicas
              </button>
              <button type="button" className="text-button" onClick={() => go('privacy')}>
                Aviso de privacidad
              </button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  const manager = user.role !== 'student';
  const nav = [
    { id: 'home', name: 'Inicio', icon: LayoutDashboard },
    { id: 'classes', name: 'Mis clases', icon: Users },
    ...(manager ? [{ id: 'content', name: 'Mi contenido', icon: Library }] : []),
    { id: 'norms', name: 'Normativas', icon: Scale },
    ...(user.role === 'admin' ? [{ id: 'admin', name: 'Administración', icon: ShieldCheck }] : [])
  ];

  return (
    <div className="live-app">
      <a className="skip" href="#main">
        Saltar al contenido
      </a>
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <div className="brand">
          <img src="/brand/logo.png" alt="ETHI-CODE" />
          <button
            type="button"
            className="mobile-only icon-button"
            aria-label="Cerrar menú"
            onClick={() => setMobile(false)}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="workspace-label">
          <GraduationCap size={18} aria-hidden="true" />
          <span>Aula de ética</span>
        </div>
        <nav aria-label="Navegación principal">
          {nav.map(n => (
            <button
              type="button"
              key={n.id}
              className={view === n.id || (['class', 'activity'].includes(view) && n.id === 'classes') ? 'active' : ''}
              aria-current={view === n.id ? 'page' : undefined}
              onClick={() => go(n.id as View)}
            >
              <n.icon size={20} aria-hidden="true" />
              {n.name}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="ethi-note">
            <img src="/brand/ethi.png" alt="ETHI" />
            <p>Una buena decisión empieza con una buena pregunta.</p>
          </div>
          <button type="button" className="profile-button" onClick={() => setProfile(true)}>
            <span className="avatar" aria-hidden="true">
              {user.name.slice(0, 1)}
            </span>
            <span className="grow">
              <strong>{user.name}</strong>
              <span className="meta">{labels[user.role]}</span>
            </span>
            <Settings size={17} aria-hidden="true" />
          </button>
        </div>
      </aside>
      {mobile && <button type="button" className="scrim" aria-label="Cerrar navegación" onClick={() => setMobile(false)} />}
      <div className="shell">
        <header className="topbar">
          <button
            type="button"
            className="mobile-only icon-button"
            aria-label="Abrir menú"
            aria-expanded={mobile}
            onClick={() => setMobile(true)}
          >
            <Menu aria-hidden="true" />
          </button>
          <span>Universidad Politécnica de Chiapas / Ética profesional</span>
          <Action
            run={async () => {
              await api.logout();
              clear();
            }}
          >
            <LogOut size={16} aria-hidden="true" />
            Cerrar sesión
          </Action>
        </header>
        <main id="main" tabIndex={-1}>
          {!ready ? (
            <p role="status" className="info">
              Comprobando sesión…
            </p>
          ) : (
            <>
              {error && (
                <>
                  <Failure error={error} />
                  <button type="button" onClick={() => setRetry(x => x + 1)}>
                    Reintentar conexión
                  </button>
                </>
              )}
              {notice && (
                <p role="status" className="info">
                  {notice}{' '}
                  <button type="button" onClick={() => setNotice('')}>
                    Cerrar aviso
                  </button>
                </p>
              )}
              <ConsentNotice key={user.id} onDone={() => setNotice('Aceptación de documentos guardada.')} />
              {view === 'norms' && <Norms />}
              {view === 'home' && (
                <Home user={user} onClass={openClass} onActivity={openActivity} onClasses={() => go('classes')} />
              )}
              {view === 'classes' && <Classes user={user} onOpen={openClass} />}
              {view === 'class' && <Classroom key={classId} id={classId} user={user} onActivity={openActivity} />}
              {view === 'activity' && (
                <ActivityView key={activityId} id={activityId} user={user} onClass={openClass} onHint={setHint} />
              )}
              {manager && view === 'content' && <Contents user={user} />}
              {user.role === 'admin' && view === 'admin' && <Admin user={user} />}
            </>
          )}
          <footer>ETHI-CODE · Aprendizaje ético en ingeniería de software</footer>
        </main>
      </div>
      <EthiGuide
        key={user.id}
        userId={user.id}
        role={user.role}
        enabled={ready && view !== 'access' && !profile}
        activityKey={hint}
      />
      <dialog ref={dialog} className="account-dialog" onCancel={() => setProfile(false)} onClose={() => setProfile(false)}>
        <button
          type="button"
          autoFocus
          className="close icon-button"
          aria-label="Cerrar perfil"
          onClick={() => setProfile(false)}
        >
          <X aria-hidden="true" />
        </button>
        {profile && <Profile user={user} onUser={setUser} onLogout={clear} />}
      </dialog>
    </div>
  );
}

function Home({
  user,
  onClass,
  onActivity,
  onClasses
}: {
  user: User;
  onClass: (id: string) => void;
  onActivity: (id: string) => void;
  onClasses: () => void;
}) {
  const state = useResource<Dashboard>('/dashboard');
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Tu espacio de aprendizaje</h1>
          <p>
            Hola, {user.name.split(' ')[0]}.{' '}
            {user.role === 'student'
              ? 'Continúa donde lo dejaste. Cada decisión cuenta.'
              : 'Organiza tus clases y acompaña cada avance.'}
          </p>
        </div>
      </div>
      <Resource state={state}>
        {d => (
          <>
            <section className="continue-panel">
              <div className="continue-copy">
                <h2>
                  {user.role === 'student'
                    ? 'Aprende a reconocer lo que el código no debería revelar.'
                    : 'El aprendizaje también se acompaña.'}
                </h2>
                <p>
                  {d.activeClasses} {d.activeClasses === 1 ? 'clase activa' : 'clases activas'}. Revisa tus actividades
                  y decisiones sobre privacidad.
                </p>
                <button
                  type="button"
                  className="yellow"
                  onClick={() => (d.upcoming[0] ? onActivity(d.upcoming[0].assignmentId) : onClasses())}
                >
                  {d.upcoming.length ? 'Continuar actividad' : 'Ir a mis clases'}
                </button>
              </div>
              <BookOpen size={90} aria-hidden="true" />
            </section>
            <h2 className="section-heading">Actividades próximas</h2>
            <div className="activity-list">
              {d.upcoming.map(a => (
                <div className="activity-row" key={a.assignmentId}>
                  <span className="grow">
                    <strong>{a.title}</strong>
                    <span className="meta">
                      {a.className} · Cierre: {date(a.dueAt)}
                    </span>
                  </span>
                  <button type="button" onClick={() => onActivity(a.assignmentId)}>
                    Abrir actividad
                  </button>
                  <button type="button" onClick={() => onClass(a.classId)}>
                    Ver clase
                  </button>
                </div>
              ))}
              {!d.upcoming.length && (
                <p className="info">No hay actividades próximas. Consulta tus clases para ver el historial.</p>
              )}
            </div>
            {user.role !== 'student' && (
              <>
                <h2 className="section-heading">Entregas por revisar</h2>
                <div className="activity-list">
                  {d.pendingReviews.map(r => (
                    <button
                      type="button"
                      className="activity-row"
                      key={r.attemptId}
                      onClick={() => onActivity(r.assignmentId)}
                    >
                      <span className="grow">
                        <strong>{r.title}</strong>
                        <span className="meta">
                          {r.studentName} · {date(r.submittedAt)}
                        </span>
                      </span>
                      <span>{r.reviewRequested ? 'Revisión solicitada' : 'Por calificar'}</span>
                    </button>
                  ))}
                  {!d.pendingReviews.length && <p className="info">No hay entregas pendientes de revisión.</p>}
                </div>
              </>
            )}
            <h2 className="section-heading">Reconocimientos recientes</h2>
            <div className="badges">
              {d.recentAwards.map(a => (
                <article className="badge" key={a.awardId}>
                  <h3>{a.badgeName}</h3>
                  <p>{date(a.awardedAt)}</p>
                  <button type="button" onClick={() => onClass(a.classId)}>
                    Ver clase
                  </button>
                </article>
              ))}
              {!d.recentAwards.length && <p>Aquí aparecerán las insignias otorgadas.</p>}
            </div>
          </>
        )}
      </Resource>
    </>
  );
}
