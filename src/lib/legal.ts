import type { LegalDocument } from './types';

export const FALLBACK_PRIVACY_ID = 'ethicode-privacy-v1';
export const FALLBACK_TERMS_ID = 'ethicode-terms-v1';

export const DEFAULT_LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    id: FALLBACK_PRIVACY_ID,
    type: 'privacy',
    version: 'v1.0 · Vigente',
    title: 'Aviso de Privacidad Integral',
    isCurrent: true,
    createdAt: '2026-01-15T00:00:00.000Z',
    body: `1. Responsable del tratamiento de datos personales
ETHI-CODE, plataforma académica desarrollada para la asignatura de Ética Profesional de la Ingeniería en Desarrollo de Software de la Universidad Politécnica de Chiapas (UPChiapas), es responsable del tratamiento y resguardo de los datos personales que proporciones en este sistema.

2. Datos personales que se recaban (principio de minimización)
Únicamente solicitamos los datos mínimos indispensables para tu participación académica:
- Nombre completo.
- Correo electrónico (institucional o personal).
- Matrícula institucional (campo estrictamente opcional, habilitado solo para correos @ids.upchiapas.edu.mx).
- Contraseña cifrada para el resguardo de tu acceso.
- Registros académicos generados dentro del aula: respuestas a actividades, entregas, calificaciones, insignias y solicitudes de privacidad.

No solicitamos datos sensibles (origen étnico, estado de salud, creencias, datos biométricos ni información financiera).

3. Finalidades del tratamiento
Finalidades primarias (necesarias para el servicio):
- Crear, autenticar y administrar tu cuenta de estudiante, docente o administrador.
- Permitir tu inscripción a clases, realización de lecturas, cuestionarios y análisis de privacidad en código.
- Registrar tu avance académico, retroalimentación docente y generar reportes de progreso en PDF.
- Atender tus solicitudes de derechos ARCO y gestionar actualizaciones de documentos legales.

Finalidades secundarias (opcionales y sujetas a tu consentimiento expreso):
- Enviar notificaciones opcionales sobre actividades y recordatorios de clase.
- Generar estadísticas agregadas y anónimas para mejorar los contenidos educativos.

4. Transferencia y seguridad de la información
Tus datos personales no se venden, ceden ni transfieren a terceros con fines comerciales o publicitarios. El acceso a la información académica se restringe al personal docente y administrativo autorizado dentro de tus clases asignadas.

5. Derechos ARCO, portabilidad y revocación del consentimiento
De conformidad con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), puedes ejercer en cualquier momento tus derechos de Acceso, Rectificación, Cancelación y Oposición (ARCO), así como solicitar la portabilidad o revocación de tu consentimiento, directamente desde el panel de Perfil ("Solicitudes de privacidad") dentro de la plataforma.

6. Cambios al Aviso de Privacidad
Cualquier actualización relevante a este aviso será notificada dentro de la plataforma antes de continuar usando el aula, solicitando nuevamente tu lectura y aceptación informada.`
  },
  {
    id: FALLBACK_TERMS_ID,
    type: 'terms',
    version: 'v1.0 · Vigente',
    title: 'Términos y Condiciones de Uso',
    isCurrent: true,
    createdAt: '2026-01-15T00:00:00.000Z',
    body: `1. Propósito académico
ETHI-CODE es un entorno educativo orientado al aprendizaje de la ética profesional, la privacidad desde el diseño y la calidad del software. El contenido se ofrece con fines formativos y no sustituye asesoría jurídica profesional.

2. Uso responsable de la cuenta
Cada persona usuaria es responsable de mantener la confidencialidad de su contraseña y de realizar sus actividades académicas con honestidad. No está permitido intentar vulnerar la plataforma, suplantar identidades ni extraer datos de otros estudiantes.

3. Fuentes y propiedad intelectual
Las normativas y referencias citadas (LFPDPPP, Código de Ética de la ACM e ISO/IEC 25010) pertenecen a sus respectivos organismos emisores y se enlazan a sus fuentes oficiales para consulta directa.

4. Disponibilidad y soporte
La plataforma puede actualizar sus contenidos, clases y reglas de evaluación conforme al plan académico vigente. Puedes consultar las normativas públicas y ejercer tus derechos de privacidad en todo momento.`
  }
];
