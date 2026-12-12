-- 29. Opciones de registro cuando la persona no conoce la categoría, la marca o el modelo.
-- Idempotente. La marca puede quedar vacía (marca_id NULL) y el modelo como texto libre
-- (trz.dispositivo.modelo_libre); ambos ya los admite api.fn_registrar_dispositivo.

-- 1. Categoría hoja para equipos que la persona no sabe clasificar. Un técnico la corrige en la evaluación.
INSERT INTO cat.categoria_raee (codigo, nombre, categoria_padre_id, peso_referencial_kg, vida_util_anios, contiene_almacenamiento, esquema_atributos)
SELECT 'OTRO', 'Otro equipo / no identificado', r.id, 1, NULL, false, '{}'::jsonb
FROM cat.categoria_raee r
WHERE r.codigo = 'RAEE'
ON CONFLICT (codigo) DO NOTHING;

-- 2. Coherencia marca–categoría en el catálogo de demostración: se ocultan combinaciones que no existen
--    en el mercado (por ejemplo, celulares Acer, Dell o HP). Se desactivan, no se borran, porque hay
--    equipos sintéticos ya registrados con esos modelos.
UPDATE cat.modelo_equipo me SET activo = false
FROM cat.marca ma, cat.categoria_raee c
WHERE me.marca_id = ma.id AND me.categoria_id = c.id AND me.activo
  AND (c.codigo, ma.codigo) IN (
    ('CELULAR', 'ACER'), ('CELULAR', 'DELL'), ('CELULAR', 'HP'),
    ('TABLET', 'DELL'), ('TABLET', 'HP'), ('TABLET', 'LG'),
    ('IMPRESORA', 'ACER'), ('IMPRESORA', 'DELL'), ('IMPRESORA', 'LENOVO'), ('IMPRESORA', 'LG'), ('IMPRESORA', 'SAMSUNG')
  );

-- 3. Código de trazabilidad único y global. Antes el siguiente número se calculaba con max() sobre la
--    vista que filtra por organización (RLS): un generador no veía los códigos de otras organizaciones y
--    podía chocar con ellos. Ahora un contador atómico por prefijo, que ve todos los objetos, entrega
--    el número; la restricción UNIQUE (ecosistema_id, codigo) sigue siendo la garantía final.
CREATE TABLE IF NOT EXISTS cat.contador_codigo (
  prefijo varchar(5) PRIMARY KEY CHECK (prefijo ~ '^[A-Z]{2,5}$'),
  ultimo  integer NOT NULL CHECK (ultimo >= 0)
);
REVOKE ALL ON cat.contador_codigo FROM PUBLIC;

CREATE OR REPLACE FUNCTION api.fn_siguiente_codigo(p_prefijo text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_max integer; v_n integer;
BEGIN
  IF p_prefijo IS NULL OR p_prefijo !~ '^[A-Z]{2,5}$' THEN
    RAISE EXCEPTION 'Prefijo de código inválido' USING ERRCODE = 'EC422';
  END IF;
  SELECT coalesce(max(substring(codigo from '\d+$')::integer), 1000) INTO v_max
    FROM trz.objeto_trazable WHERE codigo ~ ('^' || p_prefijo || '-\d+$');
  INSERT INTO cat.contador_codigo AS c (prefijo, ultimo) VALUES (p_prefijo, v_max + 1)
  ON CONFLICT (prefijo) DO UPDATE SET ultimo = greatest(c.ultimo, v_max) + 1
  RETURNING ultimo INTO v_n;
  RETURN p_prefijo || '-' || v_n;
END $$;
REVOKE ALL ON FUNCTION api.fn_siguiente_codigo(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.fn_siguiente_codigo(text) TO ecoraee_app, ecoraee_mcp;
