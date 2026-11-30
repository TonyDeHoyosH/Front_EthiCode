# ETHI-CODE frontend

Demo local en Next.js, React y TypeScript. Los datos se guardan en localStorage bajo `ethicode-demo-v1` y no se envían a un servidor.

## Ejecutar

```sh
pnpm install
pnpm dev
```

Abrir http://127.0.0.1:3000. También se puede usar npm para instalar y ejecutar los scripts.

```sh
pnpm build
pnpm typecheck
```

La compilación genera `out/`, exportación estática que debe servirse por HTTP. No requiere una base de datos.

## Recorrido

El selector superior permite probar estudiante, profesor y administrador. Inicio, Mis clases, Clase (Actividades, Personas y Progreso), Actividad, Mi contenido, Normativas, Administración y Acceso forman las ocho vistas. Perfil se abre desde el menú inferior.

Como estudiante: abrir Ética profesional, completar lectura, responder ejercicio, consultar progreso y descargar PDF. Como profesor: filtrar alumnos por matrícula, revisar y calificar una entrega, otorgar insignias, crear clase y contenido. Como administrador: revisar cuentas y suspender/reactivar estados locales.

Código de clase inicial: ETHI2026. Son datos ilustrativos, no resultados académicos reales. Para reiniciar, eliminar únicamente la clave `ethicode-demo-v1` desde el almacenamiento del navegador.

## Alcance de la demostración

- Registro, recuperación y login muestran los formularios; no crean cuentas ni envían correos reales y no guardan contraseñas.
- El selector de roles no es un mecanismo de seguridad. La autorización real debe vivir en el backend.
- Los cuestionarios ilustrativos contienen un reactivo; el contrato de producción exige de tres a cinco.
- El modelo local simplifica módulos y versiones. No se permite editar material con entregas; el backend deberá implementar versiones inmutables.
- Las políticas locales incluyen puntaje e intentos. Ventanas temporales, estrategias best/latest, consentimientos versionados y auditoría requieren integración del contrato completo.
- El PDF se genera en el navegador en demo; en producción debe descargarse desde el endpoint autorizado.

## Cliente API

`src/lib/api.ts` proporciona transporte tipado genérico, cookies, CSRF, errores, AbortSignal e Idempotency-Key y descarga de PDF. No está conectado automáticamente a las pantallas. La integración consiste en reemplazar las operaciones del store por adaptadores del contrato `../output/ethicode/openapi.yaml`, sin enviar respuestas correctas al estudiante.

El cliente usa `/api/v1` en el mismo origen, como exige el backend real. No alojar claves privadas en variables `NEXT_PUBLIC_*`.

### Backend recibido el 29 de noviembre de 2026

Repositorio: https://github.com/kikisaito/Ethicodebackenddd. La guía original está guardada en `docs/GUIA_BACKEND_ORIGINAL.md`; su ejemplo de clonación contiene un nombre de repositorio distinto: usar el enlace anterior.

Para preparar el proxy, copiar `.env.example` a `.env.local` y activar `ETHICODE_BACKEND_URL=http://localhost:3000`. Ejecutar Next con `pnpm dev --port 3001 --hostname localhost`; configurar el backend con `PORT=3000`, `APP_ORIGIN=http://localhost:3001` y `COOKIE_SECURE=true`. Con proxy activado, Next genera una aplicación de servidor; sin esa variable mantiene la exportación estática demo. Reiniciar Next tras cambiar la variable.

El transporte incluye login, recuperación de sesión, logout y registro tipados; guarda CSRF en memoria, envía `{}` en mutaciones sin datos y conserva `requestId` y `Retry-After` en errores. **Las pantallas siguen utilizando el store local: configurar el proxy no activa una integración completa.**

Diferencias que debe respetar la integración respecto al contrato inicial:

- Registro con `acceptedDocumentIds` y `ageDeclaration: true`.
- Fuentes de contenido como `sources: [{ label, url }]` y fuente por respuesta según la guía.
- `Idempotency-Key` opcional; conservar la misma clave al reintentar un envío.
- Separar contenido versionado, asignaciones e intentos; no trasladar literalmente el modelo simplificado de la demo.
- Implementar `/verificar-correo#token=...` y `/restablecer#token=...` para los enlaces enviados por el backend.

Pendiente: conectar las vistas, implementar esos enlaces, probar permisos y sesiones contra PostgreSQL y validar los flujos completos con cuentas reales de prueba. El backend no se ha ejecutado ni validado de extremo a extremo desde este proyecto.

## Diseño

Identidad heredada de U2: Montserrat autoalojada, azul #1854AF, amarillo #EEC12F y assets originales. Taste e Impeccable instalados en `.agents/skills`. El plugin Taste también se instaló en Codex. Las instrucciones de landing promocional se subordinan al flujo de aula ya acordado.
