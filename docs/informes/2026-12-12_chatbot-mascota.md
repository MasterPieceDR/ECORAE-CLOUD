# Chispa, guía y chatbot — 12 de diciembre de 2026

Este informe describe el estado observado en el árbol de trabajo. Las pruebas manuales de esta página son instrucciones, no resultados de una ejecución. Los datos de ejemplo son sintéticos.

## Cambios por archivo

| Archivo | Comportamiento observado |
| --- | --- |
| `frontend/src/features/auth/Mascota.jsx`, `mascota.css` | Chispa es una ilustración SVG con estados de saludo, pensando y feliz, parpadeo y brazo animado. Al proteger la contraseña se cubren los ojos; el CSS respeta movimiento reducido. |
| `frontend/src/features/auth/LoginPage.jsx`, `auth.css` | Presenta a Chispa en el acceso, muestra un saludo que cambia con la parte anterior a `@` del correo o el alias de una cuenta demo y protege los ojos mientras el campo de contraseña tiene foco. |
| `frontend/src/app/layouts/Guia.jsx`, `AppLayout.jsx`, `AppLayout.css` | Guía con Joyride, textos según el primer rol, pasos sobre barra superior, búsqueda, contenido, tema, asistente y pronóstico. Se puede saltar, completar, cerrar con Escape o reabrir desde el menú; guarda una marca por usuario en `localStorage`. |
| `frontend/src/features/asistente/index.jsx`, `asistente.css`, `AppLayout.jsx`, `AppLayout.css` | Un mismo panel de Chispa ofrece conversación y herramientas, sugerencias según permisos, un lanzador flotante y el botón superior. Si se configura el webhook usa n8n; en otro caso usa el chat de la API cuando está disponible y conserva la pestaña de herramientas. La confirmación se presenta dentro del panel. |
| `n8n/bot_ecoraee.json` | Flujo importable con webhook, agente, modelo Gemini, memoria por sesión, herramientas HTTP hacia la API y formateo de respuesta. Requiere configuración y credenciales en n8n. |
| `frontend/Dockerfile`, `docker-compose.yml` | Pasan `VITE_N8N_WEBHOOK_URL` como argumento de compilación de Vite. |
| `AppLayout.jsx`, `AppLayout.css`, `frontend/src/features/profile/index.jsx`, `frontend/public/avatares/demo.svg`, `database/27_catalogos_registro.sql` | El encabezado y la barra lateral usan `user.foto_url` si existe y, en caso contrario, el avatar de iniciales; el perfil presenta la imagen. La migración actualmente entrega un avatar ilustrado por defecto. |
| `frontend/src/features/landing/index.jsx`, `landing.css`, `Recorrido.jsx` | La sección principal del recorrido usa una escena SVG con un equipo desplazado por ScrollTrigger y cinco etapas. Se mantienen otras animaciones generales de la landing. |
| `frontend/src/app/layouts/ChatWebhook.jsx` | Permanece un componente anterior independiente en el árbol, pero el layout observado abre `AsistentePanel`; el contrato activo descrito abajo es el de ese panel. |

## Contrato JSON con n8n

El panel hace `POST` con `Content-Type: application/json` a `VITE_N8N_WEBHOOK_URL`. La variable se incorpora al compilar el frontend. La URL es visible para el navegador y debe apuntar a un servicio de confianza con CORS configurado para el origen de la aplicación.

Ejemplo de consulta:

```json
{
  "mensaje": "¿Cuál es el estado de LAP-1013?",
  "sesion_id": "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
  "usuario_rol": "GENERADOR",
  "usuario_nombre": "usuario.demo",
  "ruta": "/app/objetos",
  "token": "TOKEN_SINTETICO_DE_PRUEBA"
}
```

`sesion_id` se genera con `crypto.randomUUID()` y se guarda en `sessionStorage`; el rol es el primero de `user.roles`, con `USUARIO_BASE` como respaldo. El nombre usa `user.nombre` o `user.alias`. `token` es el token de sesión actual: el flujo lo utiliza como Bearer al llamar a la API. Nunca se deben pegar tokens reales en informes o registros compartidos.

Respuesta normal esperada por el panel:

```json
{
  "respuesta": "El equipo está registrado.",
  "requiere_confirmacion": false,
  "accion": null,
  "sesion_id": "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"
}
```

Para una acción pendiente, el flujo previsto devuelve, por ejemplo:

```json
{
  "respuesta": "¿Confirmas la operación propuesta?",
  "requiere_confirmacion": true,
  "accion": {"herramienta": "nombre_herramienta", "argumentos": {"codigo": "LAP-1013"}},
  "sesion_id": "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"
}
```

El panel muestra la acción y bloquea nuevos mensajes mientras se decide. **Aprobar** envía otro POST con los mismos campos de contexto, `mensaje` vacío y los campos adicionales `"confirmar": true` y `"accion"` con el objeto recibido. **Rechazar** solo descarta el pendiente en el navegador; no envía un rechazo a n8n. Sin webhook, la confirmación del chat de la API usa su contrato propio `confirmacion: {tool_use_id, aprobado}`.

El flujo de n8n intenta identificar la acción a partir de una línea `ACCION_PENDIENTE:` emitida por el modelo, convierte su JSON en `accion` y envía `confirmado` a la herramienta de la API. Esta convención depende de la salida del modelo: no constituye por sí sola una vinculación segura y verificable entre aprobación y operación. El cuerpo de confirmación y el rol proceden del cliente; la API debe seguir autenticando y autorizando cada operación. El flujo incluye `allowedOrigins: "*"`, una URL de API local y transmisión del token a n8n; requieren revisión antes de cualquier uso fuera de un entorno de prueba. No se verificó una ejecución real del flujo ni su confirmación de extremo a extremo.

## Cómo probar cada pedido

1. **Chispa y saludo.** Abrir `/login`, escribir `demo@ejemplo.invalid` y comprobar que el saludo cambia a `demo`. Enfocar y desenfocar la contraseña para observar los ojos cubiertos y descubiertos. Si hay cuentas demo habilitadas, elegir una y comprobar su saludo. Activar movimiento reducido en el sistema y verificar que las animaciones de la mascota se detienen.
2. **Guía.** Entrar con una cuenta sintética. En una primera visita debe aparecer la guía; recorrer los pasos, probar Atrás, Saltar, Terminar y Escape. Abrirla de nuevo con «Volver a ver la guía». Para repetir la primera visita se puede borrar en las herramientas del navegador la clave `eco-guia-<uid o alias>`. Repetir con distintos roles y anchos de pantalla, verificando que los elementos señalados existan.
3. **Chatbot unificado.** Desde la sesión, abrir el botón superior «Asistente» y el lanzador de Chispa: ambos deben abrir el mismo panel. Revisar saludo, sugerencias y pestañas Conversar/Herramientas. Sin webhook configurado, comprobar el comportamiento del chat de API y de las herramientas según disponibilidad y permisos. Para probar n8n, configurar la URL antes de compilar, activar un webhook de prueba controlado, verificar CORS y consultar la petición y respuesta en la pestaña Red. Simular la respuesta de confirmación anterior y probar Aprobar y Rechazar con datos sintéticos; confirmar que el servidor no ejecuta una acción sin autorización válida.
4. **Avatar y `foto_url`.** Iniciar sesión con una cuenta sintética, revisar la respuesta de `/api/v1/auth/me` y comprobar que el encabezado, la barra lateral y la página de perfil presentan la imagen indicada. Si el campo falta, el encabezado y barra lateral usan iniciales. La subida de fotos de usuario no está implementada en el estado observado.
5. **Landing y recorrido.** Abrir `/`, desplazarse a «Del cajón a su segunda vida» y comprobar que hay una escena de recorrido con cinco etapas y que el equipo se mueve al desplazar la página. Con movimiento reducido debe quedar estático. La landing conserva efectos generales adicionales, como partículas y animaciones del hero; no se ha demostrado que toda la página tenga una sola animación.

## Verificación disponible

- `npm run lint`, ejecutado en `frontend/` durante la tarea anterior: salida 0, sin errores y con tres advertencias por directivas ESLint no usadas en `auth/index.jsx`, `red/index.jsx` y `shared/hooks/useAsync.js`.
- `npm run build`, ejecutado en `frontend/` durante la tarea anterior: salida 0; Rolldown advirtió sobre la directiva `use no memo` de una dependencia.
- Esos resultados corresponden al árbol observado en el momento de las ejecuciones; hay trabajo concurrente y no se ha repetido lint ni build para este informe. Tampoco se hicieron aquí pruebas visuales, de accesibilidad, de n8n ni de confirmación real.

## Limitaciones

- `foto_url` apunta actualmente a un avatar ilustrado por defecto; no hay subida y persistencia de fotografías de perfil en disco o S3 en el alcance comprobado.
- La bienvenida del login deriva el texto del correo antes de autenticar; no verifica que sea el nombre real del usuario. El saludo del chat se reinicia al volver a montar el panel.
- La guía selecciona el primer rol y usa selectores de interfaz que deben verificarse en móvil y para todos los permisos. Su estado depende de `localStorage`.
- El frontend envía el token a la URL configurada; la URL del webhook no debe contener secretos. El flujo suministrado permite cualquier origen y la confirmación se basa en salida del modelo y datos del cliente. Se necesita una revisión de seguridad y pruebas de integración antes de usarlo para operaciones reales.
- Si faltan webhook y chat de API, la conversación libre queda deshabilitada y se conservan las herramientas disponibles. La pestaña de chat también depende de que cargue el catálogo de herramientas.
- `ChatWebhook.jsx` es código anterior no conectado al layout observado; su contrato es diferente y no debe confundirse con el del panel activo.
- La escena del recorrido es una animación SVG esquemática, no una demostración de que el resto de la landing carezca de animaciones. Falta verificación visual y accesible de todos los estados.

## Por qué Chispa es la mascota

- **El nombre viene del tema del proyecto.** Los RAEE son aparatos eléctricos y electrónicos; la chispa es la electricidad que los hizo funcionar y la que "se vuelve a encender" cuando un equipo recibe una segunda vida.
- **Es un aparato rescatado.** Chispa tiene cuerpo de pequeño dispositivo con pantalla por cara y usa los colores de la marca (oliva y amarillo): es justo el tipo de equipo que la plataforma ayuda a recuperar.
- **"Tener chispa"** significa ser vivaz y ocurrente: el tono que buscamos para una guía cercana, no para un manual técnico.
- **Humaniza una plataforma técnica.** EcoRAEE trata con trazabilidad, roles, flujo máximo y auditoría. Una sola figura que saluda por el nombre, explica la guía inicial y vive en el chat reduce la barrera para generadores, operadores y técnicos que no son expertos.
- **Da continuidad.** La misma Chispa aparece en el inicio de sesión, en la guía de bienvenida y en el asistente; la persona siempre sabe a quién pedir ayuda.
- **Refuerza buenas prácticas.** Se tapa los ojos cuando escribes la contraseña (privacidad) y pide confirmación antes de cualquier acción que cambie datos.
