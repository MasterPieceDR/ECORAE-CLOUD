-- Referencias verificadas mediante oEmbed; no se redistribuyen los videos.
ALTER TABLE edu.contenido ADD COLUMN IF NOT EXISTS youtube_url text, ADD COLUMN IF NOT EXISTS youtube_titulo text, ADD COLUMN IF NOT EXISTS youtube_canal text;
UPDATE edu.contenido c SET titulo=v.titulo, descripcion='Video público de capacitación sobre RAEE y economía circular.', youtube_titulo=v.titulo, youtube_canal=v.canal, youtube_url=v.url
FROM (VALUES
  ('¿Qué son los RAEE?', 'DESMONTAJE MANUAL en el proceso de RECICLAJE DE RAEE | ACS Recycling', 'ACS Recycling', 'https://www.youtube.com/watch?v=os-kU6qCSzQ'),
  ('Reciclaje de electrónicos', 'Anuncio RAEE Teletica', 'PROSICucr', 'https://www.youtube.com/watch?v=ldUNFv0oAw4'),
  ('Reduce, reutiliza y recicla', 'RESIDUOS TECNOLÓGICOS QUE AFECTAN SALUD', 'De Película Magazine', 'https://www.youtube.com/watch?v=0L_xOckco90'),
  ('Borra tus datos antes de donar', 'DERECHO A LA REPARACIÓN y lucha CONTRA EL GREENWASHING', 'Comisión Europea en España', 'https://www.youtube.com/watch?v=CMFu6hK8zws'),
  ('Cómo se evalúa una placa', 'Índice de reparabilidad', 'CECU Consumo', 'https://www.youtube.com/watch?v=8M6IpqE31R4'),
  ('Cambia la pantalla de tu celular', 'La ECONOMÍA CIRCULAR ♻️ ¿QUÉ ES? ¿Cuáles son sus BENEFICIOS?', 'Ecovida Saludable', 'https://www.youtube.com/watch?v=o3Kx1H5S81Q'),
  ('Computadoras para escuelas', 'PRODUCTOS REACONDICIONADOS: ¿Qué son? ¿Valen la pena?', 'OpenTecno', 'https://www.youtube.com/watch?v=UQ1FkRlYhBI')) AS v(original,titulo,canal,url)
WHERE (c.titulo=v.original OR c.youtube_url=v.url) AND c.s3_clave IS NULL;
CREATE OR REPLACE FUNCTION api.fn_fuente_youtube(p_uid uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
 SELECT jsonb_build_object('url', youtube_url, 'titulo', youtube_titulo, 'canal', youtube_canal)
 FROM edu.contenido WHERE uid=p_uid AND ecosistema_id=seg.fn_ecosistema_actual()
 AND (estado='PUBLICADO' OR publicado_por=seg.fn_usuario_actual() OR edu.fn_puede_moderar())
$$;
REVOKE ALL ON FUNCTION api.fn_fuente_youtube(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.fn_fuente_youtube(uuid) TO ecoraee_lectura;

-- Avatar ilustrado para la respuesta del perfil.
CREATE OR REPLACE FUNCTION api.fn_perfil() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $$
  WITH RECURSIVE u AS (SELECT * FROM seg.usuario WHERE id = seg.fn_usuario_actual()),
  asig AS (SELECT ur.rol_id, ur.centro_id FROM seg.usuario_rol ur, u WHERE ur.usuario_id = u.id AND ur.vigencia @> now()),
  arbol AS (
    SELECT r.id, r.rol_padre_id, a.centro_id FROM seg.rol r JOIN asig a ON a.rol_id = r.id WHERE r.activo
    UNION
    SELECT p.id, p.rol_padre_id, h.centro_id FROM seg.rol p JOIN arbol h ON h.rol_padre_id = p.id WHERE p.activo)
  SELECT jsonb_build_object(
    'foto_url', '/avatares/demo.svg', 'uid', u.uid, 'alias', u.alias, 'ecosistema', u.ecosistema_id, 'mfa', u.mfa_habilitado,
    'proveedor', u.proveedor_identidad, 'desde', u.creado_en,
    'organizacion', (SELECT jsonb_build_object('uid', o.uid, 'codigo', o.codigo, 'nombre', o.nombre, 'sector', o.sector)
                       FROM org.organizacion o WHERE o.id = u.organizacion_id),
    'roles', coalesce((SELECT jsonb_agg(jsonb_build_object('codigo', r.codigo, 'nombre', r.nombre, 'centro', c.codigo) ORDER BY r.codigo)
                         FROM asig a JOIN seg.rol r ON r.id = a.rol_id LEFT JOIN org.centro c ON c.id = a.centro_id), '[]'),
    'roles_efectivos', coalesce((SELECT jsonb_agg(DISTINCT r.codigo) FROM arbol a JOIN seg.rol r ON r.id = a.id), '[]'),
    'permisos', coalesce((SELECT jsonb_agg(DISTINCT jsonb_build_object('codigo', p.codigo, 'centro', c.codigo))
                            FROM arbol a JOIN seg.rol_permiso rp ON rp.rol_id = a.id JOIN seg.permiso p ON p.id = rp.permiso_id
                            LEFT JOIN org.centro c ON c.id = a.centro_id), '[]'),
    'operativo', seg.fn_es_operativo(u.id))
  FROM u
$$;
