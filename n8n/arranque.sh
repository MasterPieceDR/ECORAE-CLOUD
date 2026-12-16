#!/bin/sh
# Arranque de n8n en ECS: inicializa la clave de cifrado, importa credencial y flujo, lo publica y arranca.
set -eu
: "${N8N_ENCRYPTION_KEY:?Falta N8N_ENCRYPTION_KEY}"
node /importar/preparar.js
# n8n 3.x crea su clave de datos en el primer arranque; se levanta un momento para inicializarla.
n8n start >/tmp/primer-arranque.log 2>&1 &
pid=$!
i=0
# /healthz responde antes de que termine de crear la clave: se espera al final del arranque.
until grep -q "Editor is now accessible" /tmp/primer-arranque.log 2>/dev/null; do
  i=$((i + 1)); [ "$i" -gt 150 ] && { cat /tmp/primer-arranque.log; exit 1; }; sleep 1
done
kill "$pid"; wait "$pid" 2>/dev/null || true
n8n import:credentials --input=/tmp/credencial.json
n8n import:workflow --input=/tmp/flujo.json
rm -f /tmp/credencial.json /tmp/flujo.json /tmp/primer-arranque.log
unset GEMINI_API_KEY
n8n publish:workflow --id=botEcoraeeChispa1
exec n8n start
