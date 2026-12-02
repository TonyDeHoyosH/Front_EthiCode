'use client';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import type { Answer, Assignment, Attempt, Page, Question, User } from '../lib/types';
import { Action, Failure, Field, Pager, Resource, Sources, SubmitForm, date, labels, text, useResource } from './api-ui';

export function ActivityView({
  id,
  user,
  onClass,
  onHint
}: {
  id: string;
  user: User;
  onClass: (id: string) => void;
  onHint: (id?: string) => void;
}) {
  const [rev, refresh] = useState(0);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [savingAuto, setSavingAuto] = useState(false);
  const [error, setError] = useState<unknown>();
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);

  const state = useResource<Assignment>(`/assignments/${id}`, rev);
  const history = useResource<Page<Attempt>>(`/assignments/${id}/attempts?page=${page}`, rev);
  const manager = user.role !== 'student';
  const startKey = useRef<string>('');
  const submitRequest = useRef<{ id: string; revision: number; key: string } | null>(null);
  const lock = useRef(false);
  const saveChain = useRef<Promise<Attempt | null>>(Promise.resolve(null));

  useEffect(() => {
    onHint(state.data?.questions?.some(q => q.type === 'privacy_analysis') ? id : undefined);
    return () => onHint(undefined);
  }, [id, state.data, onHint]);

  useEffect(() => {
    if (!dirty) return;
    const prevent = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);

  function accept(a: Attempt) {
    setAttempt(a);
    setAnswers(a.answers ?? []);
    setDirty(false);
  }

  async function saveSerial(currentAttempt: Attempt, currentAnswers: Answer[]): Promise<Attempt> {
    const task = saveChain.current.then(async () => {
      try {
        const saved = await api.put<Attempt>(`/attempts/${currentAttempt.id}/answers`, {
          revision: currentAttempt.revision,
          answers: currentAnswers
        });
        accept(saved);
        return saved;
      } catch (e) {
        if (e instanceof ApiError && e.code === 'REVISION_MISMATCH') {
          const latest = await api.get<Attempt>(`/attempts/${currentAttempt.id}`);
          accept(latest);
          setMessage('Este intento se modificó en otra pestaña. Se cargó la versión más reciente.');
          return latest;
        }
        throw e;
      }
    });
    saveChain.current = task.catch(() => null);
    return task;
  }

  // Serial debounced auto-save (2s) while attempt is in progress
  useEffect(() => {
    if (!dirty || !attempt || attempt.status !== 'in_progress' || manager || busy || submitRequest.current) return;
    const timer = setTimeout(() => {
      setSavingAuto(true);
      setError(undefined);
      saveSerial(attempt, answers)
        .catch(e => setError(e))
        .finally(() => setSavingAuto(false));
    }, 2000);
    return () => clearTimeout(timer);
  }, [dirty, attempt, answers, manager, busy]);

  async function perform(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    setMessage('');
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function load(aid: string) {
    if (dirty && !confirm('Tienes respuestas sin guardar. ¿Descartarlas y cargar este intento?')) return;
    accept(await api.get<Attempt>(`/attempts/${aid}`));
    submitRequest.current = null;
  }

  async function start(a: Assignment) {
    if (a.openAttemptId) {
      await load(a.openAttemptId);
      return;
    }
    startKey.current ||= crypto.randomUUID();
    try {
      const result = await api.post<Attempt>(`/assignments/${id}/attempts`, {}, startKey.current);
      accept(result);
      startKey.current = '';
      refresh(x => x + 1);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ATTEMPT_OPEN' && e.details[0]?.issue) {
        await load(e.details[0].issue);
        startKey.current = '';
      } else {
        throw e;
      }
    }
  }

  async function save() {
    if (!attempt) throw new Error('Inicia un intento antes de guardar.');
    return saveSerial(attempt, answers);
  }

  async function submit(a: Assignment) {
    if (!attempt) return;
    const missingStance = (a.questions ?? []).some(
      q => q.type === 'privacy_analysis' && !answers.some(ans => ans.questionId === q.id && 'violatesPrivacy' in ans)
    );
    if (missingStance) {
      throw new Error('Debe seleccionar una postura para continuar.');
    }
    if (!submitRequest.current && !confirm('¿Enviar tu intento definitivo? Revisa tus respuestas antes de confirmar.')) {
      return;
    }
    if (!submitRequest.current) {
      const saved = dirty ? await save() : attempt;
      submitRequest.current = { id: saved.id, revision: saved.revision, key: crypto.randomUUID() };
    }
    const p = submitRequest.current;
    try {
      const result = await api.post<Attempt>(`/attempts/${p.id}/submit`, { revision: p.revision }, p.key);
      accept(result);
      submitRequest.current = null;
      refresh(x => x + 1);
      setMessage(
        result.status === 'graded'
          ? 'Intento enviado y calificado.'
          : 'Entrega recibida. Tu profesor revisará las respuestas.'
      );
    } catch (e) {
      if (e instanceof ApiError && e.status > 0 && e.status < 500) submitRequest.current = null;
      throw e;
    }
  }

  function update(answer: Answer) {
    setAnswers(old => [...old.filter(a => a.questionId !== answer.questionId), answer]);
    setDirty(true);
  }

  return (
    <Resource state={state}>
      {a => (
        <>
          <button
            type="button"
            className="back"
            onClick={() => {
              if (!dirty || confirm('Hay respuestas sin guardar. ¿Salir de la actividad?')) onClass(a.classId);
            }}
          >
            Volver a la clase
          </button>
          <h1>{a.content.title}</h1>
          <p>
            {labels[a.content.type]} · {a.policy.maxAttempts ?? 'Sin límite de'} intentos · Acreditación{' '}
            {a.policy.passingScore}/100
          </p>
          <p>
            Apertura: {date(a.opensAt)} · Cierre: {date(a.dueAt)}
          </p>
          <div className="reading plain-text">{a.body}</div>
          <Sources sources={a.sources} />

          {!manager && a.content.type === 'lesson' && (
            <Action
              className="primary"
              disabled={!!a.completedAt || a.window !== 'open'}
              run={async () => {
                await api.post(`/assignments/${id}/completion`);
                refresh(x => x + 1);
              }}
            >
              {a.completedAt ? 'Lectura completada' : 'Marcar como leída'}
            </Action>
          )}

          {!manager && a.content.type !== 'lesson' && (
            <>
              <button
                type="button"
                className="primary"
                disabled={
                  busy ||
                  (!a.openAttemptId &&
                    (a.window !== 'open' ||
                      (a.policy.maxAttempts !== null && (a.attemptsUsed ?? 0) >= a.policy.maxAttempts))) ||
                  attempt?.status === 'in_progress'
                }
                onClick={() => perform(() => start(a))}
              >
                {a.openAttemptId ? 'Continuar intento' : 'Iniciar intento'}
              </button>
              <p>
                Intento {a.attemptsUsed ?? 0}
                {a.policy.maxAttempts !== null ? ` de ${a.policy.maxAttempts}` : ' (ilimitados)'}.{' '}
                {a.window === 'closed' ? 'La actividad cerró; ya no admite cambios.' : ''}
              </p>
            </>
          )}

          <Failure error={error} onContinueAttempt={aid => perform(() => load(aid))} />
          {message && (
            <p className="info" role="status">
              {message}
            </p>
          )}

          {attempt && (
            <section className="attempt-panel">
              <h2>
                Intento {attempt.number} · {attempt.student.name}
              </h2>
              <p>
                {labels[attempt.status]} · {date(attempt.submittedAt ?? attempt.startedAt)}
              </p>
              <fieldset
                className="form-fields"
                disabled={manager || busy || attempt.status !== 'in_progress' || a.window !== 'open' || !!submitRequest.current}
              >
                {(a.questions ?? []).map((q, i) => (
                  <QuestionInput
                    key={q.id}
                    question={q}
                    index={i}
                    answer={answers.find(x => x.questionId === q.id)}
                    onChange={update}
                  />
                ))}
              </fieldset>
              {!manager && attempt.status === 'in_progress' && (
                <div className="actions">
                  <button
                    type="button"
                    disabled={busy || a.window !== 'open' || !!submitRequest.current}
                    onClick={() =>
                      perform(async () => {
                        await save();
                        setMessage('Respuestas guardadas en el servidor.');
                      })
                    }
                  >
                    Guardar respuestas
                  </button>
                  <button
                    type="button"
                    className="primary"
                    disabled={busy || a.window !== 'open'}
                    onClick={() => perform(() => submit(a))}
                  >
                    {submitRequest.current ? 'Reintentar envío' : 'Enviar intento'}
                  </button>
                  <span role="status">
                    {busy || savingAuto
                      ? 'Guardando…'
                      : dirty
                        ? 'Cambios sin guardar (autoguardado en 2 s)'
                        : 'Respuestas guardadas'}
                  </span>
                </div>
              )}
              {attempt.status !== 'in_progress' && (
                <>
                  <p className="info">
                    {attempt.score !== null
                      ? `Calificación: ${attempt.score}/100${attempt.passed ? ' · Acreditado' : ''}`
                      : attempt.status === 'graded' && !attempt.feedbackReleased
                        ? `Tu calificación se publicará al cierre de la actividad (${date(a.dueAt)}).`
                        : 'Entregado, pendiente de calificación.'}
                  </p>
                  {attempt.teacherComment && <p className="plain-text">{attempt.teacherComment}</p>}
                  {attempt.feedback?.map(f => (
                    <article className="feedback-item" key={f.questionId}>
                      <h3>Pregunta {(a.questions ?? []).findIndex(q => q.id === f.questionId) + 1}</h3>
                      <p>
                        {f.pointsEarned}/{f.pointsPossible} puntos ·{' '}
                        {f.correct === null ? 'Revisión docente' : f.correct ? 'Respuesta correcta' : 'Por mejorar'}
                      </p>
                      <p>{f.explanation}</p>
                      <Sources sources={[f.source]} />
                    </article>
                  ))}
                </>
              )}
              {manager && attempt.status !== 'in_progress' && (
                <SubmitForm
                  key={`${attempt.id}-${attempt.revision}`}
                  onSave={async f => {
                    accept(
                      await api.put<Attempt>(`/attempts/${attempt.id}/grade`, {
                        revision: attempt.revision,
                        score: Number(f.get('score')),
                        comment: text(f, 'comment')
                      })
                    );
                    refresh(x => x + 1);
                  }}
                >
                  <h3>{attempt.status === 'graded' ? 'Revisar calificación' : 'Calificar entrega'}</h3>
                  {attempt.openReviewRequest && (
                    <p className="info">El estudiante solicitó revisión. Guardar la calificación resuelve la solicitud.</p>
                  )}
                  <Field
                    label="Calificación"
                    name="score"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    required
                    defaultValue={attempt.score ?? ''}
                  />
                  <label>
                    <span>Retroalimentación</span>
                    <textarea name="comment" required maxLength={4000} defaultValue={attempt.teacherComment ?? ''} />
                  </label>
                  <button className="primary">Guardar calificación</button>
                </SubmitForm>
              )}
              {!manager && attempt.status === 'graded' && attempt.feedbackReleased && (
                attempt.openReviewRequest ? (
                  <p className="info">Revisión solicitada.</p>
                ) : (
                  <SubmitForm
                    onSave={async f => {
                      await api.post(`/attempts/${attempt.id}/review-request`, { reason: text(f, 'reason') });
                      accept(await api.get<Attempt>(`/attempts/${attempt.id}`));
                    }}
                  >
                    <label>
                      <span>Motivo para solicitar revisión</span>
                      <textarea name="reason" maxLength={2000} required />
                    </label>
                    <button>Solicitar revisión</button>
                  </SubmitForm>
                )
              )}
              {manager && !!attempt.gradeHistory?.length && (
                <details>
                  <summary>Historial de calificaciones</summary>
                  {attempt.gradeHistory.map(g => (
                    <p key={g.id}>
                      {date(g.createdAt)} · {g.score}/100 · {g.comment}
                    </p>
                  ))}
                </details>
              )}
            </section>
          )}

          {a.content.type !== 'lesson' && (
            <>
              <h2>{manager ? 'Entregas de estudiantes' : 'Mis intentos'}</h2>
              <Resource state={history}>
                {d => (
                  <div className="activity-list">
                    {d.items.map(t => (
                      <button
                        type="button"
                        className="activity-row"
                        key={t.id}
                        disabled={busy}
                        onClick={() => perform(() => load(t.id))}
                      >
                        <span className="grow">
                          {manager ? `${t.student.name} · ` : ''}Intento {t.number}
                          <span className="meta">{date(t.submittedAt ?? t.startedAt)}</span>
                        </span>
                        <span>
                          {labels[t.status]}
                          {t.score !== null ? ` · ${t.score}/100` : ''}
                          {t.openReviewRequest ? ' · Revisión solicitada' : ''}
                        </span>
                      </button>
                    ))}
                    {!d.items.length && <p className="info">Todavía no hay intentos.</p>}
                  </div>
                )}
              </Resource>
              <Pager page={page} setPage={setPage} data={history.data} />
            </>
          )}
        </>
      )}
    </Resource>
  );
}

function QuestionInput({
  question: q,
  index,
  answer,
  onChange
}: {
  question: Question;
  index: number;
  answer?: Answer;
  onChange: (a: Answer) => void;
}) {
  const privacy = answer && 'violatesPrivacy' in answer ? answer : undefined;
  const shortValue = answer && 'text' in answer ? answer.text : '';
  return (
    <fieldset className="question-block">
      <legend>
        {index + 1}. {q.prompt} <small>({q.points} puntos)</small>
      </legend>
      {q.type === 'single_choice' &&
        q.options.map(o => (
          <label key={o.id} className="option">
            <input
              type="radio"
              name={q.id}
              checked={!!answer && 'optionId' in answer && answer.optionId === o.id}
              onChange={() => onChange({ questionId: q.id, optionId: o.id })}
            />
            {o.text}
          </label>
        ))}
      {q.type === 'short_text' && (
        <label>
          <span>Tu respuesta</span>
          <textarea
            maxLength={q.maxLength}
            value={shortValue}
            onChange={e => onChange({ questionId: q.id, text: e.target.value })}
          />
          <span className="meta">
            {shortValue.length} / {q.maxLength} caracteres
          </span>
        </label>
      )}
      {q.type === 'privacy_analysis' && (
        <>
          <p>{q.language === 'pseudocode' ? 'Pseudocódigo' : 'Código'} · Solo lectura; no se ejecuta.</p>
          <div className="code-lines">
            {q.snippet.split('\n').map((line, i) => (
              <label key={i}>
                {q.requireLines && (
                  <input
                    type="checkbox"
                    aria-label={`Marcar línea ${i + 1}`}
                    checked={privacy?.lines?.includes(i + 1) ?? false}
                    disabled={!privacy}
                    onChange={e => {
                      if (privacy) {
                        onChange({
                          ...privacy,
                          lines: e.target.checked
                            ? [...(privacy.lines ?? []), i + 1]
                            : (privacy.lines ?? []).filter(n => n !== i + 1)
                        });
                      }
                    }}
                  />
                )}
                <span>{i + 1}</span>
                <code>{line || ' '}</code>
              </label>
            ))}
          </div>
          <p>¿Vulnera la privacidad?</p>
          {[true, false].map(value => (
            <label className="option" key={String(value)}>
              <input
                type="radio"
                name={q.id}
                checked={privacy?.violatesPrivacy === value}
                onChange={() =>
                  onChange({
                    questionId: q.id,
                    violatesPrivacy: value,
                    ...(q.requireLines ? { lines: privacy?.lines ?? [] } : {}),
                    justification: privacy?.justification ?? ''
                  })
                }
              />
              {value ? 'Sí' : 'No'}
            </label>
          ))}
          {q.requireLines && (
            <p className="meta">Selecciona una postura y marca las líneas que consideres vulnerables.</p>
          )}
          <label>
            <span>Justifica tu análisis</span>
            <textarea
              maxLength={4000}
              disabled={!privacy}
              value={privacy?.justification ?? ''}
              onChange={e => {
                if (privacy) onChange({ ...privacy, justification: e.target.value });
              }}
            />
          </label>
        </>
      )}
    </fieldset>
  );
}
