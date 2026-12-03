'use client';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Code2, Copy, FileText, ListChecks, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { ActivityDetail, ActivityInput, ActivityKind, ActivityLink, QuizQuestion } from '../lib/types';
import { Field, SubmitForm, text } from './api-ui';

function makeQuestion(type: 'single_choice' | 'code_choice'): QuizQuestion {
  const id = crypto.randomUUID().slice(0, 8);
  const options = [
    { id: 'a', text: '' },
    { id: 'b', text: '' }
  ];
  if (type === 'code_choice') {
    return {
      id,
      type: 'code_choice',
      language: 'code',
      snippet: '',
      prompt: '',
      points: 1,
      options,
      correctOptionId: 'a',
      hint: '',
      explanation: ''
    };
  }
  return {
    id,
    type: 'single_choice',
    prompt: '',
    points: 1,
    options,
    correctOptionId: 'a',
    hint: '',
    explanation: ''
  };
}

export function ActivityBuilder({
  classId,
  initial,
  locked = false,
  onSaved,
  onCancel
}: {
  classId: string;
  initial?: ActivityDetail | null;
  locked?: boolean;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<ActivityKind>(initial?.type ?? 'quiz');
  const [links, setLinks] = useState<ActivityLink[]>(initial?.links ?? []);
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    initial?.questions?.length ? initial.questions : [makeQuestion('single_choice')]
  );

  function updateQuestion(index: number, next: QuizQuestion) {
    setQuestions(old => old.map((q, i) => (i === index ? next : q)));
  }

  function moveQuestion(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    setQuestions(old => {
      const copy = [...old];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function duplicateQuestion(index: number) {
    setQuestions(old => {
      const source = old[index];
      const clone: QuizQuestion = {
        ...source,
        id: crypto.randomUUID().slice(0, 8),
        options: source.options.map(o => ({ ...o }))
      };
      const copy = [...old];
      copy.splice(index + 1, 0, clone);
      return copy;
    });
  }

  return (
    <SubmitForm
      className="builder-form"
      onSave={async f => {
        const title = text(f, 'title');
        if (!title) throw new Error('Escribe un título para la actividad.');

        let payload: ActivityInput;
        if (kind === 'announcement') {
          const body = text(f, 'body');
          if (!body) throw new Error('Escribe el mensaje del anuncio.');
          const cleanLinks = links
            .map(l => ({ label: l.label.trim(), url: l.url.trim() }))
            .filter(l => l.label || l.url);
          if (cleanLinks.some(l => !l.label || !l.url.startsWith('https://'))) {
            throw new Error('Cada enlace necesita una etiqueta y una URL válida con https://.');
          }
          payload = {
            type: 'announcement',
            title,
            body,
            links: cleanLinks,
            status: 'published'
          };
        } else {
          if (!questions.length) throw new Error('Agrega al menos una pregunta al cuestionario.');
          for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            if (!q.prompt.trim()) throw new Error(`Escribe el enunciado de la pregunta ${i + 1}.`);
            if (q.type === 'code_choice' && !q.snippet.trim()) {
              throw new Error(`Agrega el código a revisar en la pregunta ${i + 1}.`);
            }
            if (q.options.length < 2 || q.options.some(o => !o.text.trim())) {
              throw new Error(`Completa todas las opciones de la pregunta ${i + 1}.`);
            }
            if (!q.correctOptionId || !q.options.some(o => o.id === q.correctOptionId)) {
              throw new Error(`Selecciona la respuesta correcta en la pregunta ${i + 1}.`);
            }
          }
          const dueRaw = text(f, 'dueAt');
          const dueAt = locked ? (initial?.dueAt ?? null) : dueRaw ? new Date(dueRaw).toISOString() : null;
          const maxRaw = text(f, 'maxAttempts');
          payload = {
            type: 'quiz',
            title,
            description: text(f, 'description'),
            dueAt,
            maxAttempts: locked ? (initial?.maxAttempts ?? null) : maxRaw ? Number(maxRaw) : null,
            passingScore: locked ? (initial?.passingScore ?? 70) : Number(text(f, 'passingScore') || '70'),
            status: 'published',
            questions: locked ? (initial?.questions ?? questions) : questions
          };
        }

        if (initial) {
          await api.patch(`/activities/${initial.id}`, payload);
        } else {
          await api.post(`/classes/${classId}/activities`, payload);
        }
        onSaved();
      }}
    >
      <div className="builder-head">
        <h2>{initial ? 'Editar actividad' : 'Nueva actividad en la clase'}</h2>
        {!initial && (
          <div className="builder-kind-tabs" role="tablist" aria-label="Tipo de actividad">
            <button
              type="button"
              role="tab"
              aria-selected={kind === 'quiz'}
              className={kind === 'quiz' ? 'primary' : ''}
              onClick={() => setKind('quiz')}
            >
              <ListChecks size={17} aria-hidden="true" /> Cuestionario
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={kind === 'announcement'}
              className={kind === 'announcement' ? 'primary' : ''}
              onClick={() => setKind('announcement')}
            >
              <FileText size={17} aria-hidden="true" /> Anuncio
            </button>
          </div>
        )}
      </div>

      <Field
        label={kind === 'quiz' ? 'Título del cuestionario' : 'Título del anuncio'}
        name="title"
        defaultValue={initial?.title}
        maxLength={200}
        required
      />

      {locked && (
        <p className="info" role="status">
          Ya hay entregas de alumnos: las preguntas, la política y la fecha límite quedaron bloqueadas. Puedes cambiar
          el título y la descripción.
        </p>
      )}

      {kind === 'announcement' ? (
        <>
          <label>
            <span>Mensaje del anuncio</span>
            <textarea
              name="body"
              rows={5}
              maxLength={20000}
              required
              defaultValue={initial?.body ?? ''}
              placeholder="Escribe el aviso, indicaciones o lecturas recomendadas para tus alumnos…"
            />
          </label>

          <div className="builder-links">
            <div className="section-heading">
              <h3>Enlaces opcionales</h3>
              <button
                type="button"
                onClick={() => setLinks(old => [...old, { label: '', url: '' }])}
              >
                <Plus size={16} aria-hidden="true" /> Agregar enlace
              </button>
            </div>
            {links.map((link, idx) => (
              <div className="form-grid builder-link-row" key={idx}>
                <Field
                  label={`Texto del enlace ${idx + 1}`}
                  value={link.label}
                  onChange={e =>
                    setLinks(old => old.map((l, i) => (i === idx ? { ...l, label: e.target.value } : l)))
                  }
                  placeholder="Ej. Código de ética ACM"
                  required
                />
                <Field
                  label="URL (https://)"
                  type="url"
                  pattern="https://.*"
                  value={link.url}
                  onChange={e =>
                    setLinks(old => old.map((l, i) => (i === idx ? { ...l, url: e.target.value } : l)))
                  }
                  placeholder="https://..."
                  required
                />
                <button
                  type="button"
                  onClick={() => setLinks(old => old.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={16} aria-hidden="true" /> Quitar enlace
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <label>
            <span>Descripción o instrucciones (opcional)</span>
            <textarea
              name="description"
              rows={2}
              maxLength={4000}
              defaultValue={initial?.description ?? ''}
              placeholder="Indicaciones breves antes de responder…"
            />
          </label>

          <fieldset disabled={locked} className="builder-locked">
            <div className="form-grid">
              <Field
                label="Puntaje mínimo para acreditar"
                name="passingScore"
                type="number"
                min={0}
                max={100}
                defaultValue={initial?.passingScore ?? 70}
              />
              <Field
                label="Intentos permitidos (vacío = ilimitados)"
                name="maxAttempts"
                type="number"
                min={1}
                defaultValue={initial?.maxAttempts ?? ''}
              />
              <Field
                label="Fecha límite (opcional)"
                name="dueAt"
                type="datetime-local"
                defaultValue={
                  initial?.dueAt
                    ? new Date(new Date(initial.dueAt).getTime() - new Date(initial.dueAt).getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16)
                    : ''
                }
              />
            </div>

            <div className="builder-questions">
              <div className="section-heading">
                <h3>Preguntas ({questions.length})</h3>
                <div className="actions">
                  <button type="button" onClick={() => setQuestions(old => [...old, makeQuestion('single_choice')])}>
                    <Plus size={16} aria-hidden="true" /> Opción múltiple
                  </button>
                  <button type="button" onClick={() => setQuestions(old => [...old, makeQuestion('code_choice')])}>
                    <Code2 size={16} aria-hidden="true" /> Código + opción múltiple
                  </button>
                </div>
              </div>

              {questions.map((q, qIndex) => (
                <article className="question-card" key={q.id}>
                  <div className="question-card-head">
                    <strong>
                      Pregunta {qIndex + 1} · {q.type === 'code_choice' ? 'Código a revisar' : 'Opción múltiple'}
                    </strong>
                    <div className="actions">
                      <label className="inline-select">
                        <span>Tipo</span>
                        <select
                          value={q.type}
                          onChange={e => {
                            const nextType = e.target.value as 'single_choice' | 'code_choice';
                            if (nextType === q.type) return;
                            if (nextType === 'code_choice') {
                              updateQuestion(qIndex, {
                                ...q,
                                type: 'code_choice',
                                language: 'code',
                                snippet: ''
                              });
                            } else {
                              updateQuestion(qIndex, {
                                id: q.id,
                                type: 'single_choice',
                                prompt: q.prompt,
                                points: q.points,
                                options: q.options,
                                correctOptionId: q.correctOptionId,
                                hint: q.hint,
                                explanation: q.explanation
                              });
                            }
                          }}
                        >
                          <option value="single_choice">Opción múltiple</option>
                          <option value="code_choice">Código + Opción múltiple</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Subir pregunta ${qIndex + 1}`}
                        disabled={qIndex === 0}
                        onClick={() => moveQuestion(qIndex, -1)}
                      >
                        <ArrowUp size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Bajar pregunta ${qIndex + 1}`}
                        disabled={qIndex === questions.length - 1}
                        onClick={() => moveQuestion(qIndex, 1)}
                      >
                        <ArrowDown size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Duplicar pregunta ${qIndex + 1}`}
                        onClick={() => duplicateQuestion(qIndex)}
                      >
                        <Copy size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger"
                        aria-label={`Eliminar pregunta ${qIndex + 1}`}
                        disabled={questions.length <= 1}
                        onClick={() => setQuestions(old => old.filter((_, i) => i !== qIndex))}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {q.type === 'code_choice' && (
                    <div className="builder-code-block">
                      <label>
                        <span>Formato del fragmento</span>
                        <select
                          value={q.language}
                          onChange={e =>
                            updateQuestion(qIndex, {
                              ...q,
                              language: e.target.value as 'code' | 'pseudocode'
                            })
                          }
                        >
                          <option value="code">Código</option>
                          <option value="pseudocode">Pseudocódigo</option>
                        </select>
                      </label>
                      <label>
                        <span>Código o pseudocódigo a revisar (solo lectura para el alumno)</span>
                        <textarea
                          rows={5}
                          required
                          className="mono-textarea"
                          value={q.snippet}
                          onChange={e => updateQuestion(qIndex, { ...q, snippet: e.target.value })}
                          placeholder={'function login(user) {\n  console.log(user.password);\n}'}
                        />
                      </label>
                    </div>
                  )}

                  <Field
                    label="Pregunta"
                    required
                    value={q.prompt}
                    onChange={e => updateQuestion(qIndex, { ...q, prompt: e.target.value })}
                    placeholder="Ej. ¿Qué riesgo de privacidad presenta este fragmento?"
                  />

                  <fieldset className="builder-options">
                    <legend>Opciones de respuesta (marca la correcta)</legend>
                    {q.options.map((opt, optIndex) => (
                      <div className="builder-option-row" key={opt.id}>
                        <input
                          type="radio"
                          name={`correct-${q.id}`}
                          aria-label={`Marcar opción ${optIndex + 1} como correcta`}
                          checked={q.correctOptionId === opt.id}
                          onChange={() => updateQuestion(qIndex, { ...q, correctOptionId: opt.id })}
                        />
                        <input
                          type="text"
                          required
                          aria-label={`Texto de opción ${optIndex + 1}`}
                          value={opt.text}
                          placeholder={`Opción ${optIndex + 1}`}
                          onChange={e =>
                            updateQuestion(qIndex, {
                              ...q,
                              options: q.options.map((o, i) => (i === optIndex ? { ...o, text: e.target.value } : o))
                            })
                          }
                        />
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Eliminar opción ${optIndex + 1}`}
                          disabled={q.options.length <= 2}
                          onClick={() => {
                            const nextOpts = q.options.filter((_, i) => i !== optIndex);
                            updateQuestion(qIndex, {
                              ...q,
                              options: nextOpts,
                              correctOptionId: nextOpts.some(o => o.id === q.correctOptionId)
                                ? q.correctOptionId
                                : nextOpts[0].id
                            });
                          }}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={q.options.length >= 8}
                      onClick={() =>
                        updateQuestion(qIndex, {
                          ...q,
                          options: [...q.options, { id: crypto.randomUUID().slice(0, 6), text: '' }]
                        })
                      }
                    >
                      <Plus size={15} aria-hidden="true" /> Agregar opción
                    </button>
                  </fieldset>

                  <div className="form-grid">
                    <label>
                      <span>Pista para ETHI (cuando el alumno pida ayuda)</span>
                      <textarea
                        rows={2}
                        value={q.hint ?? ''}
                        onChange={e => updateQuestion(qIndex, { ...q, hint: e.target.value })}
                        placeholder="Ej. Fíjate qué datos sensibles se imprimen en el registro."
                      />
                    </label>
                    <label>
                      <span>Explicación al verificar o finalizar (opcional)</span>
                      <textarea
                        rows={2}
                        value={q.explanation ?? ''}
                        onChange={e => updateQuestion(qIndex, { ...q, explanation: e.target.value })}
                        placeholder="Explica por qué la opción marcada es la adecuada."
                      />
                    </label>
                  </div>
                </article>
              ))}
            </div>
          </fieldset>
        </>
      )}

      <div className="actions">
        <button type="submit" className="primary">
          {initial ? 'Guardar cambios' : 'Publicar en la clase'}
        </button>
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </SubmitForm>
  );
}
