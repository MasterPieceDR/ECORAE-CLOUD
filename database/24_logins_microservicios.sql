-- Logins por dominio y tablas de mensajería. Ejecutar con las cuatro variables psql.
-- No concede ecoraee_app: solo lecturas RLS compartidas y funciones por dominio.
SET client_min_messages = warning;
SELECT format('CREATE ROLE ecoraee_ms_identidad LOGIN PASSWORD %L', :'identidad_pass') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='ecoraee_ms_identidad') \gexec
ALTER ROLE ecoraee_ms_identidad PASSWORD :'identidad_pass';
GRANT CONNECT ON DATABASE ecoraee TO ecoraee_ms_identidad;
GRANT ecoraee_lectura TO ecoraee_ms_identidad;
ALTER ROLE ecoraee_ms_identidad SET statement_timeout = '15s';
SELECT format('CREATE ROLE ecoraee_ms_inventario LOGIN PASSWORD %L', :'inventario_pass') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='ecoraee_ms_inventario') \gexec
ALTER ROLE ecoraee_ms_inventario PASSWORD :'inventario_pass';
GRANT CONNECT ON DATABASE ecoraee TO ecoraee_ms_inventario;
GRANT ecoraee_lectura TO ecoraee_ms_inventario;
ALTER ROLE ecoraee_ms_inventario SET statement_timeout = '15s';
SELECT format('CREATE ROLE ecoraee_ms_trazabilidad LOGIN PASSWORD %L', :'trazabilidad_pass') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='ecoraee_ms_trazabilidad') \gexec
ALTER ROLE ecoraee_ms_trazabilidad PASSWORD :'trazabilidad_pass';
GRANT CONNECT ON DATABASE ecoraee TO ecoraee_ms_trazabilidad;
GRANT ecoraee_lectura TO ecoraee_ms_trazabilidad;
ALTER ROLE ecoraee_ms_trazabilidad SET statement_timeout = '15s';
SELECT format('CREATE ROLE ecoraee_ms_analitica LOGIN PASSWORD %L', :'analitica_pass') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='ecoraee_ms_analitica') \gexec
ALTER ROLE ecoraee_ms_analitica PASSWORD :'analitica_pass';
GRANT CONNECT ON DATABASE ecoraee TO ecoraee_ms_analitica;
GRANT ecoraee_lectura TO ecoraee_ms_analitica;
ALTER ROLE ecoraee_ms_analitica SET statement_timeout = '15s';
GRANT ecoraee_mcp TO ecoraee_ms_analitica;
DO $$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure AS firma FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
          WHERE n.nspname='api' AND p.proname = ANY(ARRAY['fn_asignar_rol','fn_auditoria','fn_autenticar_local','fn_bitacora_mcp','fn_cancelar_solicitud_rol','fn_enviar_codigo','fn_eventos_seguridad','fn_iniciar_contexto','fn_listar_usuarios','fn_login_pendiente','fn_objeto_en','fn_organizaciones_publicas','fn_perfil','fn_registrar_cuenta','fn_resolver_identidad','fn_resolver_solicitud_rol','fn_revocar_rol','fn_solicitar_rol','fn_solicitudes_rol','fn_verificar_correo']) LOOP
   EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO ecoraee_ms_identidad', f.firma);
 END LOOP;
END $$;
DO $$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure AS firma FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
          WHERE n.nspname='api' AND p.proname = ANY(ARRAY['fn_actualizar_dispositivo','fn_actualizar_modelo','fn_anular_objeto','fn_asignar_imagen_modelo','fn_catalogos','fn_cerrar_trazabilidad','fn_crear_lote','fn_crear_modelo','fn_desagrupar_lote','fn_evaluar','fn_iniciar_contexto','fn_linea_trazabilidad','fn_obtener_evidencia','fn_perfil','fn_preparar_imagen_modelo','fn_programar_recoleccion','fn_puede_corregir','fn_reabrir_modelo','fn_recibir','fn_recibir_transferencia','fn_registrar_dispositivo','fn_registrar_tratamiento','fn_resolver_identidad','fn_serie_disponible','fn_solicitar_recoleccion','fn_transferir']) LOOP
   EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO ecoraee_ms_inventario', f.firma);
 END LOOP;
END $$;
DO $$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure AS firma FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
          WHERE n.nspname='api' AND p.proname = ANY(ARRAY['fn_catalogos','fn_comentar','fn_iniciar_contexto','fn_media_contenido','fn_moderar_contenido','fn_obtener_evidencia','fn_perfil','fn_publicar_contenido','fn_reaccionar','fn_registrar_evidencia','fn_registrar_vista','fn_resolver_identidad','fn_verificar_base','fn_verificar_objeto']) LOOP
   EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO ecoraee_ms_trazabilidad', f.firma);
 END LOOP;
END $$;
DO $$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure AS firma FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
          WHERE n.nspname='api' AND p.proname = ANY(ARRAY['fn_ajustar_escenario_arista','fn_ajustar_escenario_nodo','fn_crear_escenario','fn_dataset_flujo','fn_eliminar_escenario','fn_iniciar_contexto','fn_perfil','fn_registrar_resultado_flujo','fn_resolver_identidad']) LOOP
   EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO ecoraee_ms_analitica', f.firma);
 END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION ind.fn_calcular_indicadores(date,date), ind.fn_generar_alertas() TO ecoraee_ms_analitica;
CREATE SCHEMA IF NOT EXISTS ms;
REVOKE ALL ON SCHEMA ms FROM PUBLIC;
CREATE TABLE IF NOT EXISTS ms.outbox (
  id uuid PRIMARY KEY, tipo text NOT NULL, datos jsonb NOT NULL, request_id text NOT NULL,
  creado_en timestamptz NOT NULL DEFAULT now(), publicado_en timestamptz
);
CREATE TABLE IF NOT EXISTS ms.evento_procesado (
  id uuid PRIMARY KEY, tipo text NOT NULL, documento text NOT NULL, request_id text NOT NULL,
  procesado_en timestamptz NOT NULL DEFAULT now()
);
GRANT USAGE ON SCHEMA ms TO ecoraee_ms_inventario, ecoraee_ms_trazabilidad;
GRANT SELECT, INSERT ON ms.outbox TO ecoraee_ms_inventario;
REVOKE UPDATE ON ms.outbox FROM ecoraee_ms_inventario;
GRANT UPDATE (publicado_en) ON ms.outbox TO ecoraee_ms_inventario;
GRANT SELECT, INSERT ON ms.evento_procesado TO ecoraee_ms_trazabilidad;
