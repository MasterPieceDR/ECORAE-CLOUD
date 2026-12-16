# Metodología Scrum para EcoRAEE Cloud

Propuesta de trabajo para el equipo; roles, fechas y estimaciones deben acordarse con sus integrantes. Repositorio: https://github.com/MasterPieceDR/ECORAE-CLOUD. Tablero: https://ecoraeecloud.atlassian.net/jira/software/projects/SCRUM/boards/1.

## Producto y objetivo

EcoRAEE Cloud apoya la trazabilidad de residuos electrónicos desde su registro hasta su destino final. El objetivo del producto es ofrecer una plataforma accesible, segura y verificable que permita gestionar equipos, consultar su recorrido, analizar la red y apoyar decisiones de recolección.

## Equipo y responsabilidades propuestas

- **Product Owner:** una persona del equipo acuerda el alcance, prioriza el backlog y acepta resultados con base en las necesidades académicas y del usuario.
- **Scrum Master:** una persona facilita los eventos, ayuda a resolver impedimentos y cuida el proceso. Acordar explícitamente quién asume cada responsabilidad; una misma persona puede asumir varias en el equipo pequeño.
- **Developers:** Diego Ruiz, Eidhan Salinas y César Ríos colaboran para entregar incrementos completos. Las áreas de contribución observadas en el repositorio son base de datos, backend/microservicios y frontend, respectivamente; la asignación concreta de tareas se acuerda en cada planificación.
- **Interesados:** docentes, equipo y personas que prueben la aplicación, para proporcionar retroalimentación en las revisiones.

## Forma de trabajo

- **Product Backlog:** lista priorizada y continuamente revisada de mejoras, defectos y requisitos. Cada historia expresa necesidad, valor y criterios de aceptación; también se pueden registrar tareas técnicas.
- **Sprint:** duración sugerida de una semana, ajustable a la disponibilidad y fecha de entrega. Cada sprint comienza con un objetivo verificable y una selección realista de elementos del backlog. No registrar sprints o estados pasados como hechos sin evidencia.
- **Planificación:** acordar objetivo, capacidad disponible, historias seleccionadas, tareas y responsables. La estimación en puntos relativos 1, 2, 3, 5 u 8 es orientativa y la hace el equipo; no equivale a horas.
- **Daily Scrum:** coordinación de hasta 15 minutos por día de trabajo; revisar avance hacia el objetivo, coordinar el siguiente paso y hacer visibles bloqueos.
- **Sprint Review:** mostrar el incremento, recoger comentarios y actualizar el backlog. La revisión con interesados es distinta de una prueba técnica individual.
- **Retrospectiva:** identificar lo que funcionó, lo que obstaculizó el trabajo y una mejora concreta para el siguiente sprint.
- **Refinamiento:** aclarar y dividir historias, ordenar prioridades y revisar criterios de aceptación de forma continua durante el sprint.

## Tablero y acuerdos

Usar las columnas existentes: **Por hacer → En curso → En revisión → Finalizado**. Un elemento pasa a revisión cuando incluye evidencia de su cambio y pruebas relevantes; llega a finalizado cuando cumple los criterios de aceptación y la definición de terminado. Registrar impedimentos en la actividad, no confundirlos con un estado de aceptación. Vincular la clave Jira en la rama o el pull request, por ejemplo `SCRUM-10`, y enlazar la evidencia de pruebas.

**Definición de preparado:** necesidad entendida, prioridad acordada, alcance pequeño, criterios comprobables y dependencias identificadas.

**Definición de terminado:** criterios satisfechos; cambios revisados; pruebas pertinentes aprobadas; documentación necesaria actualizada; seguridad y permisos aplicables revisados; incremento integrado y, cuando corresponda, verificado en el entorno objetivo. Una verificación de salud no sustituye una prueba de usuario o de extremo a extremo.

## Product Backlog inicial propuesto

Los elementos siguientes son propuestas, no afirmaciones de que el trabajo esté terminado o sin comenzar. Revisar el estado de cada uno antes de comprometerlo en un sprint.

| Prioridad | Elemento | Resultado y criterio principal de aceptación |
|---|---|---|
| 1 | Publicar la versión actual de la aplicación | La versión aprobada del frontend y sus servicios coinciden con el repositorio y se prueban inicio de sesión y rutas principales en la URL pública. Revisar la ejecución de GitHub Actions pendiente y su aprobación. |
| 2 | Validar el recorrido completo de un equipo | Con datos de prueba, registrar, consultar y seguir un equipo hasta su destino, verificando permisos, trazabilidad y evidencia. |
| 3 | Verificar seguridad y observabilidad en AWS | Comprobar acceso, secretos, logs, alarmas y conectividad de los cuatro servicios; registrar evidencias y corregir fallos observados. |
| 4 | Preparar entrega académica | Revisar requisitos vigentes, elaborar el diagrama solicitado y reunir evidencia y video del equipo. Confirmar fechas con el docente. |
| 5 | Validar pronósticos y gráficos | Explicar fuente, categorías y banda aproximada; comprobar filtros y resultados, sin presentar la referencia británica como datos de Ecuador. |
| 6 | Integrar el asistente de n8n | Configurar credenciales en el entorno seguro y verificar autenticación, autorización, confirmaciones y funcionamiento extremo a extremo antes de usarlo públicamente. |
| 7 | Probar experiencia y accesibilidad | Revisar flujos por rol, navegación, mensajes de error, visualización móvil y problemas detectados. |

## Ejemplo de sprint propuesto

**Objetivo:** entregar una versión verificable de EcoRAEE con la versión correcta publicada y un recorrido RAEE de prueba documentado.

1. Revisar la aprobación y resultado del despliegue; comparar la versión pública con el repositorio.
2. Ejecutar el recorrido de un equipo con datos de prueba y registrar los defectos encontrados.
3. Recoger evidencia de servicios, seguridad y monitoreo para la revisión del incremento.
4. Presentar los resultados al equipo y acordar la prioridad del asistente n8n y las mejoras pendientes.

La duración, fechas y capacidad se deciden en la planificación. Si la entrega académica es inminente, el equipo puede priorizar un periodo corto de validación sin inventar un historial de sprints.
