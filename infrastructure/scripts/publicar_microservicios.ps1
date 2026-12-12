param([Parameter(Mandatory=$true)][string]$Region, [Parameter(Mandatory=$true)][string]$Cuenta, [Parameter(Mandatory=$true)][string]$Prefijo, [Parameter(Mandatory=$true)][string]$Tag, [string]$Servicio = "")
$ErrorActionPreference = "Stop"
$raiz = (Resolve-Path "$PSScriptRoot/../..").Path
$registro = "$Cuenta.dkr.ecr.$Region.amazonaws.com"
aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $registro
if ($LASTEXITCODE -ne 0) { throw "Error de login ECR" }
foreach ($nombre in @("identidad", "inventario", "trazabilidad", "analitica")) {
  if ($Servicio -and $Servicio -ne $nombre) { continue }
  $imagen = "$registro/$Prefijo/ms-${nombre}:$Tag"
  docker build -f "$raiz/services/ms-$nombre/Dockerfile" -t $imagen $raiz
  if ($LASTEXITCODE -ne 0) { throw "Error de build $nombre" }
  docker push $imagen
  if ($LASTEXITCODE -ne 0) { throw "Error de push $nombre" }
  aws ecs update-service --region $Region --cluster $Prefijo --service "$Prefijo-$nombre" --force-new-deployment | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Error de ECS $nombre" }
}
