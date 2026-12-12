#!/usr/bin/env bash
set -euo pipefail
# Uso: ./infrastructure/scripts/publicar_microservicios.sh REGION CUENTA PREFIJO TAG [SERVICIO]
region=${1:?region}; cuenta=${2:?cuenta}; prefijo=${3:?prefijo}; tag=${4:?tag}; solo=${5:-}
raiz=$(cd "$(dirname "$0")/../.." && pwd)
registro="$cuenta.dkr.ecr.$region.amazonaws.com"
aws ecr get-login-password --region "$region" | docker login --username AWS --password-stdin "$registro"
for servicio in identidad inventario trazabilidad analitica; do
  [ -z "$solo" ] || [ "$solo" = "$servicio" ] || continue
  imagen="$registro/$prefijo/ms-$servicio:$tag"
  docker build -f "$raiz/services/ms-$servicio/Dockerfile" -t "$imagen" "$raiz"
  docker push "$imagen"
  aws ecs update-service --region "$region" --cluster "$prefijo" --service "$prefijo-$servicio" --force-new-deployment >/dev/null
done
