'use client';
import { useState } from 'react';
import { FileText, ListChecks, Plus, Trash2 } from 'lucide-react';
import { api, query } from '../lib/api';
import type { ActivityDetail, ActivitySummary, Class, Member, Page, Roadmap, StudentResultSummary, User } from '../lib/types';
import { Action, Field, Pager, Resource, SubmitForm, date, labels, text, useResource } from './api-ui';
import { ActivityBuilder } from './activity-builder';

export function Classes({ user, onOpen }: { user: User; onOpen: (id: string) => void }) {
  const [rev, refresh] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('active');
  const state = useResource<Page<Class>>(`/classes?status=${status}&page=${page}`, rev);
  const isTeacher = user.role !== 'student';

  return (
    <>
      <h1>Mis clases</h1>
      <SubmitForm
        onSave={async f => {
          if (isTeacher) {
            const c = await api.post<Class>('/classes', {
              name: text(f, 'name'),
              description: text(f, 'description')
            });
            onOpen(c.id);
          } else {
            const c = await api.post<{ classId: string }>('/classes/join', { code: text(f, 'code') });
            onOpen(c.classId);
          }
          refresh(x => x + 1);
        }}
      >
        <h2>{isTeacher ? 'Crear clase' : 'Unirme a una clase'}</h2>
        {isTeacher ? (
          <>
            <Field label="Nombre de la clase" name="name" required maxLength={200} />
            <Field label="Descripción" name="description" maxLength={4000} />
          </>
        ) : (
          <Field label="Código compartido por tu maestro" name="code" required />
        )}
        <button className="primary">{isTeacher ? 'Crear clase' : 'Unirme'}</button>
      </SubmitForm>

      <label>
        <span>Mostrar</span>
        <select
          value={status}
          onChange={e => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="active">Clases activas</option>
          <option value="archived">Clases archivadas</option>
        </select>
      </label>

      <Resource state={state}>
        {d => (
          <div className="class-grid">
            {!d.items.length && <p className="info">No hay clases en esta lista.</p>}
            {d.items.map(c => (
              <article className="class-card" key={c.id}>
                <div className="class-body">
                  <h2>{c.name}</h2>
                  <p>{c.description}</p>
                  <p>Maestro: {c.teacher.name}</p>
                  <button type="button" className="primary" onClick={() => onOpen(c.id)}>
                    Abrir clase
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Resource>
      <Pager page={page} setPage={setPage} data={state.data} />
    </>
  );
}

export function Classroom({
  id,
  user,
  onActivity
}: {
  id: string;
  user: User;
  onActivity: (activityId: string) => void;
}) {
  const [tab, setTab] = useState<'Actividades' | 'Alumnos' | 'Progreso'>('Actividades');
  const [rev, refresh] = useState(0);
  const [invitation, setInvitation] = useState<{ code: string; expiresAt: string } | null>(null);
  const state = useResource<Class>(`/classes/${id}`, rev);
  const changed = () => refresh(x => x + 1);

  return (
    <Resource state={state}>
      {c => {
        const isTeacher = user.role !== 'student' && (user.role === 'admin' || c.teacher.id === user.id);
        const active = c.status === 'active';

        return (
          <>
            <h1>{c.name}</h1>
            <p>{c.description}</p>
            <p>Maestro: {c.teacher.name}</p>
            {!active && <p className="info">Clase archivada: el historial está disponible en modo de lectura.</p>}

            {isTeacher && (
              <details>
                <summary>Configuración y código de ingreso</summary>
                <SubmitForm
                  onSave={async f => {
                    await api.patch(`/classes/${id}`, {
                      name: text(f, 'name'),
                      description: text(f, 'description')
                    });
                    changed();
                  }}
                >
                  <Field label="Nombre" name="name" defaultValue={c.name} maxLength={200} required disabled={!active} />
                  <Field
                    label="Descripción"
                    name="description"
                    defaultValue={c.description}
                    maxLength={4000}
                    disabled={!active}
                  />
                  <button disabled={!active}>Guardar cambios</button>
                </SubmitForm>

                <div className="actions">
                  <Action
                    run={async () => {
                      if (
                        active &&
                        !confirm('¿Archivar esta clase? Se conservará el historial y se invalidará su código de ingreso.')
                      )
                        return;
                      await api.patch(`/classes/${id}`, { status: active ? 'archived' : 'active' });
                      setInvitation(null);
                      changed();
                    }}
                  >
                    {active ? 'Archivar clase' : 'Reactivar clase'}
                  </Action>
                  <Action
                    disabled={!active}
                    run={async () => {
                      if (invitation && !confirm('¿Generar otro código? El anterior dejará de funcionar.')) return;
                      setInvitation(await api.post(`/classes/${id}/invitation`));
                    }}
                  >
                    Generar código de ingreso
                  </Action>
                </div>

                {invitation && (
                  <div className="info">
                    <strong>{invitation.code}</strong>
                    <p>Vence: {date(invitation.expiresAt)}. Copia el código ahora; no se recupera al recargar.</p>
                    <Action run={() => navigator.clipboard.writeText(invitation.code)}>Copiar código</Action>
                  </div>
                )}
              </details>
            )}

            <div className="tabs">
              {(['Actividades', ...(isTeacher ? ['Alumnos'] : []), 'Progreso'] as const).map(t => (
                <button
                  type="button"
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t as 'Actividades' | 'Alumnos' | 'Progreso')}
                >
                  {t}
                </button>
              ))}
            </div>

            {tab === 'Actividades' && (
              <ClassActivities classId={id} isTeacher={isTeacher} active={active} onActivity={onActivity} />
            )}
            {tab === 'Alumnos' && isTeacher && <Members id={id} active={active} />}
            {tab === 'Progreso' && <Progress id={id} user={user} manager={isTeacher} />}
          </>
        );
      }}
    </Resource>
  );
}

function ClassActivities({
  classId,
  isTeacher,
  active,
  onActivity
}: {
  classId: string;
  isTeacher: boolean;
  active: boolean;
  onActivity: (activityId: string) => void;
}) {
  const [rev, refresh] = useState(0);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ActivityDetail | null>(null);
  const [editingLocked, setEditingLocked] = useState(false);

  const state = useResource<Page<ActivitySummary>>(`/classes/${classId}/activities?page=${page}`, rev);

  return (
    <>
      <div className="section-heading">
        <h2>{isTeacher ? 'Cuestionarios y anuncios' : 'Tareas y avisos'}</h2>
        {isTeacher && active && !creating && !editing && (
          <button type="button" className="primary" onClick={() => setCreating(true)}>
            <Plus size={17} aria-hidden="true" /> Nueva actividad
          </button>
        )}
      </div>

      {(creating || editing) && (
        <ActivityBuilder
          key={editing?.id ?? 'new'}
          classId={classId}
          initial={editing}
          locked={editingLocked}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
            setEditingLocked(false);
          }}
          onSaved={() => {
            setCreating(false);
            setEditing(null);
            setEditingLocked(false);
            refresh(x => x + 1);
          }}
        />
      )}

      <Resource state={state}>
        {d => (
          <div className="activity-list">
            {!d.items.length && (
              <p className="info">
                {isTeacher
                  ? 'Todavía no hay actividades en esta clase. Usa "Nueva actividad" para crear un cuestionario o anuncio.'
                  : 'Todavía no hay cuestionarios ni avisos publicados en esta clase.'}
              </p>
            )}
            {d.items.map(item => (
              <div className="activity-row" key={item.id}>
                <div className={`activity-icon ${item.type === 'quiz' ? 'exercise' : ''}`} aria-hidden="true">
                  {item.type === 'quiz' ? <ListChecks size={20} /> : <FileText size={20} />}
                </div>
                <span className="grow">
                  <strong>{item.title}</strong>
                  <span className="meta">
                    {labels[item.type] ?? item.type}
                    {item.type === 'quiz' && item.questionCount !== undefined
                      ? ` · ${item.questionCount} preguntas`
                      : ''}
                    {item.dueAt ? ` · Cierre: ${date(item.dueAt)}` : ''}
                  </span>
                </span>
                {!isTeacher && item.type === 'announcement' && (
                  <span className={`status ${item.readAt ? 'success' : ''}`}>
                    {item.readAt ? 'Leído' : 'Nuevo'}
                  </span>
                )}
                {!isTeacher && item.type === 'quiz' && (
                  <span className={`status ${item.passed ? 'success' : ''}`}>
                    {item.score !== null && item.score !== undefined ? `${item.score}/100` : 'Pendiente'}
                  </span>
                )}
                <button type="button" className="primary" onClick={() => onActivity(item.id)}>
                  {isTeacher ? 'Ver' : item.type === 'quiz' ? 'Responder' : 'Leer'}
                </button>
                {isTeacher && active && (
                  <>
                    <Action
                      run={async () => {
                        const detail = await api.get<ActivityDetail>(`/activities/${item.id}`);
                        let locked = false;
                        if (detail.type === 'quiz') {
                          try {
                            const results = await api.get<Page<StudentResultSummary>>(
                              `/activities/${item.id}/results?pageSize=1`
                            );
                            locked = results.total > 0;
                          } catch {
                            // Si no se puede consultar, el backend seguirá bloqueando con POLICY_FROZEN.
                          }
                        }
                        setEditingLocked(locked);
                        setEditing(detail);
                        setCreating(false);
                      }}
                    >
                      Editar
                    </Action>
                    <Action
                      run={async () => {
                        if (!confirm(`¿Eliminar "${item.title}"?`)) return;
                        await api.delete(`/activities/${item.id}`);
                        refresh(x => x + 1);
                      }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </Action>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Resource>
      <Pager page={page} setPage={setPage} data={state.data} />
    </>
  );
}

function Members({ id, active }: { id: string; active: boolean }) {
  const [rev, refresh] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const state = useResource<Page<Member>>(`/classes/${id}/members${query({ q, status, page: String(page) })}`, rev);

  return (
    <>
      <h2>Alumnos inscritos</h2>
      {active && (
        <SubmitForm
          onSave={async f => {
            await api.post(`/classes/${id}/members`, { email: text(f, 'email') });
            refresh(x => x + 1);
          }}
        >
          <Field label="Correo del alumno" name="email" type="email" required />
          <button>Inscribir o reinscribir</button>
        </SubmitForm>
      )}
      <div className="filterbar">
        <Field
          label="Buscar nombre, correo o matrícula"
          value={q}
          onChange={e => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <label>
          <span>Inscripción</span>
          <select
            value={status}
            onChange={e => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="active">Activa</option>
            <option value="removed">Retirada</option>
          </select>
        </label>
      </div>
      <Resource state={state}>
        {d => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Matrícula</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {d.items.map(m => (
                  <tr key={m.student.id}>
                    <td>
                      {m.student.name}
                      <span className="meta">{m.student.email}</span>
                    </td>
                    <td>{m.student.studentNumber ?? 'Sin matrícula'}</td>
                    <td>
                      {active && (
                        <Action
                          run={async () => {
                            if (m.status === 'active') {
                              if (!confirm('¿Retirar al alumno? Sus entregas se conservarán.')) return;
                              await api.delete(`/classes/${id}/members/${m.student.id}`);
                            } else {
                              await api.post(`/classes/${id}/members`, { studentId: m.student.id });
                            }
                            refresh(x => x + 1);
                          }}
                        >
                          {m.status === 'active' ? 'Retirar' : 'Reinscribir'}
                        </Action>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!d.items.length && <p className="info">No hay alumnos con estos filtros.</p>}
          </div>
        )}
      </Resource>
      <Pager page={page} setPage={setPage} data={state.data} />
    </>
  );
}

type GroupProgress = {
  student: { id: string; name: string; studentNumber: string | null };
  completionPercent: number;
  accreditationPercent: number;
};

function Progress({ id, user, manager }: { id: string; user: User; manager: boolean }) {
  const [student, setStudent] = useState(manager ? '' : user.id);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('active');
  const group = useResource<Page<GroupProgress>>(manager ? `/classes/${id}/progress?status=${status}&page=${page}` : null);
  const roadmap = useResource<Roadmap>(student ? `/classes/${id}/progress/${student}` : null);

  return (
    <>
      <h2>Avance en la clase</h2>
      {manager && (
        <>
          <label>
            <span>Inscripciones</span>
            <select
              value={status}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
                setStudent('');
              }}
            >
              <option value="active">Activas</option>
              <option value="removed">Retiradas</option>
            </select>
          </label>
          <Resource state={group}>
            {d => (
              <div className="activity-list">
                {d.items.map(p => (
                  <button
                    type="button"
                    className="activity-row"
                    key={p.student.id}
                    onClick={() => setStudent(p.student.id)}
                  >
                    <span className="grow">
                      {p.student.name} · {p.student.studentNumber ?? 'Sin matrícula'}
                    </span>
                    <span>
                      Entregado {p.completionPercent}% · Acreditado {p.accreditationPercent}%
                    </span>
                  </button>
                ))}
                {!d.items.length && <p className="info">No hay alumnos en esta lista.</p>}
              </div>
            )}
          </Resource>
          <Pager page={page} setPage={setPage} data={group.data} />
        </>
      )}

      <Resource state={roadmap}>
        {r => (
          <>
            <div className="section-heading">
              <h2>{r.student.name}</h2>
              <Action
                className="primary"
                run={async () => {
                  const blob = await api.downloadProgress(id, student);
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'reporte-de-avance-ethicode.pdf';
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
              >
                Descargar reporte de avance
              </Action>
            </div>
            <p>
              {r.requiredTotal
                ? `Entregado: ${r.completionPercent}% · Acreditado: ${r.accreditationPercent}%`
                : 'Sin actividades obligatorias aún'}
            </p>
            {r.modules.map(m => (
              <section key={m.id}>
                <h3>{m.title}</h3>
                <div className="roadmap">
                  {m.items.map(item => (
                    <div
                      className={`roadmap-row ${item.countsTowardProgress ? '' : 'historical'}`}
                      key={item.assignmentId}
                    >
                      <span className="grow">
                        <strong>{item.title}</strong>
                        <span className="meta">
                          {item.required ? 'Obligatoria' : 'Opcional'}
                          {item.archived ? ' · Archivada' : ''} · {date(item.lastActivityAt)}
                        </span>
                      </span>
                      <span>
                        {labels[item.status]}
                        {item.score !== null ? ` · ${item.score}/100` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </Resource>
    </>
  );
}
