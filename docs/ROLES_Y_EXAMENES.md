# ETHI-CODE · Roles y exámenes en el backend

Este documento explica cómo funciona la lógica de roles en el backend de ETHI-CODE, por qué no se puede elegir el rol al crear una cuenta y quién genera los exámenes.

---

## 1. Cómo funcionan los roles

### 1.1 Cada cuenta tiene exactamente un rol

En la base de datos, la tabla `app_user` tiene la columna `role`. Solo admite tres valores, y `student` es el valor por defecto (`db/migrations/001_schema.sql`):

```sql
role text NOT NULL DEFAULT 'student' CHECK (role IN ('student','teacher','admin'))
```

Los roles son **exclusivos**: una persona no puede ser estudiante y profesor a la vez. Así lo define el contrato de la API: *"Roles exclusivos student, teacher y admin"*.

| Rol | Qué puede hacer |
|---|---|
| `student` | Unirse a clases con código, leer lecciones, responder cuestionarios y ejercicios, ver su progreso, descargar su reporte de avance, ver sus insignias, gestionar su perfil y su privacidad. |
| `teacher` | Todo lo relacionado con **sus** clases: crear clases y módulos, crear contenido versionado, asignar actividades con su política, calificar, ver el progreso del grupo, otorgar insignias. |
| `admin` | Supervisar todo: gestionar cuentas y roles, normativas, documentos legales y solicitudes de privacidad (ARCO). También puede hacer lo que hace un profesor. |

### 1.2 Cómo se obtiene cada rol

| Rol | Cómo se obtiene |
|---|---|
| `student` | Registro público (`POST /api/v1/auth/register`). Es el **único** rol que una persona puede obtener por sí misma. |
| `teacher` | Un admin cambia el rol de una cuenta existente (`PATCH /api/v1/admin/users/{id}`, en la pantalla Administración). |
| `admin` | Igual que `teacher`, o con el script `create-admin`, que solo se puede ejecutar dentro del servidor. Sirve para crear el primer admin. |

En el código del registro (`src/modules/auth.ts`), el rol está **escrito fijo** en la consulta SQL. No viene de lo que mande el usuario:

```sql
INSERT INTO app_user (name, email, ..., role, password_hash, ...)
VALUES ($1, $2, ..., 'student', $5, ...)
```

### 1.3 El registro rechaza que le envíes un rol

El esquema de validación del registro es estricto (`z.strictObject`). Solo acepta estos campos:

- `name`, `email`, `password`
- `studentNumber` (opcional)
- `acceptedDocumentIds`, `ageDeclaration`
- `preferences` (opcional)

Si alguien manipula la petición y añade `"role": "admin"`, el backend **no la ignora: la rechaza**:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Campos no permitidos: role",
  "requestId": "…",
  "details": [{ "issue": "Campos no permitidos: role" }]
}
```

Tampoco cuenta el dominio del correo: tener un correo `@ids.upchiapas.edu.mx` **no** da ningún privilegio. Solo habilita guardar la matrícula.

### 1.4 Cada ruta comprueba el rol en el servidor

Cada endpoint declara qué roles pueden usarlo con `requireAuth(req, [roles])` (`src/context.ts`). Por ejemplo:

| Operación | Roles permitidos |
|---|---|
| Crear clase, contenido o insignias, y calificar | `teacher`, `admin` |
| Unirse a una clase, iniciar o enviar intentos | `student` |
| Todo lo de `/api/v1/admin/*` | `admin` |
| Ver el perfil propio o el dashboard | cualquier usuario con sesión |
| Consultar normativas | público, sin sesión |

Si el rol no coincide, el backend responde **403 Forbidden**.

El rol **se lee de la base de datos en cada petición**, a partir de la sesión. No se guarda en el navegador ni en un token que el usuario pueda modificar: la sesión es una cookie `HttpOnly` y su valor solo sirve para buscar la sesión en la base. Por eso un usuario no puede "editarse" el rol desde su computadora.

### 1.5 Además del rol, se comprueba la relación con cada recurso

Tener el rol correcto no basta:

- Un **profesor** solo puede modificar **sus** clases y **su** contenido.
- Un **estudiante** solo ve **sus** intentos, **su** progreso y **sus** insignias, y solo de clases donde tiene inscripción activa. Si lo dan de baja, pierde el acceso a esa clase.
- Si alguien pide un recurso que no le corresponde (aunque conozca su ID), la respuesta es **404 Not Found**, para no revelar siquiera que existe.
- El **admin** puede supervisar todo, y esos accesos quedan registrados en la tabla de auditoría (`audit_event`).

### 1.6 Reglas al cambiar roles

Un admin cambia roles desde la pantalla **Administración**, y el backend aplica estas reglas:

| Regla | Respuesta si se incumple |
|---|---|
| Siempre debe quedar al menos un admin activo. | `409 LAST_ADMIN` |
| Un profesor con clases activas no puede dejar de ser profesor hasta archivarlas. | `409 TEACHER_HAS_ACTIVE_CLASSES` |
| Un estudiante inscrito en clases no puede cambiar de rol hasta que lo den de baja. | `409 STUDENT_HAS_ACTIVE_ENROLLMENTS` |

Además:

- El cambio **cierra todas las sesiones** de esa persona, que entra de nuevo ya con el rol nuevo.
- Queda registrado en la auditoría: quién lo hizo y cuándo.
- Los cambios de rol se procesan de uno en uno (con un bloqueo en la base de datos), para que dos admins no puedan quitarse el rol mutuamente al mismo tiempo y dejar el sistema sin administradores.

---

## 2. Por qué no se puede elegir el rol al crear la cuenta

Porque sería una **escalada de privilegios**: cualquier persona en internet podría registrarse como **profesor o administrador** con un clic. En concreto, podría:

- **Como profesor:** crear clases y calificar, y ver nombres, correos, matrículas, respuestas y calificaciones de los alumnos inscritos.
- **Como admin:** ver todas las cuentas, suspender usuarios, ascender a otros a admin, cambiar normativas, publicar documentos legales y leer las solicitudes de privacidad (ARCO).

Además:

1. **Rompe el aviso de privacidad del proyecto.** El aviso promete que *"otros usuarios no pueden ver tus respuestas, calificaciones ni datos personales"*. Si cualquiera puede ser profesor, esa promesa deja de cumplirse.
2. **Es el error de seguridad número 1 de OWASP Top 10 (2021): *Broken Access Control* (A01).** El caso típico es justo este: el cliente decide sus propios permisos. También se le llama *mass assignment*.
3. **Un selector en el frontend no protege nada.** Aunque la pantalla de registro solo mostrara "Estudiante", cualquiera puede mandar la petición con Postman, `curl` o la consola del navegador. Por eso la regla vive en el backend.
4. **Principio de mínimo privilegio.** Cada cuenta empieza con los permisos mínimos, y los privilegios los concede alguien con autoridad.
5. **Es una decisión del contrato del proyecto:** *"Registro público siempre crea estudiante… Docentes y administradores se habilitan por administración."*

### Alternativas seguras (no implementadas)

Si se quiere que los profesores no dependan de que un admin les cambie el rol:

| Alternativa | Cómo funcionaría |
|---|---|
| **Código de invitación para docentes** | El admin genera un código de un solo uso; quien lo usa al registrarse queda como profesor. |
| **Solicitud con aprobación** | La persona pide "quiero ser profesor" y el admin aprueba con un clic. |

Lo que **no** es seguro es dar el rol de profesor según el dominio del correo, porque un alumno también tiene correo institucional.

---

## 3. Quién genera los exámenes

Ninguno de los dos "inventa" los exámenes: **los crea el profesor**, y cada parte tiene un papel distinto.

### 3.1 Tipos de contenido

| Tipo | Uso | Reglas del backend |
|---|---|---|
| `lesson` | Lectura breve | Sin preguntas. |
| `quiz` | Cuestionario | Entre **3 y 5** preguntas. |
| `exercise` | Ejercicio de código o pseudocódigo | Al menos **una** pregunta de análisis de privacidad. |

Todo contenido debe citar al menos **una fuente oficial** (URL HTTPS), y cada respuesta correcta incluye su explicación y su fuente.

### 3.2 Tipos de pregunta

| Tipo | Qué ve el alumno | Cómo se califica |
|---|---|---|
| `single_choice` | Opciones de radio | Automático: correcta si la opción coincide. |
| `privacy_analysis` | Fragmento de código o pseudocódigo con números de línea, postura sí/no y, si se pide, casillas para marcar las líneas vulnerables | Automático: la postura debe coincidir y, si se piden líneas, el conjunto de líneas debe ser exactamente igual. Todo o nada. |
| `short_text` | Área de texto | **Manual**: el profesor la califica. |

El código de los ejercicios **nunca se ejecuta**: solo se muestra.

### 3.3 Quién hace qué

| Paso | Quién |
|---|---|
| Escribir preguntas, opciones y respuestas correctas, con explicación y fuente | **El profesor**, desde el editor de contenido del frontend |
| Validar la estructura y guardar cada edición como **versión inmutable** | **Backend** |
| Asignar una versión a una clase con su política (calificación mínima, intentos, mejor o última nota, automática o manual, cuándo se libera la retroalimentación, fechas) | **El profesor**; el backend lo valida y lo guarda |
| Mandar al alumno **solo las preguntas**, nunca las respuestas correctas | **Backend** |
| Dibujar el examen según el tipo de pregunta | **Frontend** |
| Guardar respuestas, controlar intentos y fechas, y **calificar** | **Backend**: califica solo si es automático; si hay respuestas abiertas (`short_text`), deja el examen para que lo califique el profesor |
| Mostrar la nota y la retroalimentación cuando la política lo permite | **Backend** decide cuándo; **frontend** la muestra |

### 3.4 Por qué se califica en el backend

Calificar nunca se hace en el frontend. Si las respuestas correctas viajaran al navegador, cualquier alumno podría verlas con las herramientas de desarrollador (F12). Por eso:

- Las respuestas correctas (`answerKeys`) solo las ve el profesor dueño del contenido o un admin.
- El alumno recibe las preguntas sin las respuestas.
- La retroalimentación (qué estuvo bien o mal, con la explicación y la fuente) solo se entrega cuando la política de la actividad lo libera: al calificar, o al cierre de la actividad.

### 3.5 Por qué las versiones son inmutables

Si el profesor edita un examen después de asignarlo, el backend crea una **versión nueva** y la actividad ya asignada **sigue usando la versión original**. Así:

- Un alumno que ya respondió no ve cambiar las preguntas.
- Las calificaciones siempre corresponden a las preguntas que el alumno vio.
- Para usar la versión nueva, el profesor crea otra actividad.

Por la misma razón, en cuanto un alumno inicia el primer intento, la política de la actividad (intentos, fechas, calificación mínima) queda **congelada**: cambiarla daría a unos alumnos reglas distintas que a otros.

---

## 4. Referencias en el código

| Tema | Archivo |
|---|---|
| Definición de roles en la base | `db/migrations/001_schema.sql` (tabla `app_user`) |
| Registro siempre como estudiante | `src/modules/auth.ts` (`POST /auth/register`) |
| Comprobación de rol por ruta | `src/context.ts` (`requireAuth`) |
| Comprobación de relación con la clase | `src/lib/access.ts` (`classAccess`, `assignmentAccess`) |
| Cambio de roles y reglas | `src/modules/admin.ts` (`PATCH /admin/users/{id}`) |
| Validación de contenido y preguntas | `src/lib/contentSchema.ts` |
| Calificación automática | `src/lib/grading.ts` |
| Intentos, envío y calificación manual | `src/modules/attempts.ts` |
