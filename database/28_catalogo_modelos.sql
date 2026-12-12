-- Modelos y marcas ficticios para completar el catálogo de demostración.
ALTER TABLE cat.marca ADD COLUMN IF NOT EXISTS serie_prefijo varchar(12), ADD COLUMN IF NOT EXISTS serie_longitud smallint;
UPDATE cat.marca SET serie_prefijo = upper(regexp_replace(codigo::text, '[^A-Z0-9]', '', 'g')), serie_longitud = greatest(12, length(regexp_replace(codigo::text, '[^A-Z0-9]', '', 'g')) + 6) WHERE serie_prefijo IS NULL OR serie_longitud IS NULL;
INSERT INTO cat.marca (codigo,nombre,serie_prefijo,serie_longitud) VALUES ('NOVA','Nova','NOVA',12),('AURORA','Aurora','AUR',12),('VECTRA','Vectra','VEC',12) ON CONFLICT (codigo) DO NOTHING;
ALTER TABLE cat.modelo_equipo ADD COLUMN IF NOT EXISTS ram_gb integer, ADD COLUMN IF NOT EXISTS almacenamiento_gb integer, ADD COLUMN IF NOT EXISTS procesador text;
INSERT INTO cat.modelo_equipo (marca_id,categoria_id,nombre,anio_lanzamiento,peso_kg,pulgadas,capacidad,unidad_capacidad,ram_gb,almacenamiento_gb,procesador)
SELECT m.id,c.id,'Demo ' || c.codigo || ' ' || n,2022+n,coalesce(c.peso_referencial_kg,1),
 CASE c.codigo WHEN 'PORTATIL' THEN 15.6 WHEN 'MONITOR' THEN 24 WHEN 'CELULAR' THEN 6.2 WHEN 'TABLET' THEN 10 ELSE NULL END,
 CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO','CELULAR','TABLET','DISCO') THEN 256 ELSE NULL END,
 CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO','CELULAR','TABLET','DISCO') THEN 'GB' ELSE NULL END,
 CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO','CELULAR','TABLET') THEN 8 ELSE NULL END,
 CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO','CELULAR','TABLET','DISCO') THEN 256 ELSE NULL END,
 CASE WHEN c.codigo IN ('PORTATIL','ESCRITORIO') THEN 'Intel Core i5' WHEN c.codigo IN ('CELULAR','TABLET') THEN 'ARM' ELSE NULL END
FROM cat.categoria_raee c CROSS JOIN cat.marca m CROSS JOIN generate_series(1,2) n
WHERE c.activo AND NOT EXISTS (SELECT 1 FROM cat.categoria_raee h WHERE h.categoria_padre_id=c.id) AND m.codigo IN ('NOVA','AURORA','VECTRA')
ON CONFLICT (marca_id,nombre) DO NOTHING;
CREATE OR REPLACE VIEW api.v1_modelo_equipo WITH (security_invoker = true) AS
SELECT m.uid, m.nombre, ma.codigo AS marca, ma.nombre AS marca_nombre, c.codigo AS categoria, c.nombre AS categoria_nombre, m.anio_lanzamiento, m.peso_kg, m.activo,
 m.creado_en, u.alias AS creado_por, m.editable_hasta, now() < m.editable_hasta AS editable,
 greatest(0, floor(extract(epoch FROM (m.editable_hasta - now()))))::bigint AS segundos_restantes, m.imagen_clave IS NOT NULL AS tiene_imagen,
 m.pulgadas, m.capacidad, m.unidad_capacidad, m.ram_gb, m.almacenamiento_gb, m.procesador, ma.serie_prefijo, ma.serie_longitud
 FROM cat.modelo_equipo m JOIN cat.marca ma ON ma.id=m.marca_id JOIN cat.categoria_raee c ON c.id=m.categoria_id LEFT JOIN seg.usuario u ON u.id=m.creado_por;

ALTER TABLE seg.usuario ADD COLUMN IF NOT EXISTS foto_url text;
CREATE OR REPLACE FUNCTION api.fn_asignar_foto_perfil(p_valor text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF p_valor !~ '^(/avatares/avatar[1-6]\.svg|perfil/[0-9a-f-]+/[0-9]{4}/[0-9]{2}/[0-9a-f]{32}\.(jpg|png|webp))$' THEN RAISE EXCEPTION 'Foto inválida' USING ERRCODE='EC422'; END IF;
 UPDATE seg.usuario SET foto_url=p_valor WHERE id=seg.fn_usuario_actual();
END $$;
REVOKE ALL ON FUNCTION api.fn_asignar_foto_perfil(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.fn_asignar_foto_perfil(text) TO ecoraee_app;
DO $$ DECLARE definicion text; BEGIN
 SELECT pg_get_functiondef('api.fn_perfil()'::regprocedure) INTO definicion;
 definicion := replace(definicion, $cadena$'foto_url', '/avatares/demo.svg'$cadena$, $cadena$'foto_url', coalesce(u.foto_url, '/avatares/avatar1.svg')$cadena$);
 EXECUTE definicion;
END $$;
