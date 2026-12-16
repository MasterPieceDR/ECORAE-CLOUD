# Cumplimiento: Proyecto Integrador IV (Nube, Parte III) y PDF del Proyecto Integrador

Revisión del 12 de diciembre de 2026. Entrega: 15 de diciembre de 2026, 23:59.
Alternativa elegida: **A. Microservicios** (ECR + ECS Fargate), con mensajería SNS/SQS y API Gateway.

Leyenda: ✅ hecho y verificado en el repositorio · 🟡 listo, falta ejecutarlo en AWS (tiene costo) · 👤 tarea del equipo.

## Arquitectura final

```mermaid
flowchart LR
  U[Usuario] --> CF[CloudFront + OAC]
  CF -->|/| S3F[S3 frontend]
  CF -->|/api/*| GW[API Gateway HTTP<br/>throttling + access logs]
  GW --> VL[VPC Link privado]
  VL --> CM[Cloud Map]
  CM --> I[ms-identidad]
  CM --> V[ms-inventario]
  CM --> T[ms-trazabilidad]
  CM --> A[ms-analitica]
  V -- outbox --> SNS[SNS eventos] --> SQS[SQS + DLQ] --> T
  I & V & T & A --> RDS[(RDS PostgreSQL 16<br/>privado y cifrado)]
  V & T --> S3E[S3 evidencias<br/>URL prefirmadas]
  I & V & T & A -. secretos .-> SM[Secrets Manager]
  I & V & T & A -. logs .-> CW[CloudWatch]
  GH[GitHub Actions] -- OIDC --> ECR[ECR] --> I & V & T & A
```

| Microservicio | Responsabilidad | Rutas principales |
|---|---|---|
| ms-identidad | Usuarios, autenticación, roles, auditoría y gobierno | `/auth`, `/usuarios`, `/solicitudes-rol`, `/auditoria`, `/gobierno` |
| ms-inventario | Equipos y lotes RAEE, tareas, catálogo, documentos; publica eventos (outbox → SNS) | `/objetos`, `/lotes`, `/tareas`, `/catalogo(s)`, `/glosario`, `/documentos` |
| ms-trazabilidad | Evidencias en S3, verificación, almacén, capacitación; consume la cola SQS | `/evidencias`, `/verificacion`, `/almacen`, `/capacitacion` |
| ms-analitica | Red de flujo (máximo/corte mínimo), pronóstico, tablero, indicadores, asistente | `/red`, `/prediccion`, `/tablero`, `/indicadores`, `/asistente` |

Código: `services/ms-*` (cada uno con su `Dockerfile` y su `main.py`), núcleo común en `services/comun`.

## Enunciado de la Parte III

| Requisito | Estado | Evidencia |
|---|---|---|
| **Parte 1.** Módulos separados, responsabilidades, comunicación, servicios AWS, acceso a BD y S3, seguridad/escala/monitoreo | ✅ | Tabla y diagrama de arriba; `docs/aws/arquitectura_microservicios.mmd` |
| Diagrama en Lucidchart con íconos oficiales de AWS | 🟡 | `docs/aws/arquitectura_final_parte3.drawio` (íconos aws4; Lucidchart: Importar → draw.io). Falta compartir el enlace de Lucidchart |
| **Parte 2 (A).** Al menos 3 microservicios con responsabilidad propia | ✅ | 4 servicios (tabla) |
| API por microservicio | ✅ | FastAPI por servicio; API Gateway con 48 rutas (`10-ecs.yaml`) |
| Dockerfile por microservicio | ✅ | `services/ms-*/Dockerfile`, usuario sin privilegios (uid 10001) |
| Imágenes en Amazon ECR | ✅ | 4 repositorios + n8n; el pipeline sube cada commit; escaneo básico al subir (imágenes sin atestaciones para que ECR pueda escanearlas) |
| Despliegue en ECS con Fargate | ✅ | Clúster `ecoraee-prod`, 4 servicios 1/1 en ejecución; despliegue por servicio desde GitHub Actions (OIDC + aprobación) |
| Comunicación con el frontend | ✅ | CloudFront `/api/*` → API Gateway → VPC Link → Cloud Map |
| Configuración y variables de entorno | ✅ | Variables en la task definition; secretos en Secrets Manager, nunca en el código |
| Cada servicio se ejecuta y actualiza por separado | ✅ | Un servicio ECS y una imagen por microservicio; `publicar_microservicios.sh ... SERVICIO`; el pipeline los despliega uno a uno |
| **Parte 3.** Frontend ↔ servicios | ✅ | Mismo frontend; ensayo local con `docker-compose.microservicios.yml` (gateway + 4 servicios + LocalStack) |
| Persistencia en RDS | ✅ | Un login PostgreSQL por microservicio con permisos mínimos (`database/24_logins_microservicios.sql`) |
| Archivos y evidencias en S3 | ✅ | URL prefirmadas con endpoint regional (commit 0d26959) |
| Intercambio entre servicios | ✅ | Outbox transaccional en ms-inventario → SNS → SQS con DLQ (3 reintentos) → ms-trazabilidad, con deduplicación (`services/comun/mensajeria.py`) |
| Manejo de errores | ✅ | DLQ, *circuit breaker* con rollback en ECS, health checks, manejadores de excepción comunes |
| Trazabilidad RAEE | ✅ | Línea de vida del equipo y auditoría en la base |
| **Parte 4.** IAM de mínimo privilegio | ✅ | Un rol de tarea por servicio + rol de ejecución; OIDC limitado a `repo:MasterPieceDR/ECORAE-CLOUD:environment:produccion` |
| Sin credenciales en el código | ✅ | Secrets Manager + OIDC; GitHub no guarda ninguna clave AWS |
| Monitoreo en CloudWatch | ✅ | Logs por servicio (14 días), access logs de API Gateway, alarmas y panel (`07-observabilidad.yaml`) |
| Consumo y escalabilidad | ✅ | Autoescalado por CPU al 65 % en los 4 servicios; Budget de 30 USD con alertas |
| **Parte 5.** Validación final (app pública, servicios operativos, CRUD, S3, IAM, monitoreo) | ✅ | 15/12/2026: web 200, `/api/v1/{servicio}/salud` 200 en los 4, rutas protegidas 401 sin sesión, API Gateway directo 403, S3 directo 403, HTTP→HTTPS 301, cabeceras HSTS/nosniff/X-Frame/Referrer |
| Mejoras respecto a entregas anteriores | ✅ | Sección «Mejoras» de abajo |
| **Entrega.** Código fuente | ✅ | `main` en GitHub; CI verde en cada commit |
| Evidencias de AWS | 👤 | Mostrar en el video la consola: ECR, ECS (servicios y tareas), API Gateway (rutas), CloudWatch (logs y alarmas), IAM (roles por servicio) |
| Video ≤ 10 min, todos explican su aporte | 👤 | Guion en `docs/aws/GUION_VIDEO.md` |
| No dejar recursos activos innecesarios | 🟡 | Tras grabar, bajar `DesiredCount` a 0 o borrar la pila `ecs` (con confirmación) |

## PDF del Proyecto Integrador (Arquitectura en la Nube)

| Requisito | Estado | Evidencia |
|---|---|---|
| RF-CL-01 Frontend en S3 | ✅ | Bucket privado + CloudFront con OAC (`04`, `06`) |
| RF-CL-02 API en EC2 o ECS, conexión segura | ✅ / 🟡 | Hoy EC2 (activa); Parte III en ECS Fargate |
| RF-CL-03 VPC pública/privada, SG y rutas | ✅ | `01-red.yaml` (6 subredes en 2 AZ), `02-seguridad.yaml`; RDS solo acepta 5432 desde la app |
| RF-CL-04 IAM de mínimo privilegio | ✅ | `08-iam.yaml`, roles por servicio, OIDC |
| RF-CL-05 CloudFormation | ✅ | 11 plantillas; `cfn-lint` sin errores |
| RF-CL-06 Logs, métricas y alarmas | ✅ | `07-observabilidad.yaml` + logs ECS y API Gateway |
| RF-CL-07 CI/CD, contenedores, costos, escala, balanceo, resiliencia | ✅ | `.github/workflows/`, `docs/aws/ci-cd.md`, `docs/aws/costos.md`; balanceo por API Gateway + Cloud Map |
| RNF-03 Seguridad (cifrado en tránsito, secretos, red) | ✅ | HTTPS en CloudFront, TLS a RDS (`verify-full`), SQS cifrado, sistema de archivos de solo lectura |
| RNF-08 Costos | ✅ | Budget, etiquetas `Proyecto=EcoRAEE`, estimación mensual |
| RNF-09 Reproducibilidad | ✅ | Todo se recrea desde plantillas y scripts |

## Agregado el 15/12/2026

- **Cabeceras de seguridad** en CloudFront (política administrada SecurityHeadersPolicy) para la web y `/api/*`.
- **OIDC de GitHub** con el sujeto inmutable (`repo:owner@id/repo@id`) y `ecs:DescribeTaskDefinition` con recurso comodín (la acción no admite ARN).
- **Ruta secreta de demostración** `#/demo/<llave>`: la llave y la clave de las cuentas sintéticas viven en Secrets Manager (`ecoraee-prod/demo`); sin llave el login no muestra cuentas y una llave falsa devuelve 404.
- **Chispita (asistente) con n8n + Google Gemini en Railway**: el frontend llama al webhook con CORS limitado al dominio de CloudFront; el flujo valida la sesión con `/auth/me` antes de llamar a Gemini y usa la API de AWS con el token del propio usuario. Se probó una variante en Fargate (`12-n8n.yaml`) y se retiró para no dejar recursos sin uso.
- **SES**: solicitud de salida del sandbox enviada (en revisión); mientras tanto solo se entrega a direcciones verificadas.

## Endurecimiento agregado (sin costo extra)

- Tareas ECS con **sistema de archivos de solo lectura** (solo `/tmp` y `/app/almacen` escribibles), `init` para señales y **health check** del contenedor. Verificado en local: la app arranca, `/api/v1/salud` responde 200 y escribir en `/app` falla.
- **Circuit breaker con rollback**: si una versión nueva no arranca, ECS vuelve sola a la anterior.
- API Gateway con **límite de peticiones** (50/s, ráfaga 100) y **registro de accesos** en CloudWatch.
- Colas SQS **cifradas** (SSE-SQS).
- **Corrección importante:** el grupo de seguridad de RDS solo aceptaba a la EC2; ahora `10-ecs.yaml` abre 5432 solo desde las tareas ECS (`GrupoSeguridadBD`). Sin esto los microservicios no se habrían conectado a la base.
- El pipeline de despliegue se **omite sin fallar** hasta que el environment `produccion` tenga `AWS_ROLE_ARN`.
- Salidas nuevas en `10-ecs.yaml` (ARN de roles y URL de la API) para conectar la pila 11 sin copiar valores a mano.

## Cómo desplegar la Parte III

1. `aws login` con el perfil `ceriosto`.
2. `AWS_PROFILE=ceriosto ./infrastructure/scripts/desplegar_parte3.sh` → muestra el plan; no crea nada.
3. Con el visto bueno del costo (~USD 51/mes adicionales; con los créditos conviene tenerlo encendido solo
   los días de prueba y grabación): ejecutar `--aplicar` hasta el paso 1, abrir el túnel de Session Manager
   y correr `--sql`, y luego `--aplicar` de nuevo (los pasos ya hechos se saltan).
4. Copiar las variables que imprime el script en GitHub → Settings → Environments → `produccion`.
5. Desde entonces cada push a `main` despliega solo (CI → aprobación → ECR → ECS → S3/CloudFront → salud).

## Mejoras respecto a entregas anteriores

Código único global por equipo, registro sin marca o modelo, simulador de red «¿qué pasa si…?», ayuda
de uso en cada herramienta del asistente, recuperación automática tras actualizaciones, fotos de catálogo
estandarizadas con licencias, diseño móvil, guía al iniciar sesión y la separación en microservicios.
