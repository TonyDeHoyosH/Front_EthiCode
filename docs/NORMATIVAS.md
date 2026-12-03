# ETHI-CODE · Sección de Normativas

Este documento explica la lógica de la sección de Normativas en el backend: de dónde sale la información, cómo funciona, qué objetivos cumple, cómo los logra, quién accede y cuándo.

---

## 1. Qué es

La sección de Normativas es una **matriz pública** de leyes, normas y estándares aplicables al desarrollo de software (por ejemplo, la Ley Federal de Protección de Datos Personales en Posesión de los Particulares). Cada ficha dice **a qué perfil técnico y a qué tipo de proyecto aplica**, con un resumen y el **enlace a la fuente oficial**.

Responde a la pregunta: *"Si soy desarrollador backend en un proyecto de microservicios en la nube, ¿qué normas debo considerar?"*

---

## 2. Objetivos

Vienen de los requerimientos del proyecto (Requerimientos de software EthiCode MX, U2):

| Requisito | Objetivo |
|---|---|
| **RF-04** | Filtrar normativas por **rol técnico** y **tipo de proyecto**. |
| **RF-05** | Mostrar la **ficha** de cada normativa con su resumen y su **fuente oficial**. |
| **RF-06** | Si no hay normativas para una combinación de filtros, decirlo explícitamente: *"No se encontraron normativas específicas para esta combinación."* |
| **RN-02** | Toda normativa debe citar una **fuente oficial**. |
| **RN-03** | La consulta es **pública y sin prerrequisitos**: no hace falta cuenta ni completar lecciones. |

Además, el contrato de la API fija una decisión de alcance: **sin radar ni comparación de normas**. La sección consulta y filtra; no compara una norma contra otra ni puntúa el cumplimiento de un proyecto.

---

## 3. De dónde sale la información

### 3.1 La carga un administrador, a mano

El backend **no descarga ni consulta normativas de internet** y no está conectado a ninguna API externa (ni al Diario Oficial de la Federación ni a ningún otro servicio). Toda la información vive en la **base de datos PostgreSQL del proyecto** y la carga un **administrador** desde la pantalla **Administración → Normativas** del frontend, que llama a:

| Operación | Endpoint | Quién |
|---|---|---|
| Crear una ficha | `POST /api/v1/admin/norms` | Solo `admin` |
| Editar o archivar una ficha | `PUT /api/v1/admin/norms/{normId}` | Solo `admin` |

Es una decisión deliberada: las normas cambian (la LFPDPPP vigente es la publicada en el DOF el 20 de marzo de 2025), y un resumen equivocado enseñaría algo falso a los alumnos. Por eso una persona **revisa** cada ficha contra la fuente oficial y registra **la fecha de esa revisión** (`reviewedAt`).

### 3.2 Estado actual

En producción **todavía no hay normativas cargadas**: la consulta devuelve `total: 0` y la interfaz muestra el mensaje de RF-06. El admin tiene que dar de alta las fichas con sus textos y enlaces oficiales verificados.

### 3.3 Qué datos se guardan

Se usan dos tablas (`db/migrations/001_schema.sql`):

**`norm`: la ficha**

| Campo | Contenido | Regla |
|---|---|---|
| `id` | Identificador (UUID) | Generado por la base |
| `title` | Nombre de la normativa | Hasta 200 caracteres |
| `summary` | Resumen redactado por el equipo | Obligatorio |
| `official_url` | Enlace a la fuente oficial | **Debe empezar con `https://`** (lo verifica la propia base de datos) |
| `reviewed_at` | Fecha en que alguien revisó la ficha contra la fuente | Obligatoria |
| `status` | `active` (visible) o `archived` (oculta) | Por defecto `active` |
| `created_at` | Fecha de alta | Automática |

**`norm_scope`: a quién aplica**

| Campo | Valores posibles |
|---|---|
| `technical_role` | `backend` · `data_ai` (Datos e IA) · `architecture` (Arquitectura) |
| `project_type` | `cloud_microservices` (Nube y microservicios) · `monolith` (Monolito) |

Cada fila de `norm_scope` es **una combinación** (rol, proyecto) a la que aplica la norma. Una norma puede tener varias filas.

---

## 4. Cómo funciona

### 4.1 Alta de una ficha (admin): el producto cartesiano

En el formulario, el admin marca **varios roles** y **varios tipos de proyecto**. El backend guarda **todas las combinaciones posibles** (el producto cartesiano) en `norm_scope`.

Ejemplo: el admin marca los roles `backend` y `data_ai` y el proyecto `monolith`. Se guardan **2 combinaciones**:

| technical_role | project_type |
|---|---|
| backend | monolith |
| data_ai | monolith |

Al editar una ficha (`PUT`), el backend **borra sus combinaciones anteriores y escribe las nuevas** en la misma transacción. Si algo falla a mitad, no queda una ficha a medias.

Validaciones del alta y la edición:
- Título, resumen, URL oficial **HTTPS** y fecha de revisión son obligatorios.
- Al menos **un** rol técnico y **un** tipo de proyecto.
- Solo se aceptan los valores del catálogo. Cualquier otro valor, o un campo de más, responde **422**.
- Cada alta y cada edición quedan registradas en la **auditoría** (`audit_event`): quién lo hizo y cuándo.

### 4.2 Consulta pública: los filtros

`GET /api/v1/norms` acepta estos parámetros, todos opcionales:

| Parámetro | Ejemplo | Efecto |
|---|---|---|
| `technicalRole` | `backend` | Solo normas que aplican a ese rol. |
| `projectType` | `monolith` | Solo normas que aplican a ese tipo de proyecto. |
| `q` | `datos personales` | Busca el texto en el **título o el resumen**, sin distinguir mayúsculas. |
| `page`, `pageSize` | `1`, `20` | Paginación (máximo 100 por página). |

Reglas:

1. **Solo se muestran normas activas.** Las archivadas desaparecen de la consulta pública, pero no se borran de la base.
2. **Los filtros se combinan con Y (intersección).** Con `technicalRole=backend` y `projectType=monolith`, solo aparecen normas que tengan **la combinación exacta** `(backend, monolith)` en `norm_scope`. Una norma que aplica a `backend` solo en la nube y a `monolith` solo para datos **no** aparece, porque no aplica a esa pareja concreta.
3. **Sin filtros**, se listan todas las normas activas.
4. **Sin resultados**, la respuesta es `200` con `items: []` y `total: 0`, no un error. La interfaz muestra entonces el mensaje literal de RF-06.
5. **Orden:** las más recientes primero.
6. Un valor fuera del catálogo (por ejemplo `technicalRole=frontend`) o un parámetro desconocido responde **422**.

Ejemplo de respuesta:

```json
{
  "items": [
    {
      "id": "b3c1…",
      "title": "LFPDPPP",
      "summary": "Ley Federal de Protección de Datos Personales en Posesión de los Particulares…",
      "officialUrl": "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf",
      "reviewedAt": "2026-11-01T00:00:00.000Z",
      "status": "active",
      "scopes": [
        { "technicalRole": "backend", "projectType": "monolith" },
        { "technicalRole": "data_ai", "projectType": "monolith" }
      ]
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### 4.3 Ficha individual

`GET /api/v1/norms/{normId}` devuelve una sola ficha con sus combinaciones. Si la norma no existe o está archivada, responde **404**.

### 4.4 Cómo se cumple cada objetivo

| Objetivo | Cómo lo logra el backend |
|---|---|
| RF-04, filtrar por rol y proyecto | Tabla `norm_scope` con una fila por combinación, y una consulta que exige que exista una fila con **ambos** valores. Un índice sobre `(technical_role, project_type)` mantiene la búsqueda rápida. |
| RF-05, ficha con fuente | Endpoint `GET /norms/{id}` y campo `officialUrl` en cada respuesta. |
| RF-06, resultado vacío explícito | La lista vacía es una respuesta válida (`200`, `total: 0`), así que el frontend sabe cuándo mostrar el mensaje sin confundirlo con un error. |
| RN-02, fuente oficial obligatoria | La validación exige una URL `https://`, y además la base de datos lo verifica con una restricción `CHECK (official_url ~ '^https://')`: aunque alguien se saltara la API, no se podría guardar una ficha sin fuente segura. |
| RN-03, consulta pública | Los dos `GET` no piden sesión ni comprueban rol, inscripción ni progreso. |
| Información confiable | Solo el admin puede escribir, cada ficha lleva su fecha de revisión y cada cambio queda auditado. |

---

## 5. Quién accede y cuándo

| Quién | Qué puede hacer | Cuándo |
|---|---|---|
| **Cualquier persona**, con o sin cuenta | Consultar la lista, filtrarla, buscar y abrir fichas. | En cualquier momento. No necesita iniciar sesión, inscribirse en una clase ni terminar lecciones. En el frontend está en la barra superior de la página pública ("Normativas") y dentro del aula. |
| **Estudiante** y **profesor** con sesión | Lo mismo que cualquier persona: solo lectura. | En cualquier momento. |
| **Administrador** | Crear, editar y archivar fichas. | Cuando hay que dar de alta una norma, corregir un resumen, actualizar la fecha de revisión o retirar una norma (archivándola). |

Límites que aplican a todos:
- La consulta pública también tiene el límite general de **120 solicitudes por minuto** por usuario o por IP, para evitar abusos.
- Las operaciones de escritura (`/admin/norms`) piden sesión de admin, el token CSRF y que la petición venga del dominio del frontend. Si no, responden 401 o 403.

---

## 6. Ciclo de vida de una ficha

```
   Admin crea la ficha          Admin la edita            Admin la archiva
 (POST, status=active)  ──►  (PUT: resumen, URL,   ──►  (PUT, status=archived)
   visible al público          fecha, combinaciones)      oculta al público,
                                                           conservada en la base
                                     ▲                            │
                                     └──── PUT, status=active ◄───┘
                                           (se puede reactivar)
```

Las fichas **no se borran**: se archivan. Así se conserva el historial y se puede reactivar una ficha si vuelve a aplicar.

---

## 7. Qué no hace (por diseño)

- **No consulta fuentes externas automáticamente.** Si una ley cambia, el admin debe actualizar la ficha y su fecha de revisión.
- **No compara normas ni genera un "radar" de cumplimiento.** Se descartó en el contrato del proyecto.
- **No reproduce el texto completo de la ley.** Solo muestra un resumen propio y enlaza a la fuente oficial, que es la que manda.
- **No está ligada al progreso académico.** Consultar normativas no cuenta como actividad ni da calificación.

---

## 8. Referencias en el código

| Tema | Archivo |
|---|---|
| Tablas `norm` y `norm_scope`, restricciones e índice | `db/migrations/001_schema.sql` |
| Consulta pública y ficha individual | `src/modules/norms.ts` |
| Alta y edición (producto cartesiano, auditoría) | `src/modules/admin.ts` (`POST/PUT /admin/norms`) |
| Formato de la respuesta | `src/modules/serializers.ts` (`serializeNorm`) |
| Pruebas (filtros, intersección, resultado vacío, valores inválidos) | `test/api.test.ts`, `test/stress/fuzz.test.ts`, `test/stress/load.test.ts` |
