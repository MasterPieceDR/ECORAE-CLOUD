#!/bin/bash
# Recrea la base completa de la plataforma: 01â€“05 (base final) + 10 (integraciÃ³n) [+ 12 datos demo]
set -e
export PGHOST=${PGHOST:-/srv/pg} PGUSER=${PGUSER:-postgres}
cd "$(dirname "$0")"
./run.sh
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 10_integracion.sql && echo "ok 10_integracion.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 13_mejoras.sql && echo "ok 13_mejoras.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 14_dispositivos.sql && echo "ok 14_dispositivos.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 15_verificacion.sql && echo "ok 15_verificacion.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 16_rendimiento.sql && echo "ok 16_rendimiento.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 17_catalogo_serie_imagenes.sql && echo "ok 17_catalogo_serie_imagenes.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 17b_api_catalogo.sql && echo "ok 17b_api_catalogo.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 18_historial_recoleccion.sql && echo "ok 18_historial_recoleccion.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 19_produccion.sql && echo "ok 19_produccion.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 20_verificacion_correo.sql && echo "ok 20_verificacion_correo.sql"
psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 21_referencia_raee.sql && echo "ok 21_referencia_raee.sql"

psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 25_atributos_catalogo.sql && echo "ok 25_atributos_catalogo.sql"

psql -d ecoraee -v ON_ERROR_STOP=1 -q -1 -f 27_catalogos_registro.sql

if [ "${ECORAEE_DEFERIR_28:-0}" != "1" ]; then psql -v ON_ERROR_STOP=1 -q -1 -d ecoraee -f 28_catalogo_modelos.sql; fi
if [ "${ECORAEE_DEFERIR_28:-0}" != "1" ]; then psql -v ON_ERROR_STOP=1 -q -1 -d ecoraee -f 29_opciones_registro.sql; fi
