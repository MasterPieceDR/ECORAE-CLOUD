#!/bin/bash
# InicializaciÃ³n de PostgreSQL en Docker (se ejecuta una sola vez, con el volumen vacÃ­o).
# Orden: 01â€“05 base final Â· 10 integraciÃ³n Â· 11 logins de servicio Â· 12 datos de demostraciÃ³n (si DEMO=true)
set -e
cd "${DB_SCRIPTS:-/database}"
for f in 01_estructura.sql 02_logica.sql 03_api_mcp.sql 04_seguridad_indices_diccionario.sql 05_semillas.sql; do
  psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f "$f"; echo "ok $f"
done
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 10_integracion.sql && echo "ok 10_integracion.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 13_mejoras.sql && echo "ok 13_mejoras.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 14_dispositivos.sql && echo "ok 14_dispositivos.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 15_verificacion.sql && echo "ok 15_verificacion.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 16_rendimiento.sql && echo "ok 16_rendimiento.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 17_catalogo_serie_imagenes.sql && echo "ok 17_catalogo_serie_imagenes.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 17b_api_catalogo.sql && echo "ok 17b_api_catalogo.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 18_historial_recoleccion.sql && echo "ok 18_historial_recoleccion.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 19_produccion.sql && echo "ok 19_produccion.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 20_verificacion_correo.sql && echo "ok 20_verificacion_correo.sql"
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 21_referencia_raee.sql && echo "ok 21_referencia_raee.sql"
psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v api_pass="$API_DB_PASS" -v mcp_pass="$MCP_DB_PASS" -f 11_logins_servicio.sql && echo "ok 11_logins_servicio.sql"
if [ "${DEMO:-true}" = "true" ]; then
  psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 12_datos_demo.sql > /dev/null && echo "ok 12_datos_demo.sql"
fi

if [ "${DEMO:-true}" != "true" ]; then
  psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT seg.fn_bloquear_cuentas_sinteticas()"
fi

if [ -n "${MS_IDENTIDAD_PASS:-}" ] && [ -n "${MS_INVENTARIO_PASS:-}" ] && [ -n "${MS_TRAZABILIDAD_PASS:-}" ] && [ -n "${MS_ANALITICA_PASS:-}" ]; then
  psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v identidad_pass="$MS_IDENTIDAD_PASS" -v inventario_pass="$MS_INVENTARIO_PASS" -v trazabilidad_pass="$MS_TRAZABILIDAD_PASS" -v analitica_pass="$MS_ANALITICA_PASS" -f 24_logins_microservicios.sql
fi

psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 25_atributos_catalogo.sql && echo "ok 25_atributos_catalogo.sql"

psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 27_catalogos_registro.sql

psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 28_catalogo_modelos.sql
psql -v ON_ERROR_STOP=1 -q -1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f 29_opciones_registro.sql
