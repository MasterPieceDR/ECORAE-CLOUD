# Microservicios: fase local y propuesta AWS — 2026-12-12

| Servicio | Responsabilidad y prefijos `/api/v1` | Puerto interno | Login BD | Colas |
|---|---|---:|---|---|
| identidad | auth, usuarios, auditoria, gobierno, solicitudes-rol | 8000 | ecoraee_api_svc y ecoraee_mcp_svc | ninguna |
| inventario | objetos, tareas, lotes, catalogo, catalogos, glosario, documentos | 8000 | ecoraee_api_svc y ecoraee_mcp_svc | ninguna; SNS opcional existente |
| trazabilidad | evidencias, verificacion, almacen, capacitacion | 8000 | ecoraee_api_svc y ecoraee_mcp_svc | ninguna; recibe HTTP interno |
| analitica | red, prediccion, tablero, indicadores, asistente | 8000 | ecoraee_api_svc y ecoraee_mcp_svc | ninguna |

Las cuatro aplicaciones reutilizan `backend/app`: reglas, rutas, DB, seguridad, errores, configuración y eventos. `services/comun/fabrica.py` selecciona rutas y aplica middleware, errores y ciclo de vida comunes. `services/ms-*/main.py` y sus Dockerfile son las entradas e imágenes independientes; `services/gateway/nginx.conf` conserva las URLs públicas. `backend/app/eventos.py` y `backend/app/rutas/documentos.py` envían un aviso HTTP tras confirmar una transferencia; el receptor deja constancia en CloudWatch/log JSON. Timeout dos segundos, tres intentos y propagación de `request_id`; ante fallo total queda log de error, sin garantía durable. El historial de negocio permanece transaccional en PostgreSQL. Las pruebas están en `backend/tests/test_microservicios.py`. El monolito conserva sus routers.

No se añadieron logins porque las funciones existentes comparten el rol `ecoraee_app` y todas las aplicaciones abren actualmente los dos pools API/MCP. No se consiguió mínimo privilegio de base por dominio: el secreto compuesto también expone las dos credenciales a cada tarea. La separación de roles, funciones y secretos queda pendiente. El modo local usa el almacén de disco compartido; LocalStack se levanta para integración AWS pero este compose no lo utiliza para S3. No hay cola DLQ: el flujo elegido es HTTP y los reintentos no garantizan entrega.

## Ejecución local

```powershell
docker compose -f docker-compose.microservicios.yml -p ecoraee_ms up -d --build
curl.exe http://localhost:8080/api/v1/identidad/salud
curl.exe http://localhost:8080/api/v1/inventario/salud
curl.exe http://localhost:8080/api/v1/trazabilidad/salud
curl.exe http://localhost:8080/api/v1/analitica/salud
docker compose -f docker-compose.microservicios.yml -p ecoraee_ms down
```

Si los puertos ya están ocupados, PowerShell permite `$env:WEB_PORT='18080'; $env:MAILPIT_PORT='18025'` antes de levantar. Los volúmenes del proyecto persisten tras `down`. Para inicializar los cálculos de demostración en base nueva, ejecutar `docker compose -f docker-compose.microservicios.yml -p ecoraee_ms exec analitica python -m app.cli inicializar`.

## Verificación realizada

- `docker compose -f docker-compose.pruebas.yml run --rm pruebas`: 56 aprobadas, 29 avisos sobre la longitud de la clave JWT de prueba; salida 0.
- `docker compose -f docker-compose.pruebas.yml run --rm pruebas base`: 84 PASS, cero fallos, salida 0.
- `docker run --rm -v "${PWD}:/repo" -w /repo python:3.13-slim sh -c "pip install -q cfn-lint && cfn-lint infrastructure/cloudformation/09-ecr.yaml infrastructure/cloudformation/10-ecs.yaml infrastructure/cloudformation/06-cdn.yaml"`: salida 0, sin diagnósticos de cfn-lint.
- Compose aislado `ecoraee_ms`: las cuatro solicitudes `curl.exe http://localhost:18080/api/v1/<servicio>/salud` respondieron HTTP 200 y `estado: ok`; 8080 y 8025 estaban ocupados por el proyecto existente. `nginx -t` pasó y se ejecutó `down`, conservando volúmenes.
- Una llamada desde inventario a `notificar_trazabilidad` con `request_id=verificacion-ms-123` produjo HTTP 200 y el mismo identificador en el log JSON del receptor. La prueba automatizada simula un timeout y verifica reintento y propagación.

## AWS: pasos pendientes

1. Completar y revisar `infrastructure/cloudformation/parametros/microservicios-ejemplo.json`, secretos de BD/JWT/origen/token interno, región, subredes públicas con salida a internet, DNS de VPC y buckets. El secreto de BD conserva el formato compuesto de `app.config`; los demás son cadenas. Las tareas necesitan conexión a RDS: permitir 5432 desde la salida `SecurityGroupTareas` del stack ECS en el grupo de seguridad de RDS.
2. Crear 09, construir y publicar las cuatro imágenes en ECR, y después crear 10. Los scripts `publicar_microservicios.sh` y `.ps1` hacen build, login, push y redeploy de servicios existentes; el tag debe coincidir con `TagImagen` de la definición desplegada. Para el primer despliegue subir las imágenes antes de crear 10; para cambiar el tag actualizar el parámetro del stack antes del redeploy. No ejecutar estos pasos hasta revisar la infraestructura y costes.
3. Actualizar 06 con `PublicDnsName` igual a `ApiDomain` de 10 y `ApiHttps=true`, manteniendo el mismo secreto de origen en CloudFront y ECS. Revisar CORS, SES, rutas, seguridad de API Gateway y permisos KMS si se usan claves propias; comprobar arranque, tráfico real, logs y rollback en AWS. `cfn-lint` solo verifica plantillas, no demuestra despliegue funcional.
4. Sustituir el secreto compartido y los permisos de BD por credenciales y grants por dominio, reducir los pools innecesarios, y diseñar outbox/cola con DLQ si la entrega del aviso debe ser durable. Validar el tamaño de 0,5 GB con la carga real. Tras la migración aceptada, retirar la EC2 actual y recursos asociados que ya no hagan falta.

Resumen: cuatro APIs y gateway local funcionales, con comunicación HTTP y plantillas ECR/ECS preparatorias; falta validar AWS y completar el aislamiento de permisos de BD.


## Segunda pasada: mensajería durable, BD y S3

Esta sección sustituye las limitaciones y la configuración descritas antes. La transferencia inserta el evento en `ms.outbox` dentro de la transacción de negocio; inventario publica en SNS y marca el registro tras la respuesta, con reintento ante error. SQS entrega a trazabilidad, que registra el ID único en `ms.evento_procesado` antes de borrar el mensaje. Un fallo entre publicación y marcado puede producir duplicados, absorbidos por la clave primaria. Los mensajes inválidos no se borran y pasan a DLQ tras tres recepciones. `10-ecs.yaml` incluye tema, cola, DLQ, suscripción, IAM por recurso y alarma de DLQ; la alarma no tiene acciones de notificación configuradas. El monolito sigue usando su publicación SNS previa, sin requerir outbox.

`database/24_logins_microservicios.sql` crea los cuatro logins y las tablas idempotentemente, y concede por dominio funciones explícitas. Cada tarea ECS recibe el ARN de su propio secreto BD (`SecretoBDIdentidad`, `SecretoBDInventario`, `SecretoBDTrazabilidad`, `SecretoBDAnalitica`), con JSON `host`, `port`, `dbname`, `username`, `password`. Queda compartido el rol `ecoraee_lectura`: `database/04_seguridad_indices_diccionario.sql` le concede lectura de las tablas de `meta`, `cat`, `org`, `trz`, `ops`, `inv`, `red`, `ind` y `gob`, vistas `api` y columnas concretas de `seg`/`evd`, además de funciones auxiliares de RLS; estas vistas y políticas heredadas se usan transversalmente y no se han descompuesto. Analítica también hereda `ecoraee_mcp`, incluidas las funciones SECURITY DEFINER registradas para el asistente, algunas de otros dominios; esta concesión permite que sus herramientas sigan funcionando y no equivale a aislamiento completo. Los demás logins no heredan `ecoraee_app` ni `ecoraee_mcp`. Las funciones comunes de contexto, perfil y resolución de identidad son compartidas por necesidad de autenticación/RLS. Las funciones SECURITY DEFINER siguen ejecutándose con permisos de su propietario y aplican las reglas existentes; separar por completo sus vistas y facultades requiere rediseñarlas y auditar las herramientas MCP.

El compose usa `ALMACEN_MODO=s3` con S3 de LocalStack, credenciales ficticias y URL pública en `localhost:4566`. LocalStack inicializa buckets, tema, colas y suscripción. Una base con volumen anterior debe aplicar el script 24 una vez con `psql -v identidad_pass=... -v inventario_pass=... -v trazabilidad_pass=... -v analitica_pass=... -f /database/aplicar_cambios.sql`; en una base nueva el inicializador lo ejecuta si están definidas las cuatro variables `MS_*_PASS`. No se deben utilizar las claves de desarrollo en AWS.

Resultados reales: en `ecoraee_ms`, puerto 18080 porque 8080 estaba ocupado, login 200, registro de dispositivo 201, solicitud/programación/recepción 201, transferencia 201; subida S3 200, registro de evidencia 201 y descarga S3 200 con bytes iguales. El evento `af071164-4bde-458e-be25-d586918a68ad` quedó publicado y procesado para el documento `cd69b43e-2ab8-4fb4-8c8b-b4688811bc61` con `request_id=flujo-ms-prueba-20261212`; las colas quedaron sin mensajes después de procesarlo. Un mensaje inválido de prueba pasó a DLQ tras tres recepciones (se redujo temporalmente el tiempo de visibilidad a 2 s para la prueba y se restauró a 30 s). La prueba de permisos confirmó que identidad no puede ejecutar `api.fn_transferir` e inventario sí; analítica y usuarios respondieron HTTP 200 en sus rutas consultadas. Se aplicó 24 dos veces sin error. El proyecto se bajó con `docker compose -f docker-compose.microservicios.yml -p ecoraee_ms down`, conservando sus volúmenes.

Verificaciones finales: `docker compose -f docker-compose.pruebas.yml run --rm pruebas` → **58 aprobadas**, 29 avisos de longitud de JWT de prueba; `... run --rm pruebas base` → **84 PASS**, salida 0; `cfn-lint` en contenedor sobre 06, 09 y 10 → salida 0. Antes de desplegar: provisionar secretos de dominio y grants, permitir acceso a RDS, configurar una acción para la alarma y probar el despliegue, el redrive y recuperación en AWS. Definir retención/limpieza del outbox y de IDs procesados y continuar reduciendo lecturas compartidas y capacidades MCP.
