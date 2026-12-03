# Lógica de roles y registro en ETHI-CODE

Este documento describe cómo funciona el modelo de roles en **ETHI-CODE** y por qué el formulario público de creación de cuenta no permite seleccionar el rol, de acuerdo con las especificaciones de [GUIA_FRONTEND.md](./GUIA_FRONTEND.md).

---

## 1. Los tres roles exclusivos del sistema

El sistema maneja exactamente tres roles (`Role = 'student' | 'teacher' | 'admin'`):

### `student` (Estudiante)
- Se une a clases mediante código de invitación (`POST /api/v1/classes/join`) o mediante inscripción directa por parte del profesor.
- Visualiza únicamente actividades en estado **`published`** cuya ventana de apertura ya esté disponible (`window !== 'not_open'`).
- Puede marcar lecturas como completadas, iniciar/guardar/enviar intentos de cuestionarios y ejercicios, solicitar revisiones de calificación, consultar su roadmap de progreso, descargar su **Reporte de avance** en PDF y ver sus propias insignias.
- No puede crear clases, crear contenidos ni listar a otros compañeros de clase (`403 FORBIDDEN`).

### `teacher` (Profesor / Asesor)
- Crea y administra **sus propias** clases (`POST /api/v1/classes`, `PATCH /api/v1/classes/{classId}`), genera/rota códigos de ingreso y da de alta o de baja a estudiantes.
- Organiza módulos dentro de sus clases, crea y versiona materiales en **Mi contenido** (`/api/v1/contents`) y asigna versiones publicadas a módulos con su política de evaluación (`/api/v1/classes/{classId}/assignments`).
- Califica y recalifica entregas (`/api/v1/attempts/{attemptId}/grade`), consulta el progreso grupal y crea/otorga/revoca insignias.
- El acceso está aislado a sus propios recursos: si intenta consultar clases o contenidos ajenos, el backend responde `404 NOT_FOUND`.

### `admin` (Administrador)
- Cuenta con acceso global de gestión y acceso exclusivo al módulo de **Administración**:
  - **Cuentas** (`GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{userId}`): cambia el rol (`student`, `teacher`, `admin`) o el estado (`active`, `suspended`, `closed`) de otras cuentas.
  - **Normativas** (`POST/PUT /api/v1/admin/norms`): crea, edita y archiva normativas públicas.
  - **Documentos legales** (`POST /api/v1/admin/legal-documents`): publica nuevas versiones de Aviso de Privacidad y Términos.
  - **Solicitudes ARCO** (`GET/PATCH /api/v1/admin/privacy-requests`): atiende, responde y cierra solicitudes de privacidad.

---

## 2. ¿Por qué no se puede seleccionar el rol al crear una cuenta?

1. **Seguridad y prevención de escalamiento de privilegios**  
   Si el registro público permitiera elegir libremente `teacher` o `admin`, cualquier usuario externo podría crearse una cuenta con permisos docentes o administrativos sin autorización (accediendo a paneles de gestión, calificaciones, administración de cuentas o solicitudes de privacidad ARCO).

2. **Restricción del endpoint `POST /api/v1/auth/register`**  
   Por diseño del backend (`GUIA_FRONTEND.md`, secciones 1 y 7.2), el registro público **siempre crea cuentas con rol `student`**. El cuerpo aceptado por este endpoint contiene únicamente:
   - `name`
   - `email`
   - `password`
   - `studentNumber` *(opcional, solo para dominio `@ids.upchiapas.edu.mx`)*
   - `acceptedDocumentIds`
   - `ageDeclaration`
   - `preferences`

3. **Validación estricta de campos (`422`)**  
   Según la sección 5.1 de la guía (*"Campos desconocidos se rechazan (422)"*), si el frontend enviara un campo `"role": "teacher"` en `POST /api/v1/auth/register`, el servidor rechazaría la petición con error `422 VALIDATION_ERROR`.

---

## 3. ¿Cómo se asigna el rol de `teacher` (profesor/asesor) o `admin`?

1. La persona crea su cuenta normalmente desde el registro público (la cuenta nace como **`student`**).
2. Un usuario con rol **`admin`** ingresa a **Administración → Cuentas**, localiza la cuenta y actualiza su rol mediante `PATCH /api/v1/admin/users/{userId}` con `{ "role": "teacher" }`.
3. Al cambiar el rol o el estado, el backend **cierra automáticamente todas las sesiones activas** de esa cuenta para que, al volver a iniciar sesión, obtenga los permisos del nuevo rol.

### Candados de integridad al cambiar de rol (`409`)
Para evitar inconsistencias en clases e inscripciones activas, el backend bloquea el cambio en los siguientes casos:
- **`LAST_ADMIN`**: no se permite quitar ni desactivar al último administrador activo del sistema.
- **`TEACHER_HAS_ACTIVE_CLASSES`**: si un profesor tiene clases activas, deben archivarse antes de cambiarle el rol.
- **`STUDENT_HAS_ACTIVE_ENROLLMENTS`**: si un estudiante tiene inscripciones activas en clases, deben darse de baja antes de cambiarle el rol.
