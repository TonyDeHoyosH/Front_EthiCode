'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Lightbulb, RotateCcw, X } from 'lucide-react';
import type { Role } from '../lib/types';

const tutorial: Record<Role, [string, string][]> = {
  student: [
    [
      'Tu aula de ética',
      'Soy ETHI. Te acompaño a analizar decisiones sobre privacidad y software dentro de tus clases.'
    ],
    [
      'Encuentra tus tareas',
      'En Mis clases verás los cuestionarios y anuncios publicados por tus maestros.'
    ],
    [
      'Pide ayuda cuando lo necesites',
      'En cada pregunta de un cuestionario puedes usar Pedir ayuda para recibir la pista preparada por tu maestro sin revelar la respuesta.'
    ],
    [
      'Las fuentes están a tu alcance',
      'Normativas se puede consultar en cualquier momento. Puedes volver a ver este recorrido desde mi botón de ayuda.'
    ]
  ],
  teacher: [
    [
      'Tu espacio docente',
      'Soy ETHI. Te ayudo a ubicar las herramientas para crear tus clases y actividades.'
    ],
    [
      'Crea tu clase y comparte el código',
      'En Mis clases crea tu grupo, genera el código de invitación y compártelo con tus alumnos.'
    ],
    [
      'Diseña cuestionarios y anuncios',
      'Dentro de cada clase usa + Nueva actividad para crear cuestionarios de opción múltiple, código a revisar o anuncios con enlaces. Cada pregunta puede incluir una pista para mí.'
    ]
  ],
  admin: [
    [
      'Administración del aula',
      'Soy ETHI. Desde aquí gestionas cuentas y normativas.'
    ]
  ]
};

export type EthiHintPayload = {
  questionId: string;
  text: string;
  trigger: number;
};

export default function EthiGuide({
  role,
  userId,
  customHint,
  enabled
}: {
  role: Role;
  userId: string;
  customHint?: EthiHintPayload | null;
  enabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<'tour' | 'help'>('tour');
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!enabled) return;
    try {
      if (!localStorage.getItem(`ethicode-tour-${userId}-${role}`)) {
        setStep(0);
        setMode('tour');
        setOpen(true);
      }
    } catch {
      /* The tour remains available manually. */
    }
  }, [role, userId, enabled]);

  useEffect(() => {
    if (customHint && customHint.trigger > 0 && enabled) {
      setMode('help');
      setOpen(true);
    }
  }, [customHint, enabled]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  function close() {
    if (mode === 'tour') {
      try {
        localStorage.setItem(`ethicode-tour-${userId}-${role}`, 'seen');
      } catch {}
    }
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const listener = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  });

  if (!enabled) return null;
  const steps = tutorial[role] ?? tutorial.student;

  return (
    <div className="ethi-guide">
      <button
        type="button"
        ref={triggerRef}
        className="ethi-trigger"
        onClick={() => {
          setMode('help');
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-controls="ethi-help"
      >
        <img src="/brand/ethi.png" alt="" />
        <span>{customHint ? 'Pista de ETHI' : 'Ayuda de ETHI'}</span>
      </button>

      {open && (
        <section
          id="ethi-help"
          className="ethi-popover"
          aria-label={mode === 'tour' ? 'Recorrido de bienvenida' : 'Ayuda de ETHI'}
          onKeyDown={e => {
            if (e.key === 'Tab') {
              const nodes = e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
              const first = nodes[0];
              const last = nodes[nodes.length - 1];
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
              } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
              }
            }
          }}
        >
          <button
            type="button"
            ref={closeRef}
            className="icon-button ethi-close"
            aria-label="Cerrar ayuda de ETHI"
            onClick={close}
          >
            <X size={19} aria-hidden="true" />
          </button>
          <div className="ethi-intro">
            <img src="/brand/ethi.png" alt="ETHI, acompañante de aprendizaje" />
            <strong>{mode === 'tour' ? 'Conoce tu aula' : 'Vamos paso a paso'}</strong>
          </div>

          {mode === 'tour' ? (
            <>
              <span className="meta">
                Paso {step + 1} de {steps.length}
              </span>
              <div aria-live="polite">
                <h2>{steps[step][0]}</h2>
                <p>{steps[step][1]}</p>
              </div>
              <div className="actions">
                <button type="button" className="text-button" onClick={close}>
                  Omitir recorrido
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => (step === steps.length - 1 ? close() : setStep(step + 1))}
                >
                  {step === steps.length - 1 ? 'Comenzar' : 'Siguiente'}
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <>
              {customHint ? (
                <div aria-live="polite">
                  <h2>
                    <Lightbulb size={18} aria-hidden="true" /> Pista para esta pregunta
                  </h2>
                  <p>
                    {customHint.text.trim()
                      ? customHint.text
                      : 'Analiza qué datos personales intervienen en la situación y quién tiene acceso a ellos antes de elegir tu respuesta.'}
                  </p>
                  <p className="meta">Esta pista orienta tu reflexión; no modifica tu calificación.</p>
                </div>
              ) : (
                <>
                  <h2>¿Dónde quieres continuar?</h2>
                  <p>
                    Entra a Mis clases para revisar tus cuestionarios y anuncios. En cualquier pregunta del
                    cuestionario puedes usar Pedir ayuda para ver la pista de tu maestro.
                  </p>
                </>
              )}
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setMode('tour');
                  setStep(0);
                }}
              >
                <RotateCcw size={16} aria-hidden="true" /> Volver a ver el recorrido
              </button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
