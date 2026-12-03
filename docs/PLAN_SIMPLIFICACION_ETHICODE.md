# Plan de arquitectura y flujos: ETHI-CODE simplificado (Maestro / Alumno)

Este documento define el plan completo para eliminar el rol `admin`, permitir que cualquier usuario elija **Maestro** o **Alumno** al crear su cuenta, y simplificar la gestión de clases y actividades al estilo **Google Forms** (cuestionarios de opción múltiple / código a revisar + anuncios con enlaces).

---

## 1. Decisiones clave del nuevo modelo

| Aspecto | Modelo anterior | Nuevo modelo propuesto |
|---|---|---|
| **Roles** | `student`, `teacher`, `admin` | Exclusivamente **`student` (Alumno)** y **`teacher` (Maestro)** |
| **Registro público** | Siempre `student`; un admin promovía a `teacher` | El usuario elige **Alumno** o **Maestro** al crear su cuenta |
| **Creación de actividades** | Biblioteca global (*Mi contenido*) → versiones → módulos → asignar → publicar | Directo **dentro de cada clase** en un solo paso (`+ Nueva actividad`) |
| **Tipos de actividad** | `lesson`, `quiz` (3–5 preguntas), `exercise` | **`quiz` (Cuestionario)** desde 1 pregunta y **`announcement` (Anuncio con links)** |
| **Tipos de pregunta** | `single_choice`, `privacy_analysis`, `short_text` | **`single_choice`** (opción múltiple) y **`code_choice`** (bloque de código + pregunta + opción múltiple) |

---

## 2. Flujos definidos de punta a punta

### Flujo A: Landing, Creación de cuenta e Inicio de sesión
1. **Landing pública (`/`)** — sin menú lateral:
   - Muestra qué es ETHI-CODE, ejemplo visual y botones **Crear cuenta** e **Iniciar sesión**.
   - Acceso público a **Aviso de Privacidad** y **Normativas**.
2. **Crear cuenta**:
   - Selector de tipo de cuenta: **Soy Alumno** (`student`) o **Soy Maestro** (`teacher`).
   - Campos: Nombre completo, Correo electrónico, Contraseña (12–128 caracteres), Matrícula opcional (solo si es Alumno con correo `@ids.upchiapas.edu.mx`).
   - Lectura del **Aviso de Privacidad Integral** y casillas obligatorias (aviso/términos + mayoría de edad/autorización) desmarcadas por defecto.
   - Al enviar `POST /auth/register`:
     - Si verificación de correo está desactivada (`202` con `"Ya puede iniciar sesión"`): lleva a **Iniciar sesión** con el correo prellenado.
     - Si verificación de correo está activada: muestra pantalla *"Revisa tu correo"*.
3. **Iniciar sesión**:
   - `POST /auth/login` → guarda cookie `HttpOnly` + `csrfToken` en memoria.
   - Redirige a **Mis clases** / **Inicio** según el rol (`student` o `teacher`).

---

### Flujo B: Clases (Maestro y Alumno)
1. **Maestro (`teacher`)**:
   - Entra a **Mis clases** → **"+ Crear clase"** (Nombre y Descripción).
   - Dentro de la clase obtiene un **código de invitación** (`POST /classes/{id}/invitation`) con botón **Copiar** para compartirlo con sus alumnos.
   - En la pestaña **Alumnos** puede ver inscritos, buscar o dar de baja.
2. **Alumno (`student`)**:
   - Entra a **Mis clases** → **"Unirme a una clase"** e ingresa el código compartido por su maestro (`POST /classes/join`).
   - La clase se abre automáticamente mostrando sus **Tareas (Cuestionarios y Avisos)**.

---

### Flujo C: Creación de asignaciones dentro de la clase (Maestro · estilo Google Forms)
Dentro de una clase, en la pestaña **Actividades**, el maestro hace clic en **"+ Nueva actividad"** y elige entre:

#### 1. Cuestionario (`quiz`)
- **Datos generales:** Título, instrucciones opcionales, fecha de cierre opcional, publicar inmediatamente (activo por defecto).
- **Constructor dinámico de preguntas (estilo Google Forms):**
  - Botón **"+ Agregar pregunta de opción múltiple"** (`single_choice`):
    - Enunciado de la pregunta.
    - Lista dinámica de opciones (mínimo 2, agregar/quitar opciones).
    - Radio button para marcar cuál es la **opción correcta**.
    - **Pista para ETHI (`hint`)**: orientación breve que ETHI mostrará si el alumno pide ayuda en esta pregunta (sin revelar la respuesta).
    - Explicación opcional (retroalimentación al verificar o finalizar).
  - Botón **"+ Agregar pregunta con código"** (`code_choice`):
    - Lenguaje (`code` o `pseudocode`) y bloque de **código a revisar** (solo lectura, numerado desde línea 1).
    - Enunciado de la pregunta sobre ese código.
    - Opciones de respuesta múltiple (mínimo 2) + selección de la **opción correcta**.
    - **Pista para ETHI (`hint`)** + explicación opcional.
  - Acciones por pregunta: reordenar (subir/bajar), duplicar o eliminar.
- **Guardado:** `POST /classes/{classId}/activities` crea y publica el cuestionario en **un solo paso**.

#### 2. Anuncio / Aviso (`announcement`)
- **Campos:** Título, mensaje/cuerpo de texto y sección opcional de **Enlaces** (`label` + `url` HTTPS) con botón **"+ Agregar enlace"**.
- **Sin calificación:** no tiene puntaje, intentos ni fecha límite obligatoria.
- **Guardado:** `POST /classes/{classId}/activities` crea y publica el aviso inmediatamente.

---

### Flujo D: Resolución y lectura (Alumno)
Dentro de una clase, el alumno ve una lista clara de actividades con su tipo (**Cuestionario** o **Anuncio**) y estado (**Pendiente**, **Completado**, **Calificado**):

1. **Si es Anuncio (`announcement`):**
   - Lee el título, el texto y puede abrir los enlaces en pestaña nueva (`rel="noopener noreferrer"`).
   - Botón **"Marcar como leído"** (`POST /activities/{id}/read`, idempotente).
2. **Si es Cuestionario (`quiz`):**
   - El cuestionario se resuelve **pregunta por pregunta**, con indicador de avance (`Pregunta X de N`).
   - Para `single_choice` muestra enunciado y opciones; para `code_choice` muestra el bloque de código con líneas numeradas (no ejecutable) + enunciado + opciones.
   - **Las únicas 5 acciones del alumno en el cuestionario son:**
     1. **Pedir ayuda:** ETHI muestra la **pista (`hint`)** configurada por el profesor para esa pregunta (o un mensaje guía genérico si no se capturó pista), sin revelar la respuesta correcta.
     2. **Escoger respuesta:** seleccionar una de las opciones de respuesta múltiple.
     3. **Verificar:** valida la respuesta elegida contra el servidor (`POST /activities/{id}/check-answer`), indica si es correcta o por mejorar y muestra la explicación (`explanation`) del profesor.
     4. **Seguir:** avanza a la siguiente pregunta (y en la última pregunta, envía/finaliza el cuestionario para registrar la calificación en `POST /activities/{id}/submit`).
     5. **Atrás:** regresa a la pregunta anterior manteniendo las respuestas ya seleccionadas.
   - **Resultado final:** muestra la calificación obtenida (`100 × correctas / total`) y el resumen de retroalimentación.

---

## 3. Parte Backend: Arquitectura y Contrato de API (`/api/v1`)

### 3.1 Cambios necesarios en el Backend
1. **Eliminar restricciones de `admin` en registro y rutas:**
   - Permitir `role: 'student' | 'teacher'` en `POST /auth/register` (rechazar `'admin'` con `422`).
   - Deprecar/eliminar endpoints `/admin/*`.
2. **Simplificar modelo de actividades en clase:**
   - Unificar `content` + `module` + `assignment` detrás de un recurso directo **`Activity`** ligado a `classId` (internamente puede seguir usando las tablas existentes con un módulo por defecto por clase para no perder compatibilidad de migración).
   - Permitir `quiz` desde **1 pregunta** en adelante (eliminar límite mínimo de 3 y máximo de 5).
   - Permitir `sources: []` opcionales en cuestionarios y anuncios.
   - Nuevo tipo de pregunta `code_choice` (código + pregunta + opciones + `correctOptionId`).
   - Nuevo tipo `announcement` con `links: { label: string; url: string }[]`.

### 3.2 Contrato de API REST (Base `/api/v1`)

> **Convenciones:** Todo JSON en `camelCase`. Sesión por cookie `HttpOnly` `__Host-ethicode_session`. Mutaciones (`POST`, `PUT`, `PATCH`, `DELETE`) requieren `X-CSRF-Token` obtenido en login/session. Fechas en ISO 8601 UTC.

#### A. Autenticación y Cuenta
| Método | Ruta | Acceso | Request Body | Response (`2xx`) |
|---|---|---|---|---|
| `POST` | `/auth/register` | Público | `{ "name": string, "email": string, "password": string (12-128), "role": "student" \| "teacher", "studentNumber"?: string, "acceptedDocumentIds": string[], "ageDeclaration": true, "preferences"?: { "notifications": boolean, "anonymousStatistics": boolean } }` | `202 { "message": string }` |
| `POST` | `/auth/login` | Público | `{ "email": string, "password": string }` | `200 { "user": User, "csrfToken": string, "expiresAt": string }` |
| `GET` | `/auth/session` | Autenticado | — | `200 { "user": User, "csrfToken": string, "expiresAt": string }` |
| `POST` | `/auth/logout` | Autenticado | `{}` | `204` |
| `POST` | `/auth/forgot-password` | Público | `{ "email": string }` | `202 { "message": string }` |
| `POST` | `/auth/reset-password` | Público | `{ "token": string, "newPassword": string }` | `200 { "message": string }` |
| `GET` | `/legal-documents` | Público | — | `200 { "items": LegalDocument[] }` |
| `GET` | `/me` | Autenticado | — | `200 User` |
| `PATCH` | `/me` | Autenticado | `{ "name"?: string, "studentNumber"?: string \| null }` | `200 User` |

```ts
type User = {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'teacher';
  status: 'active' | 'suspended' | 'closed';
  studentNumber: string | null;
  createdAt: string;
};
```

#### B. Clases e Inscripciones
| Método | Ruta | Acceso | Request Body | Response (`2xx`) |
|---|---|---|---|---|
| `GET` | `/classes?status=active\|archived&page=1&pageSize=20` | Autenticado | — | `200 Page<Class>` |
| `POST` | `/classes` | `teacher` | `{ "name": string, "description"?: string }` | `201 Class` |
| `GET` | `/classes/{classId}` | Miembro o dueño | — | `200 Class` |
| `PATCH` | `/classes/{classId}` | `teacher` dueño | `{ "name"?: string, "description"?: string, "status"?: "active" \| "archived" }` | `200 Class` |
| `POST` | `/classes/{classId}/invitation` | `teacher` dueño | `{}` | `201 { "code": string, "expiresAt": string }` |
| `POST` | `/classes/join` | `student` | `{ "code": string }` | `201` o `200 { "classId": string, "status": "active", "joinedAt": string }` |
| `GET` | `/classes/{classId}/members?q=&page=1` | `teacher` dueño | — | `200 Page<Member>` |
| `DELETE` | `/classes/{classId}/members/{studentId}` | `teacher` dueño | — | `204` |

#### C. Actividades (Cuestionarios y Anuncios)
| Método | Ruta | Acceso | Request Body | Response (`2xx`) |
|---|---|---|---|---|
| `GET` | `/classes/{classId}/activities?page=1&pageSize=20` | Miembro o dueño | — | `200 Page<ActivitySummary>` |
| `POST` | `/classes/{classId}/activities` | `teacher` dueño | `ActivityInput` (ver abajo) | `201 ActivityDetail` |
| `GET` | `/activities/{activityId}` | Miembro o dueño | — | `200 ActivityDetail` *(para `student` incluye `hint` para ETHI, pero omite `correctOptionId` y `explanation` hasta verificar o enviar)* |
| `PATCH` | `/activities/{activityId}` | `teacher` dueño | `Partial<ActivityInput>` + `"status"?: "published" \| "archived"` | `200 ActivityDetail` |
| `DELETE` | `/activities/{activityId}` | `teacher` dueño | — | `204` |
| `POST` | `/activities/{activityId}/read` | `student` | `{}` | `200 { "activityId": string, "readAt": string }` |

```ts
// Request Body de POST /classes/{classId}/activities
type ActivityInput =
  | {
      type: 'announcement';
      title: string;                // 1..200
      body: string;                 // 1..20000
      links?: { label: string; url: string }[]; // URLs https://
      status?: 'published' | 'draft'; // default: 'published'
    }
  | {
      type: 'quiz';
      title: string;                // 1..200
      description?: string;         // 0..4000
      dueAt?: string | null;        // ISO UTC o null
      maxAttempts?: number | null;  // null = ilimitados
      passingScore?: number;        // 0..100 (default 70)
      status?: 'published' | 'draft'; // default: 'published'
      questions: QuizQuestionInput[]; // mínimo 1
    };

type QuizQuestionInput =
  | {
      id?: string;
      type: 'single_choice';
      prompt: string;
      points?: number;              // default 1
      options: { id: string; text: string }[]; // mínimo 2
      correctOptionId: string;
      hint?: string;                // pista para ETHI cuando el alumno pide ayuda
      explanation?: string;
    }
  | {
      id?: string;
      type: 'code_choice';
      language: 'code' | 'pseudocode';
      snippet: string;              // código a revisar (no ejecutable)
      prompt: string;
      points?: number;              // default 1
      options: { id: string; text: string }[]; // mínimo 2
      correctOptionId: string;
      hint?: string;                // pista para ETHI cuando el alumno pide ayuda
      explanation?: string;
    };
```

#### D. Respuestas del Alumno, Verificación y Resultados
| Método | Ruta | Acceso | Request Body | Response (`2xx`) |
|---|---|---|---|---|
| `POST` | `/activities/{activityId}/check-answer` | `student` | `{ "questionId": string, "optionId": string }` | `200 { "questionId": string, "correct": boolean, "correctOptionId": string, "explanation"?: string }` |
| `POST` | `/activities/{activityId}/submit` | `student` | `{ "answers": { "questionId": string, "optionId": string }[] }` *(+ `Idempotency-Key` opcional)* | `201 AttemptResult` |
| `GET` | `/activities/{activityId}/results` | `teacher` dueño | — | `200 Page<StudentResultSummary>` |
| `GET` | `/activities/{activityId}/my-result` | `student` | — | `200 AttemptResult \| null` |

```ts
type AttemptResult = {
  id: string;
  activityId: string;
  student: { id: string; name: string };
  score: number;       // 0..100
  passed: boolean;
  submittedAt: string;
  feedback: {
    questionId: string;
    selectedOptionId: string;
    correctOptionId: string;
    correct: boolean;
    pointsEarned: number;
    pointsPossible: number;
    explanation?: string;
  }[];
};
```

#### E. Códigos de error estándar
Todos los errores responden `{ code, message, requestId, details }`:
- `401 UNAUTHENTICATED`: sin sesión o credenciales inválidas.
- `403 FORBIDDEN`: rol sin permiso (ej. alumno intentando crear clase o actividad).
- `404 NOT_FOUND`: recurso inexistente o ajeno.
- `409 CLASS_ARCHIVED` / `ATTEMPTS_EXHAUSTED` / `WINDOW_CLOSED`.
- `422 VALIDATION_ERROR` / `INVITE_INVALID` / `ANSWERS_INCOMPLETE`.
- `429 RATE_LIMITED` (con `Retry-After`).

---

## 4. Parte Frontend: Vistas, Componentes y UX/UI

### 4.1 Estructura de navegación
- **Visitante (sin sesión):**
  - Landing sin menú lateral (`public-topbar` + contenido informativo + **Crear cuenta** / **Iniciar sesión** + **Aviso de Privacidad** + **Normativas**).
- **Maestro (`teacher`):**
  - Menú lateral simple: **Inicio**, **Mis clases**, **Normativas** y **Perfil**. *(Se eliminan "Mi contenido" y "Administración").*
- **Alumno (`student`):**
  - Menú lateral simple: **Inicio**, **Mis clases**, **Normativas** y **Perfil**.

### 4.2 Pantallas y componentes clave a construir / refactorizar
1. **`src/components/auth.tsx`**:
   - Añadir selector accesible (`role="radiogroup"`) para elegir **Alumno** (`student`) o **Maestro** (`teacher`) al registrarse.
   - Mostrar campo **Matrícula institucional (opcional)** solo cuando `role === 'student'` y el correo termine en `@ids.upchiapas.edu.mx`.
   - Mantener lectura visible del **Aviso de Privacidad Integral** y casillas desmarcadas por defecto.
2. **`src/components/activity-builder.tsx`** *(nuevo, dentro de la clase del Maestro)*:
   - Selector superior de tipo: **Cuestionario** | **Anuncio**.
   - Para **Cuestionario**: interfaz tipo **Google Forms** con tarjetas limpias por pregunta:
     - Selector de formato por pregunta: *Opción múltiple* vs *Código + Opción múltiple*.
     - Editor de código con fuente monoespaciada y vista previa numerada.
     - Lista de opciones con radio para marcar la respuesta correcta y botón "+ Agregar opción".
     - Campo **Pista para ETHI (`hint`)** y campo **Explicación (`explanation`)** por pregunta.
     - Botón flotante o inferior: **"+ Agregar pregunta"**.
   - Para **Anuncio**: título, área de texto y lista dinámica de enlaces (`Etiqueta` + `URL https://...`).
   - Botón único **"Publicar en la clase"**.
3. **`src/components/classroom.tsx`**:
   - Pestaña **Actividades**:
     - Maestro ve **"+ Nueva actividad"**, lista de cuestionarios/anuncios publicados con conteo de entregas, opción de editar o eliminar.
     - Alumno ve la lista directa de **Cuestionarios** (con estado *Pendiente* / *Calificación*) y **Avisos** (con estado *Nuevo* / *Leído*).
   - Pestaña **Alumnos** (solo Maestro): código de invitación con botón **Copiar** y tabla de inscritos.
   - Pestaña **Resultados** (solo Maestro): tabla simple de calificaciones por alumno en los cuestionarios de la clase.
4. **`src/components/activity-player.tsx`** *(vista del Alumno al abrir una tarea)*:
   - **Anuncio**: muestra el texto formateado, enlaces en botones/tarjetas seguras (`target="_blank" rel="noopener noreferrer"`) y botón **"Marcar como leído"**.
   - **Cuestionario**: interfaz paso a paso (una pregunta a la vez) con bloques de código de solo lectura numerados desde 1 y únicamente las 5 acciones: **Pedir ayuda** (alimenta a `EthiGuide` con la `hint` de la pregunta actual), **Escoger respuesta**, **Verificar** (`POST /activities/{id}/check-answer`), **Seguir** (avanza o envía en la última pregunta con confirmación previa `WCAG 3.3.4`) y **Atrás**. Al finalizar muestra la calificación y retroalimentación.

### 4.3 Reglas transversales de UX/UI y WCAG AA
- Contraste mínimo `4.5:1` en texto normal y `3:1` en bordes/controles.
- Navegación completa por teclado (`Tab`, `Enter`, flechas en radio groups) y foco visible (`outline: 3px solid #1854af`).
- Estados obligatorios en todas las vistas: **Cargando**, **Vacío explícito**, **Error con recuperación** y **Con datos**.
- Prevención de doble envío (deshabilitar botón mientras se procesa).

---

## 5. Orden recomendado de implementación

1. **Fase 1 · Backend:**
   - Habilitar `role: 'student' | 'teacher'` en `POST /auth/register` y remover dependencias de `admin`.
   - Implementar endpoints `/classes/{classId}/activities`, `/activities/{activityId}`, `/activities/{activityId}/read` y `/activities/{activityId}/submit`.
2. **Fase 2 · Frontend (Auth + Clases):**
   - Actualizar `auth.tsx` con selector **Alumno / Maestro** y `ethicode-app.tsx` sin vistas de `admin` ni `Mi contenido`.
3. **Fase 3 · Frontend (Constructor Google Forms + Vista Alumno):**
   - Construir `ActivityBuilder` (Cuestionario + Anuncio) y `ActivityPlayer`.
4. **Fase 4 · Pruebas end-to-end:**
   - Registrar cuenta de Maestro → crear clase → copiar código → crear Anuncio con link y Cuestionario (1 pregunta de opción múltiple + 1 pregunta con código).
   - Registrar cuenta de Alumno → unirse con código → leer anuncio → contestar cuestionario → validar calificación en ambos roles.
