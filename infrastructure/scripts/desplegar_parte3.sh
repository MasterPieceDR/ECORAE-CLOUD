#!/usr/bin/env bash
# Parte III (microservicios): despliega ECR + ECS Fargate + API Gateway + OIDC de GitHub sobre las pilas
# 01-08 que ya existen, y cambia CloudFront para que /api/* vaya a API Gateway.
#
# Uso:
#   AWS_PROFILE=ceriosto ./infrastructure/scripts/desplegar_parte3.sh            # PLAN: solo lee y muestra
#   AWS_PROFILE=ceriosto ./infrastructure/scripts/desplegar_parte3.sh --aplicar  # crea recursos (tienen costo)
#   AWS_PROFILE=ceriosto ./infrastructure/scripts/desplegar_parte3.sh --sql      # logins de BD (requiere túnel)
#
# Variables opcionales: AWS_REGION (us-east-2), PREFIJO (ecoraee-prod), ROL_DESPLIEGUE (ARN para --role-arn).
# Nunca imprime contraseñas: las claves de BD se generan aquí y quedan solo en Secrets Manager.
set -euo pipefail
modo=${1:---plan}
export AWS_REGION=${AWS_REGION:-us-east-2} AWS_PAGER=""
prefijo=${PREFIJO:-ecoraee-prod}
raiz=$(cd "$(dirname "$0")/../.." && pwd)
cf="$raiz/infrastructure/cloudformation"
servicios=(identidad inventario trazabilidad analitica)
rol=(); [[ -n ${ROL_DESPLIEGUE:-} ]] && rol=(--role-arn "$ROL_DESPLIEGUE")

for c in aws jq docker git; do command -v "$c" >/dev/null || { echo "Falta $c" >&2; exit 1; }; done
salida() { aws cloudformation describe-stacks --stack-name "$prefijo-$1" --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text; }
recurso() { aws cloudformation describe-stack-resource --stack-name "$prefijo-$1" --logical-resource-id "$2" --query StackResourceDetail.PhysicalResourceId --output text; }

cuenta=$(aws sts get-caller-identity --query Account --output text)
echo "Cuenta ...${cuenta: -4} · región $AWS_REGION · prefijo $prefijo · modo $modo"
[[ $AWS_REGION == us-east-2 ]] || { echo "Este proyecto se despliega en us-east-2" >&2; exit 1; }

vpc=$(salida red VPC); pub1=$(salida red Publica1); pub2=$(salida red Publica2)
dbsg=$(salida seguridad DBSG); dbhost=$(salida datos DBHost); jwt=$(salida datos JwtSecret); master=$(salida datos MasterSecret)
bfront=$(salida almacenamiento BucketFrontend); bevid=$(salida almacenamiento BucketEvidencias); bcont=$(salida almacenamiento BucketContenidos)
dist=$(salida cdn DistributionId); dominio=$(salida cdn Domain)
origen=$(recurso computo OriginSecret)
correo=$(aws cloudformation describe-stacks --stack-name "$prefijo-computo" --query "Stacks[0].Parameters[?ParameterKey=='CorreoRemitente'].ParameterValue" --output text)
[[ -n $correo && $correo != None ]] || correo="no-reply@ecoraee.invalid"
tag=$(git -C "$raiz" rev-parse --short=12 HEAD)
cat <<EOF
VPC $vpc · subredes públicas $pub1,$pub2 · SG de RDS $dbsg
RDS $dbhost · buckets $bfront / $bevid / $bcont
CloudFront $dist (https://$dominio) · imagen :$tag
EOF

if [[ $modo == --sql ]]; then
  # Crea los cuatro logins de microservicio en RDS (database/24_logins_microservicios.sql).
  # Requiere un túnel privado (Session Manager) en PGHOST/PGPORT y la CA de RDS en PGSSLROOTCERT.
  : "${PGHOST:?Abra el túnel de Session Manager y exporte PGHOST/PGPORT}" "${PGSSLROOTCERT:?Indique el CA bundle de RDS}"
  m=$(aws secretsmanager get-secret-value --secret-id "$master" --query SecretString --output text)
  PGUSER=$(jq -r .username <<<"$m"); PGPASSWORD=$(jq -r .password <<<"$m")
  export PGUSER PGPASSWORD PGDATABASE=ecoraee PGSSLMODE=verify-full
  unset m
  args=()
  for s in "${servicios[@]}"; do
    clave=$(aws secretsmanager get-secret-value --secret-id "$prefijo/ms-$s/db" --query SecretString --output text | jq -r .password)
    args+=(-v "${s}_pass=$clave")
  done
  psql -v ON_ERROR_STOP=1 "${args[@]}" -f "$raiz/database/24_logins_microservicios.sql"
  echo "Logins de microservicio creados o actualizados."; exit 0
fi

if [[ $modo != --aplicar ]]; then
  cat <<'EOF'

PLAN (no se creó nada). Con --aplicar se hará, en este orden:
  1. Cuatro secretos <prefijo>/ms-<servicio>/db con clave aleatoria (Secrets Manager, ~USD 0,40 c/u al mes).
  2. Pila 09-ecr: cuatro repositorios privados con escaneo al subir y retención de 10 imágenes.
  3. Construir y subir las cuatro imágenes con la etiqueta del commit.
  4. Pila 10-ecs: cluster Fargate, 4 servicios con autoescalado, Cloud Map, VPC Link, API Gateway HTTP,
     SNS + SQS (con DLQ) y permiso 5432 en RDS solo desde las tareas.
  5. Pila 11-github-oidc: rol para GitHub Actions sin claves permanentes.
  6. Pila 06-cdn: /api/* pasa de la EC2 a API Gateway.
Antes del paso 4 hay que correr --sql (con el túnel abierto) para crear los logins en RDS.
Costo estimado adicional: ~USD 51/mes (Fargate + IPv4 públicas). Ver docs/aws/costos.md.
EOF
  exit 0
fi

echo "== 1. Secretos de base por microservicio"
for s in "${servicios[@]}"; do
  nombre="$prefijo/ms-$s/db"
  if aws secretsmanager describe-secret --secret-id "$nombre" >/dev/null 2>&1; then echo "  $nombre ya existe"; continue; fi
  clave=$(openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | head -c 32)
  json=$(jq -cn --arg h "$dbhost" --arg u "ecoraee_ms_$s" --arg p "$clave" '{host:$h,port:5432,dbname:"ecoraee",username:$u,password:$p}')
  aws secretsmanager create-secret --name "$nombre" --description "Login PostgreSQL del microservicio $s" \
    --secret-string "$json" --tags Key=Proyecto,Value=EcoRAEE Key=Prefijo,Value="$prefijo" >/dev/null
  unset clave json; echo "  $nombre creado"
done
arn() { aws secretsmanager describe-secret --secret-id "$prefijo/ms-$1/db" --query ARN --output text; }

echo "== 2. ECR"
aws cloudformation deploy "${rol[@]}" --stack-name "$prefijo-ecr" --template-file "$cf/09-ecr.yaml" \
  --parameter-overrides Prefijo="$prefijo" --tags Proyecto=EcoRAEE --no-fail-on-empty-changeset

echo "== 3. Imágenes"
registro="$cuenta.dkr.ecr.$AWS_REGION.amazonaws.com"
aws ecr get-login-password | docker login --username AWS --password-stdin "$registro"
mkdir -p "$raiz/backend/wheels"
for s in "${servicios[@]}"; do
  img="$registro/$prefijo/ms-$s"
  docker build --pull --provenance=false --sbom=false -f "$raiz/services/ms-$s/Dockerfile" -t "$img:$tag" -t "$img:latest" "$raiz"
  docker push "$img:$tag"; docker push "$img:latest"
done

[[ ${SOLO_PREPARAR:-} == 1 ]] && { echo "Preparado: secretos, ECR e imagenes. Falta --sql y luego --aplicar."; exit 0; }
echo "== 4. ECS + API Gateway"
# CloudFormation acepta hasta 51 200 bytes en línea: se envía la plantilla JSON compactada.
ecs_min=$(mktemp --suffix=.json); python -c "import json,sys;json.dump(json.load(open(sys.argv[1],encoding='utf-8')),open(sys.argv[2],'w',encoding='utf-8'),separators=(',',':'),ensure_ascii=False)" "$cf/10-ecs.yaml" "$ecs_min"
aws cloudformation deploy "${rol[@]}" --stack-name "$prefijo-ecs" --template-file "$ecs_min" \
  --capabilities CAPABILITY_IAM --tags Proyecto=EcoRAEE --no-fail-on-empty-changeset --parameter-overrides \
  Prefijo="$prefijo" VpcId="$vpc" Subredes="$pub1,$pub2" SecretoJWT="$jwt" SecretoOrigen="$origen" \
  BucketEvidencias="$bevid" BucketContenidos="$bcont" TagImagen="$tag" OrigenCORS="https://$dominio" CorreoRemitente="$correo" \
  GrupoSeguridadBD="$dbsg" SecretoBDIdentidad="$(arn identidad)" SecretoBDInventario="$(arn inventario)" \
  SecretoBDTrazabilidad="$(arn trazabilidad)" SecretoBDAnalitica="$(arn analitica)"
ecs() { salida ecs "$1"; }
[[ ${SOLO_ECS:-} == 1 ]] && { echo "ECS creado; tráfico de CloudFront sin modificar."; exit 0; }

echo "== 5. OIDC de GitHub"
proveedor=$(aws iam list-open-id-connect-providers --query "OpenIDConnectProviderList[?ends_with(Arn,'token.actions.githubusercontent.com')].Arn" --output text)
aws cloudformation deploy "${rol[@]}" --stack-name "$prefijo-github" --template-file "$cf/11-github-oidc.yaml" \
  --capabilities CAPABILITY_NAMED_IAM --tags Proyecto=EcoRAEE --no-fail-on-empty-changeset --parameter-overrides \
  Prefijo="$prefijo" ProveedorExistenteArn="$proveedor" BucketFrontend="$bfront" DistribucionId="$dist" \
  RolEjecucionArn="$(ecs RolEjecucionArn)" RolIdentidadArn="$(ecs RolIdentidadArn)" RolInventarioArn="$(ecs RolInventarioArn)" \
  RolTrazabilidadArn="$(ecs RolTrazabilidadArn)" RolAnaliticaArn="$(ecs RolAnaliticaArn)"

echo "== 6. CloudFront: /api/* → API Gateway"
aws cloudformation deploy "${rol[@]}" --stack-name "$prefijo-cdn" --template-file "$cf/06-cdn.yaml" \
  --tags Proyecto=EcoRAEE --no-fail-on-empty-changeset --parameter-overrides PublicDnsName="$(ecs ApiDomain)" ApiHttps=true

for s in "${servicios[@]}"; do
  curl -fsS --retry 6 --retry-delay 10 --retry-all-errors "https://$dominio/api/v1/$s/salud" >/dev/null && echo "  $s OK"
done
cat <<EOF

Listo. Variables para GitHub → Settings → Environments → produccion:
  AWS_ROLE_ARN=$(salida github RolGitHubArn)
  AWS_PREFIJO=$prefijo
  BUCKET_FRONTEND=$bfront
  CLOUDFRONT_DISTRIBUTION_ID=$dist
  URL_PUBLICA=https://$dominio
  VITE_API_URL=/api/v1
La EC2 del monolito ya no recibe /api/*: puede detenerse para ahorrar (no borrar sin confirmarlo).
EOF
