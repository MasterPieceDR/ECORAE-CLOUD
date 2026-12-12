\set ON_ERROR_STOP on
-- Lectura de la carga SIN-; valores de integridad esperados: cero.
WITH objetos AS (SELECT id,tipo_objeto FROM trz.objeto_trazable WHERE codigo LIKE 'SIN-%'),
docs AS (SELECT DISTINCT i.documento_id FROM ops.documento_item i JOIN objetos o ON o.id=i.objeto_id)
SELECT 'organizaciones' tabla,count(*) valor FROM org.organizacion WHERE codigo LIKE 'SIN-GEN-%'
UNION ALL SELECT 'usuarios',count(*) FROM seg.usuario WHERE correo LIKE 'sin.usuario.%@example.invalid'
UNION ALL SELECT 'centros',count(*) FROM org.centro WHERE codigo LIKE 'SIN-C-%'
UNION ALL SELECT 'modelos',count(*) FROM cat.modelo_equipo WHERE nombre LIKE 'SIN-MODELO-%'
UNION ALL SELECT 'dispositivos',count(*) FROM objetos WHERE tipo_objeto='DISPOSITIVO'
UNION ALL SELECT 'lotes',count(*) FROM objetos WHERE tipo_objeto='LOTE'
UNION ALL SELECT 'historial',count(*) FROM trz.historial_estado h JOIN objetos o ON o.id=h.objeto_id
UNION ALL SELECT 'solicitudes',count(*) FROM ops.solicitud_recoleccion s JOIN docs d ON d.documento_id=s.documento_id
UNION ALL SELECT 'recepciones',count(*) FROM ops.recepcion r JOIN docs d ON d.documento_id=r.documento_id
UNION ALL SELECT 'evaluaciones',count(*) FROM ops.evaluacion_tecnica e JOIN objetos o ON o.id=e.objeto_id
UNION ALL SELECT 'transferencias',count(*) FROM ops.transferencia t JOIN docs d ON d.documento_id=t.documento_id
UNION ALL SELECT 'evidencias',count(*) FROM evd.evidencia WHERE s3_clave LIKE 'sinteticos/%'
UNION ALL SELECT 'tratamientos',count(*) FROM ops.tratamiento t JOIN objetos o ON o.id=t.objeto_id
UNION ALL SELECT 'cierres',count(*) FROM ops.cierre_trazabilidad c JOIN objetos o ON o.id=c.objeto_id
UNION ALL SELECT 'movimientos',count(*) FROM inv.movimiento_inventario m JOIN objetos o ON o.id=m.objeto_id
ORDER BY tabla;
SELECT e.codigo estado,count(*) cantidad FROM trz.objeto_trazable o JOIN cat.estado_trazabilidad e ON e.id=o.estado_actual_id
 WHERE o.codigo LIKE 'SIN-%' GROUP BY e.codigo ORDER BY e.codigo;
SELECT 'dispositivos sin historial' comprobacion,count(*) errores FROM trz.objeto_trazable o
 WHERE o.codigo LIKE 'SIN-EQ-%' AND NOT EXISTS (SELECT 1 FROM trz.historial_estado h WHERE h.objeto_id=o.id)
UNION ALL SELECT 'destinos de evaluación no permitidos',count(*) FROM ops.evaluacion_tecnica e
 JOIN trz.objeto_trazable o ON o.id=e.objeto_id LEFT JOIN cat.clasificacion_destino_permitido p
 ON p.clasificacion_id=e.clasificacion_id AND p.tipo_destino_id=e.tipo_destino_sugerido_id
 WHERE o.codigo LIKE 'SIN-%' AND p.clasificacion_id IS NULL
UNION ALL SELECT 'usuarios inseguros',count(*) FROM seg.usuario WHERE correo LIKE 'sin.usuario.%@example.invalid'
 AND (estado<>'BLOQUEADO' OR proveedor_identidad<>'COGNITO' OR sub_externo IS NOT NULL OR hash_credencial IS NOT NULL)
UNION ALL SELECT 'series duplicadas',count(*) FROM (SELECT d.ecosistema_serie_id,d.numero_serie FROM trz.dispositivo d
 JOIN trz.objeto_trazable o ON o.id=d.objeto_id WHERE o.codigo LIKE 'SIN-EQ-%' GROUP BY 1,2 HAVING count(*)>1) x;
SELECT fuente,min(semana) primera_semana,max(semana) ultima_semana,count(DISTINCT semana) semanas,sum(equipos) equipos
 FROM api.v1_serie_recoleccion WHERE fuente='PLATAFORMA' GROUP BY fuente;

