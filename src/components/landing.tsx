'use client';
import { ArrowRight, BookOpen, Code2, FileCheck2, Scale, ShieldCheck } from 'lucide-react';

type LandingProps = {
  onLogin: () => void;
  onRegister: () => void;
  onNorms: () => void;
  onPrivacy: () => void;
};

export function Landing({ onLogin, onRegister, onNorms, onPrivacy }: LandingProps) {
  return (
    <div className="landing">
      <section className="landing-hero" aria-labelledby="landing-hero-title">
        <div className="landing-hero-copy">
          <h1 id="landing-hero-title">Ética que llevas a tu código.</h1>
          <p className="landing-lead">
            ETHI-CODE es el aula digital de ética profesional y privacidad para estudiantes y docentes de ingeniería en
            software. Analiza código real, resuelve dilemas y construye criterio responsable antes de escribir producción.
          </p>
          <div className="landing-cta">
            <button type="button" className="primary" onClick={onRegister}>
              Crear cuenta <ArrowRight size={18} aria-hidden="true" />
            </button>
            <button type="button" onClick={onLogin}>
              Iniciar sesión
            </button>
          </div>
          <p className="landing-note">
            Solicitamos únicamente datos mínimos indispensables para tu aula. Puedes revisar nuestro{' '}
            <button type="button" className="inline-link" onClick={onPrivacy}>
              Aviso de Privacidad Integral
            </button>{' '}
            o{' '}
            <button type="button" className="inline-link" onClick={onNorms}>
              consultar las normativas públicas
            </button>{' '}
            antes de registrarte.
          </p>
        </div>

        <aside className="landing-preview" aria-label="Ejemplo de ejercicio de análisis de privacidad en código">
          <div className="preview-header">
            <span className="preview-title">
              <Code2 size={16} aria-hidden="true" /> Ejercicio · Datos personales en registros
            </span>
            <span className="preview-badge">Análisis estático</span>
          </div>
          <pre className="preview-code">
            <code>
              <span className="code-muted">1  </span>function iniciarSesion(usuario) {'{\n'}
              <span className="code-highlight">2    console.log(&quot;Acceso&quot;, usuario.email, usuario.password);</span>
              {'\n'}
              <span className="code-muted">3  </span>  return autenticar(usuario);{'\n'}
              <span className="code-muted">4  </span>{'}'}
            </code>
          </pre>
          <div className="preview-feedback">
            <img src="/brand/ethi.png" alt="ETHI, guía de aprendizaje ético" />
            <div>
              <strong>Guía ETHI · Minimización de datos</strong>
              <p>
                Registrar contraseñas en texto claro expone credenciales aunque la interfaz parezca segura. Identifica la
                línea vulnerable y justifica cómo corregirla.
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section className="landing-section" aria-labelledby="how-it-works-title">
        <div className="landing-section-head">
          <h2 id="how-it-works-title">Qué haces dentro del aula</h2>
          <p>
            Cada actividad combina lectura aplicada, análisis de fragmentos de código o pseudocódigo y retroalimentación
            formativa sin penalizaciones ocultas.
          </p>
        </div>

        <div className="landing-pillars">
          <article className="pillar-row">
            <div className="pillar-icon" aria-hidden="true">
              <BookOpen size={22} />
            </div>
            <div className="pillar-body">
              <h3>Lecturas y casos reales</h3>
              <p>
                Comprende la minimización de datos, el consentimiento informado y la responsabilidad profesional a partir
                de situaciones concretas de desarrollo de software.
              </p>
            </div>
          </article>

          <article className="pillar-row">
            <div className="pillar-icon pillar-icon-warm" aria-hidden="true">
              <ShieldCheck size={22} />
            </div>
            <div className="pillar-body">
              <h3>Análisis de privacidad sin ejecutar código</h3>
              <p>
                Inspecciona código y pseudocódigo línea por línea para detectar exposiciones de datos, registros inseguros
                y decisiones de diseño que comprometen a las personas usuarias.
              </p>
            </div>
          </article>

          <article className="pillar-row">
            <div className="pillar-icon" aria-hidden="true">
              <FileCheck2 size={22} />
            </div>
            <div className="pillar-body">
              <h3>Seguimiento transparente y reporte PDF</h3>
              <p>
                Visualiza tu mapa de avance por módulo, recibe retroalimentación clara de tu docente, obtén insignias de
                reconocimiento y descarga tu constancia de progreso.
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="landing-norms-band" aria-labelledby="norms-band-title">
        <div className="landing-norms-copy">
          <h2 id="norms-band-title">Respaldado por marcos éticos y legales vigentes</h2>
          <p>
            Consulta en abierto las referencias oficiales que fundamentan las actividades del curso, incluyendo la
            protección de datos personales en México y estándares internacionales de ingeniería.
          </p>
          <button type="button" onClick={onNorms}>
            <Scale size={17} aria-hidden="true" /> Explorar normativas públicas
          </button>
        </div>
        <ul className="landing-norms-list">
          <li>
            <strong>LFPDPPP</strong>
            <span>Ley Federal de Protección de Datos Personales en Posesión de los Particulares y derechos ARCO.</span>
          </li>
          <li>
            <strong>Código de Ética ACM</strong>
            <span>Principios de responsabilidad profesional, integridad técnica y bienestar público en computación.</span>
          </li>
          <li>
            <strong>ISO/IEC 25010</strong>
            <span>Características de calidad, seguridad, fiabilidad y usabilidad en productos de software.</span>
          </li>
        </ul>
      </section>

      <section className="landing-closing" aria-labelledby="closing-title">
        <div className="landing-closing-content">
          <img src="/brand/ethi.png" alt="ETHI acompañando tu ingreso al aula" className="landing-closing-ethi" />
          <div>
            <h2 id="closing-title">Comienza tu recorrido en ETHI-CODE</h2>
            <p>
              Si ya tienes cuenta institucional o personal, inicia sesión para continuar tus clases. Si es tu primera
              vez, crea una cuenta en menos de un minuto.
            </p>
            <div className="landing-cta">
              <button type="button" className="yellow" onClick={onRegister}>
                Crear cuenta
              </button>
              <button type="button" className="landing-outline-light" onClick={onLogin}>
                Iniciar sesión
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
