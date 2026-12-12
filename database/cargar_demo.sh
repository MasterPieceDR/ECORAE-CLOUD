#!/bin/bash
# Base completa con datos de demostración: 01–05 + 10 + logins (11) + datos (12)
set -e
export PGHOST=${PGHOST:-/srv/pg} PGUSER=${PGUSER:-postgres}
cd "$(dirname "$0")"
ECORAEE_DEFERIR_28=1 ./rebuild.sh
psql -d ecoraee -q -v api_pass="${API_DB_PASS:?falta API_DB_PASS}" -v mcp_pass="${MCP_DB_PASS:?falta MCP_DB_PASS}" -f 11_logins_servicio.sql && echo "ok 11_logins_servicio.sql"
psql -d ecoraee -q -f 12_datos_demo.sql > /dev/null && echo "ok 12_datos_demo.sql"

psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 25_atributos_catalogo.sql

psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 27_catalogos_registro.sql

psql -v ON_ERROR_STOP=1 -q -1 -d ecoraee -f 28_catalogo_modelos.sql
psql -v ON_ERROR_STOP=1 -q -1 -d ecoraee -f 29_opciones_registro.sql
