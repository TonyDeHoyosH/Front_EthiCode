'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, HelpCircle } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { ActivityDetail, AttemptResult, CheckAnswerResult, Page, StudentResultSummary, User } from '../lib/types';
import { Action, Failure, Resource, date, useResource } from './api-ui';

export function ActivityPlayer({
  activityId,
  user,
  onBack,
  onAskHelp
}: {
  activityId: string;
  user: User;
  onBack: () => void;
  onAskHelp: (questionId: string, hintText: string) => void;
}) {
  const [rev, refresh] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [verified, setVerified] = useState<Record<string, CheckAnswerResult>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const submitKey = useRef<string>('');
  const questionFocus = useRef<HTMLFieldSetElement>(null);
  useEffect(() => { questionFocus.current?.focus(); }, [index]);

  const state = useResource<ActivityDetail>(`/activities/${activityId}`, rev);
  const isTeacher = user.role !== 'student';
  const teacherResults = useResource<Page<StudentResultSummary>>(
    isTeacher && state.data?.type === 'quiz' ? `/activities/${activityId}/results?pageSize=100` : null,
    rev
  );
  const mine = useResource<AttemptResult | null>(
    !isTeacher && state.data?.type === 'quiz' ? `/activities/${activityId}/my-result` : null,
    rev
  );

  return (
    <Resource state={state}>
      {activity => {
        if (activity.type === 'announcement') {
          return (
            <section className="activity-player" aria-labelledby="activity-title">
              <button type="button" className="back" onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" /> Volver a la clase
              </button>
              <div className="reading">
                <h1 id="activity-title">{activity.title}</h1>
                <p className="meta">Anuncio · Publicado {date(activity.createdAt)}</p>
                <div className="plain-text">{activity.body}</div>

                {!!activity.links?.length && (
                  <div className="announcement-links">
                    <h2>Enlaces recomendados</h2>
                    <ul>
                      {activity.links.map((link, i) => (
                        <li key={i}>
                          <a
                            href={/^https:\/\//i.test(link.url) ? link.url : undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {link.label} <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!isTeacher && (
                  <div className="actions">
                    <Action
                      className="primary"
                      disabled={!!activity.readAt}
                      run={async () => {
                        await api.post(`/activities/${activityId}/read`, {});
                        refresh(x => x + 1);
                      }}
                    >
                      {activity.readAt ? 'Anuncio leído' : 'Marcar como leído'}
                    </Action>
                  </div>
                )}
              </div>
            </section>
          );
        }

        const questions = activity.questions ?? [];
        const current = questions[index];
        const shownResult = result ?? (!retrying ? (mine.data ?? null) : null);

        if (isTeacher) {
          return (
            <section className="activity-player" aria-labelledby="activity-title">
              <button type="button" className="back" onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" /> Volver a la clase
              </button>
              <div className="reading">
                <h1 id="activity-title">{activity.title}</h1>
                {activity.description && <p>{activity.description}</p>}
                <p className="meta">
                  {questions.length} preguntas · Acreditación {activity.passingScore ?? 70}/100 · Cierre:{' '}
                  {date(activity.dueAt)}
                </p>
              </div>

              <h2>Resultados de alumnos</h2>
              <Resource state={teacherResults}>
                {d => (
                  <div className="table-wrap">
                    {!d.items.length ? (
                      <p className="info">Ningún alumno ha enviado este cuestionario todavía.</p>
                    ) : (
                      <table>
                        <thead>
                          <tr>
                            <th>Alumno</th>
                            <th>Calificación</th>
                            <th>Estado</th>
                            <th>Fecha de envío</th>
                          </tr>
                        </thead>
                        <tbody>
                          {d.items.map(r => (
                            <tr key={r.student.id}>
                              <td>
                                {r.student.name}
                                <span className="meta">{r.student.email}</span>
                              </td>
                              <td>{r.score !== null ? `${r.score}/100` : 'Sin envío'}</td>
                              <td>{r.passed === null ? 'Pendiente' : r.passed ? 'Acreditado' : 'Por mejorar'}</td>
                              <td>{date(r.submittedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </Resource>
            </section>
          );
        }

        if (shownResult) {
          return (
            <section className="activity-player" aria-labelledby="activity-title">
              <button type="button" className="back" onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" /> Volver a la clase
              </button>
              <div className="answer-panel">
                <h1 id="activity-title">{activity.title}</h1>
                <p className="info">
                  Calificación: <strong>{shownResult.score}/100</strong> ·{' '}
                  {shownResult.passed ? 'Acreditado' : 'Por mejorar'}
                </p>
                <p className="meta">Enviado: {date(shownResult.submittedAt)}</p>
                {shownResult.feedback.map((f, i) => (
                  <article className="feedback-item" key={f.questionId}>
                    <h3>
                      Pregunta {i + 1} · {f.correct ? 'Correcta' : 'Incorrecta'} ({f.pointsEarned}/{f.pointsPossible})
                    </h3>
                    {f.explanation && <p>{f.explanation}</p>}
                  </article>
                ))}
                <div className="actions">
                  <button type="button" className="primary" onClick={onBack}>
                    Regresar a la clase
                  </button>
                  {activity.maxAttempts !== 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRetrying(true);
                        setResult(null);
                        setSelected({});
                        setVerified({});
                        setIndex(0);
                        setError(undefined);
                        submitKey.current = '';
                      }}
                    >
                      Volver a intentar
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        }

        if (!isTeacher && mine.loading && !retrying) {
          return (
            <section className="activity-player">
              <button type="button" className="back" onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" /> Volver a la clase
              </button>
              <p role="status" className="info">
                Cargando tu resultado…
              </p>
            </section>
          );
        }

        if (!current) {
          return (
            <section className="activity-player">
              <button type="button" className="back" onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" /> Volver a la clase
              </button>
              <p className="info">Este cuestionario no tiene preguntas publicadas todavía.</p>
            </section>
          );
        }

        const chosenOptionId = selected[current.id] ?? '';
        const checkState = verified[current.id];
        const isLast = index === questions.length - 1;

        async function handleVerify() {
          if (!chosenOptionId) {
            setError(new Error('Escoge una respuesta antes de verificar.'));
            return;
          }
          setBusy(true);
          setError(undefined);
          try {
            const res = await api.post<CheckAnswerResult>(`/activities/${activityId}/check-answer`, {
              questionId: current.id,
              optionId: chosenOptionId
            });
            setVerified(old => ({ ...old, [current.id]: res }));
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        }

        async function handleNextOrSubmit() {
          setError(undefined);
          if (!isLast) {
            setIndex(i => i + 1);
            return;
          }
          const unanswered = questions.findIndex(q => !selected[q.id]);
          if (unanswered !== -1) {
            setIndex(unanswered);
            setError(new Error(`Responde la pregunta ${unanswered + 1} antes de finalizar.`));
            return;
          }
          if (!confirm('¿Enviar tus respuestas definitivas? Selecciona Cancelar para revisarlas o modificarlas con Atrás.')) return;
          setBusy(true);
          submitKey.current ||= crypto.randomUUID();
          try {
            const res = await api.post<AttemptResult>(
              `/activities/${activityId}/submit`,
              {
                answers: questions.map(q => ({
                  questionId: q.id,
                  optionId: selected[q.id]
                }))
              },
              submitKey.current
            );
            submitKey.current = '';
            setRetrying(false);
            setResult(res);
          } catch (e) {
            if (e instanceof ApiError && e.status > 0 && e.status < 500) submitKey.current = '';
            setError(e);
          } finally {
            setBusy(false);
          }
        }

        return (
          <section className="activity-player" aria-labelledby="activity-title">
            <button type="button" className="back" onClick={onBack}>
              <ArrowLeft size={16} aria-hidden="true" /> Volver a la clase
            </button>

            <div className="answer-panel">
              <div className="quiz-step-header">
                <h1 id="activity-title">{activity.title}</h1>
                <span className="status" role="status" aria-live="polite">
                  Pregunta {index + 1} de {questions.length}
                </span>
              </div>
              {activity.description && <p className="meta">{activity.description}</p>}

              {current.type === 'code_choice' && (
                <div className="snippet-box">
                  <p className="meta">
                    {current.language === 'pseudocode' ? 'Pseudocódigo' : 'Código'} · Solo lectura, no se ejecuta
                  </p>
                  <div className="code-lines">
                    {current.snippet.split('\n').map((line, lineIdx) => (
                      <div className="code-line-row" key={lineIdx}>
                        <span>{lineIdx + 1}</span>
                        <code>{line || ' '}</code>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <fieldset className="question-block" ref={questionFocus} tabIndex={-1}>
                <legend>{current.prompt}</legend>
                {current.options.map(opt => (
                  <label
                    key={opt.id}
                    className={`option ${chosenOptionId === opt.id ? 'chosen' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`question-${current.id}`}
                      checked={chosenOptionId === opt.id}
                      disabled={busy}
                      onChange={() => {
                        setError(undefined);
                        setSelected(old => ({ ...old, [current.id]: opt.id }));
                      }}
                    />
                    <span>{opt.text}</span>
                  </label>
                ))}
              </fieldset>

              <Failure error={error} />

              {checkState && (
                <div
                  className={checkState.correct ? 'info verify-ok' : 'api-error'}
                  role="status"
                >
                  <strong>{checkState.correct ? 'Respuesta correcta' : 'Respuesta por mejorar'}</strong>
                  {checkState.explanation && <p>{checkState.explanation}</p>}
                </div>
              )}

              <div className="quiz-actions-bar">
                <div className="actions">
                  <button
                    type="button"
                    disabled={index === 0 || busy}
                    onClick={() => {
                      setError(undefined);
                      setIndex(i => Math.max(0, i - 1));
                    }}
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Atrás
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onAskHelp(current.id, current.hint ?? '')}
                  >
                    <HelpCircle size={16} aria-hidden="true" /> Pedir ayuda
                  </button>
                </div>

                <div className="actions">
                  <button
                    type="button"
                    disabled={!chosenOptionId || busy}
                    onClick={handleVerify}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" /> Verificar
                  </button>
                  <button
                    type="button"
                    className="primary"
                    disabled={busy}
                    onClick={handleNextOrSubmit}
                  >
                    {isLast ? 'Revisar y finalizar' : 'Seguir'}{' '}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      }}
    </Resource>
  );
}
