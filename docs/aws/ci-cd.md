# CI/CD de EcoRAEE en AWS

El pipeline ejecuta CI en cada push y pull request. Para producción repite el mismo CI antes de solicitar la aprobación del environment y desplegar. Una ejecución manual permite desplegar únicamente `main` o mostrar el procedimiento de migración.

```mermaid
flowchart LR
  A[Push o PR] --> B[CI paralelo]
  B --> C[Frontend: npm ci, lint, build]
  B --> D[Backend: pytest y PostgreSQL 16]
  B --> E[Base: scripts y pruebas SQL]
  B --> F[Build de cuatro microservicios]
  B --> G[cfn-lint]
  H[Push main o dispatch] --> I[Repetir CI]
  I --> J[Environment produccion y aprobación]
  J --> K[OIDC y rol temporal]
  K --> L[ECR: SHA y latest]
  L --> M[ECS: registrar y esperar estabilidad]
  M --> N[Frontend: S3 e invalidación CloudFront]
  N --> O[Salud pública de los cuatro servicios]
  P[Dispatch: instrucciones_migracion] --> Q[Procedimiento manual en red privada]
```

## Preparación en AWS

Desplegar previamente las plantillas de infraestructura, incluidas `09-ecr.yaml`, `10-ecs.yaml` y `06-cdn.yaml`, en `us-east-2`. `09` crea `${Prefijo}/ms-{identidad,inventario,trazabilidad,analitica}`; `10` crea cluster `${Prefijo}`, servicios `${Prefijo}-{identidad,inventario,trazabilidad,analitica}` y roles IAM con nombres generados; `06` exporta `${Prefijo}-DistributionId`. Consultar en la consola de CloudFormation los recursos físicos de `10`: `Ejecucion`, `RolIdentidad`, `RolInventario`, `RolTrazabilidad`, `RolAnalitica` y obtener sus ARN exactos en IAM. Obtener también el nombre del bucket frontend y el ID de distribución de la pila CDN.

Desplegar `infrastructure/cloudformation/11-github-oidc.yaml` mediante CloudFormation, con capacidad `CAPABILITY_NAMED_IAM`. Indicar el mismo `Prefijo` de 09/10, `BucketFrontend`, `DistribucionId` y los cinco parámetros `RolEjecucionArn`, `RolIdentidadArn`, `RolInventarioArn`, `RolTrazabilidadArn`, `RolAnaliticaArn`. Para usar el proveedor OIDC ya existente en la cuenta, establecer `ProveedorExistenteArn` al ARN completo de `token.actions.githubusercontent.com`; dejarlo vacío solo si no existe, para que la pila lo cree. Su audiencia debe incluir `sts.amazonaws.com`. Copiar el output `RolGitHubArn` a GitHub. CloudFormation debe desplegarse con una identidad administrativa habilitada; el rol de GitHub no administra infraestructura ni secretos.

La confianza OIDC exige audiencia `sts.amazonaws.com` y sujeto exacto `repo:MasterPieceDR/ECORAE-CLOUD:environment:produccion`. **GitHub no incluye la rama en el claim `sub` cuando se usa un environment**: IAM no puede comprobar simultáneamente el sujeto de environment y el sujeto `ref` predeterminado. La restricción de rama se completa obligatoriamente con la política del environment y la condición del workflow; no omitirla. Proteger también `main` y los cambios a `.github/workflows/` mediante revisión. El rol permite pasar exclusivamente los cinco roles proporcionados a ECS, y solo operaciones de despliegue sobre los recursos indicados. `ecs:RegisterTaskDefinition` y `ecr:GetAuthorizationToken` requieren `Resource: *`; las demás concesiones se acotan por ARN.

## Configuración en GitHub

En **Settings → Environments**, crear `produccion`, activar **Required reviewers** y seleccionar revisores autorizados. En **Deployment branches and tags**, seleccionar ramas explícitas y permitir solo `main` (no permitir tags). Confirmar que el plan y la visibilidad del repositorio admiten revisores obligatorios; si GitHub no ofrece esa protección, no habilitar despliegues hasta disponer de un control equivalente. El workflow rechaza `workflow_dispatch` desde otras ramas. Los administradores deben controlar quién puede modificar estas reglas, la rama principal y las variables.

Crear en ese environment las siguientes **variables** (Settings → Environments → produccion → Environment variables):

| Variable | Valor |
| --- | --- |
| `AWS_ROLE_ARN` | Output `RolGitHubArn` de la pila 11. |
| `AWS_PREFIJO` | Prefijo exacto compartido por las pilas 09 y 10, por ejemplo `ecoraee-prod`. |
| `BUCKET_FRONTEND` | Nombre exacto del bucket del frontend usado por 06 y 11. |
| `CLOUDFRONT_DISTRIBUTION_ID` | ID de la distribución de 06, igual al parámetro `DistribucionId` de 11. |
| `URL_PUBLICA` | Origen HTTPS público de CloudFront, sin `/api/v1`, por ejemplo `https://ejemplo.cloudfront.net`. |
| `VITE_API_URL` | `/api/v1` para usar CloudFront como origen compartido. |
| `VITE_N8N_WEBHOOK_URL` | Opcional: URL pública del webhook; dejar vacía si no se usa. |

No se requiere ningún GitHub Secret ni clave AWS permanente. Las variables `VITE_*` quedan incorporadas al JavaScript público: nunca colocar contraseñas, tokens ni secretos en ellas. Los secretos de ejecución siguen en los mecanismos de la infraestructura, no en este pipeline. La región está fijada a `us-east-2`.

En Actions, habilitar los workflows y revisar que se permita el uso de acciones de GitHub y AWS. El job reutilizable de CI no accede al environment ni solicita credenciales. El despliegue usa una sesión OIDC identificada por run y reintento, publica etiquetas de 12 caracteres del commit y `latest`, lee la definición activa de cada servicio, cambia únicamente la imagen y espera su estabilidad. El fallo de un servicio detiene la secuencia: pueden quedar servicios actualizados parcialmente. El frontend se sincroniza con `--delete`; dedicar el bucket al frontend y mantener los activos que deban conservarse fuera de él. El smoke test consulta `/api/v1/{identidad,inventario,trazabilidad,analitica}/salud` a través de `URL_PUBLICA`. La estabilidad ECS y el smoke test no sustituyen pruebas funcionales.

La concurrencia `produccion` impide ejecuciones simultáneas y no cancela una ejecución en curso. GitHub puede reemplazar una ejecución pendiente por una más reciente; no se garantiza una cola FIFO de todos los commits. Los cambios posteriores de CloudFormation a la pila ECS pueden volver a aplicar la imagen `TagImagen` de la plantilla y revertir el despliegue: coordinar actualizaciones de pila con el release.

## Migración de base

El workflow manual, opción `instrucciones_migracion`, solo registra el procedimiento en el resumen tras la aprobación; **no ejecuta SQL**. `infrastructure/scripts/migrar_base.sh` requiere conectividad privada a RDS, CA de RDS, secretos administrativos, variables sensibles y puede inicializar o modificar datos. No existe una tarea ECS de migración aislada y segura en la infraestructura actual. Antes de un release que requiera cambios de esquema, evaluar compatibilidad, respaldo y orden de despliegue; un operador autorizado debe revisar el script y ejecutarlo desde una estación con acceso privado o una sesión administrada. Preparar `AWS_REGION`, `MASTER_SECRET_ARN`, `DB_SECRET_ARN`, `PGSSLROOTCERT`, `ADMIN_CORREO`, `ADMIN_ALIAS` y `ADMIN_CLAVE`; consultar las condiciones adicionales del propio script para `--datos` y demo. No colocar esas credenciales en variables de Actions ni en logs. Verificar el resultado antes de desplegar la aplicación.

## Reversión

En ECS, consultar en cada servicio el historial de deployments y elegir el ARN de la revisión anterior de su task definition; comprobar que su imagen aún exista en ECR. Desde la consola, actualizar cada servicio afectado seleccionando esa revisión, esperar estabilidad y repetir las comprobaciones de salud. Alternativamente, un operador autorizado puede usar `aws ecs update-service --cluster PREFIJO --service PREFIJO-SERVICIO --task-definition ARN_REVISION_ANTERIOR` en `us-east-2`. Registrar los ARN anteriores antes de cada despliegue y coordinar versiones entre servicios. La política de ECR conserva 10 imágenes, por lo que revisiones antiguas pueden dejar de ser recuperables. Una reversión ECS no restaura automáticamente el frontend ni la base; restaurar una compilación frontend conocida desde un artefacto externo o ejecutar un commit de reversión, y evaluar por separado la compatibilidad de esquema. No se generan respaldos de frontend en este pipeline.

## Costos

OIDC e IAM no requieren claves de larga duración y no tienen cargo independiente habitual. GitHub Actions puede consumir minutos y almacenamiento facturables según plan, visibilidad y uso. ECR cobra almacenamiento y transferencia aplicables; ECS Fargate, red/NAT si existe, registros CloudWatch, S3, CloudFront e invalidaciones que excedan la franquicia pueden generar cargos. El pipeline construye cuatro imágenes y realiza una invalidación `/*` por despliegue. Consultar precios vigentes de AWS y GitHub para la cuenta y región; no se fija una cifra sin métricas de uso.
