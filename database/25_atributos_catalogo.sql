-- Datos y atributos de demostración; seguro repetir. Coordenadas aproximadas sintéticas, no direcciones reales.
ALTER TABLE cat.modelo_equipo ADD COLUMN IF NOT EXISTS pulgadas numeric(6,2), ADD COLUMN IF NOT EXISTS capacidad numeric(12,2), ADD COLUMN IF NOT EXISTS unidad_capacidad varchar(8);
ALTER TABLE org.centro ADD COLUMN IF NOT EXISTS latitud numeric(9,6), ADD COLUMN IF NOT EXISTS longitud numeric(9,6);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='modelo_atributos_25') THEN
  ALTER TABLE cat.modelo_equipo ADD CONSTRAINT modelo_atributos_25 CHECK ((pulgadas IS NULL OR pulgadas > 0) AND (capacidad IS NULL OR capacidad > 0) AND ((capacidad IS NULL AND unidad_capacidad IS NULL) OR (capacidad IS NOT NULL AND unidad_capacidad IN ('GB','W','L'))));
 END IF;
END $$;
UPDATE cat.modelo_equipo m SET pulgadas=CASE WHEN c.codigo IN ('PORTATIL','MONITOR','CELULAR','TABLET') THEN CASE c.codigo WHEN 'PORTATIL' THEN 15.6 WHEN 'MONITOR' THEN 24 WHEN 'CELULAR' THEN 6.2 ELSE 10 END ELSE NULL END,
 capacidad=CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO','CELULAR','TABLET','DISCO') THEN 256 WHEN c.codigo IN ('IMPRESORA','PEQ_ELECTRO') THEN 500 ELSE NULL END,
 unidad_capacidad=CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO','CELULAR','TABLET','DISCO') THEN 'GB' WHEN c.codigo IN ('IMPRESORA','PEQ_ELECTRO') THEN 'W' ELSE NULL END
FROM cat.categoria_raee c WHERE m.categoria_id=c.id AND m.creado_por IS NULL AND m.pulgadas IS NULL AND m.capacidad IS NULL;
-- Distribución aproximada de demostración, no ubicación operativa verificada.
UPDATE org.centro SET latitud=(ARRAY[-0.180653,-2.170998,-2.900128,-3.258611,0.351710])[1+(id%5)::int], longitud=(ARRAY[-78.467834,-79.922359,-79.005896,-79.955392,-78.122330])[1+(id%5)::int] WHERE latitud IS NULL AND longitud IS NULL;
DO $bloque$
DECLARE columnas text := '';
BEGIN
 IF EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='cat.modelo_equipo'::regclass AND attname='ram_gb' AND NOT attisdropped) THEN
  columnas := ', m.ram_gb, m.almacenamiento_gb, m.procesador, ma.serie_prefijo, ma.serie_longitud';
 END IF;
 EXECUTE $vista$CREATE OR REPLACE VIEW api.v1_modelo_equipo WITH (security_invoker = true) AS
SELECT m.uid, m.nombre, ma.codigo AS marca, ma.nombre AS marca_nombre, c.codigo AS categoria, c.nombre AS categoria_nombre, m.anio_lanzamiento, m.peso_kg, m.activo,
 m.creado_en, u.alias AS creado_por, m.editable_hasta, now() < m.editable_hasta AS editable,
 greatest(0, floor(extract(epoch FROM (m.editable_hasta - now()))))::bigint AS segundos_restantes, m.imagen_clave IS NOT NULL AS tiene_imagen,
 m.pulgadas, m.capacidad, m.unidad_capacidad$vista$ || columnas || $vista$
 FROM cat.modelo_equipo m JOIN cat.marca ma ON ma.id=m.marca_id JOIN cat.categoria_raee c ON c.id=m.categoria_id LEFT JOIN seg.usuario u ON u.id=m.creado_por$vista$;
END $bloque$;
CREATE OR REPLACE FUNCTION api.fn_atributos_modelo(p_uid uuid, p_pulgadas numeric, p_capacidad numeric, p_unidad text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE m cat.modelo_equipo;
BEGIN
 IF NOT (seg.fn_tiene_permiso(seg.fn_usuario_actual(),'CATALOGO.ADMINISTRAR') OR seg.fn_tiene_permiso(seg.fn_usuario_actual(),'RED.GESTIONAR')) THEN RAISE EXCEPTION 'Sin permiso para el catálogo' USING ERRCODE='EC403'; END IF;
 SELECT * INTO m FROM cat.modelo_equipo WHERE uid=p_uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Modelo no encontrado' USING ERRCODE='EC404'; END IF;
 IF now() >= m.editable_hasta THEN RAISE EXCEPTION 'Modelo bloqueado' USING ERRCODE='EC409'; END IF;
 IF (p_pulgadas IS NOT NULL AND p_pulgadas <= 0) OR (p_capacidad IS NOT NULL AND p_capacidad <= 0) OR ((p_capacidad IS NULL) <> (p_unidad IS NULL)) OR (p_unidad IS NOT NULL AND p_unidad NOT IN ('GB','W','L')) THEN RAISE EXCEPTION 'Atributos inválidos' USING ERRCODE='EC422'; END IF;
 UPDATE cat.modelo_equipo SET pulgadas=p_pulgadas, capacidad=p_capacidad, unidad_capacidad=p_unidad, actualizado_en=now() WHERE id=m.id;
END $$;
REVOKE ALL ON FUNCTION api.fn_atributos_modelo(uuid,numeric,numeric,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.fn_atributos_modelo(uuid,numeric,numeric,text) TO ecoraee_app;
CREATE OR REPLACE VIEW api.v1_centro_coordenadas WITH (security_invoker=true) AS SELECT codigo, nombre, latitud, longitud FROM org.centro WHERE latitud IS NOT NULL AND longitud IS NOT NULL;
GRANT SELECT ON api.v1_centro_coordenadas TO ecoraee_lectura;

CREATE OR REPLACE VIEW api.v1_recorrido_geografico WITH (security_invoker=true) AS
 SELECT o.codigo, row_number() OVER (PARTITION BY o.id ORDER BY h.ocurrido_en,h.id) AS paso,
 ce.codigo AS centro, ce.nombre, ce.latitud, ce.longitud
 FROM trz.historial_estado h JOIN trz.objeto_trazable o ON o.id=h.objeto_id
 LEFT JOIN ops.documento_operativo d ON d.id=h.documento_id LEFT JOIN org.centro ce ON ce.id=d.centro_id;
GRANT SELECT ON api.v1_recorrido_geografico TO ecoraee_lectura;
