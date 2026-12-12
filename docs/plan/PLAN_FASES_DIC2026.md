# Plan por fases — diciembre 2026

Prioridad marcada por la fecha: **Arquitectura en la Nube, Parte III (microservicios), vence el martes 15-12-2026 23:59.**
Regla del enunciado (3.3): datos sintéticos en toda la app; solo el pronóstico usa datos reales agregados y anónimos (Reino Unido, OGL).

| Fase | Qué | Quién | Estado |
|---|---|---|---|
| 0 | Pronóstico con datos reales (script 21, ADR-018) y datos sintéticos masivos (scripts 22–23) | Codex ×2, revisión Claude | Hecho en local; falta historia de 18 meses y más evaluaciones/transferencias |
| 1 | Matriz de cumplimiento del enunciado (`docs/plan/CUMPLIMIENTO_PI.md`) | Gemini, revisión Claude | En curso |
| 2 | **Microservicios en local**: ≥3 servicios (identidad, inventario, trazabilidad, analítica), Dockerfile por servicio, gateway, SNS→SQS entre servicios, plantillas 09-ecr y 10-ecs, ADR-019, diagrama Mermaid | Codex, revisión Claude | En curso |
| 3 | Investigación de UI: 3D, mascota, tutorial por rol, asistente n8n, mapas, catálogos, paleta (`docs/plan/INVESTIGACION_UI.md`) | Gemini | En curso |
| 4 | **Rediseño visual**: paleta oliva/amarillo/naranja/beige/crema en **modo claro y modo oscuro** (selector Claro/Oscuro/Sistema en toda la app, contraste AA en ambos, escenas 3D adaptadas a cada tema), landing con escenas 3D y scroll, login con mascota que sigue el cursor, tutorial Joyride por rol, botón de asistente (webhook n8n), catálogos con imagen (pulgadas, marcas, modelos, capacidades), «nuevo producto», mapa de trazabilidad mejorado | Codex (frontend), revisión Claude en navegador | Tras la fase 3 |
| 5 | Despliegue de microservicios en AWS (ECR + ECS Fargate, sin NAT), migración de datos, evidencias, diagrama Lucidchart con íconos AWS | Claude + equipo | **Al final, después de terminar todo en local** (decisión del usuario 12-12) |
| 6 | Flujo n8n del asistente conectado al botón | Claude + Codex | Después de la 4 |
| 7 | Guion y grabación del video (≤10 min, todos los integrantes) | Equipo | Al final |

Costo previsto en AWS (fase 5): lo estima la fase 2 en `docs/aws/costos.md`; se paga con los créditos del plan gratuito (113 USD al 12-12-2026). Al terminar las pruebas se apaga lo innecesario (la EC2 actual si los microservicios la reemplazan).
