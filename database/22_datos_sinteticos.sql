\set ON_ERROR_STOP on
-- Escenario sintético opcional. Ejecutar como propietario después de 01–20 y 12.
-- Una transacción evita dejar cuentas activas o cargas parciales ante errores.
BEGIN;
SELECT setseed(0.22122026);
DO $sinteticos$
DECLARE
 i integer; j integer; n integer; k integer; u uuid; lote uuid; solicitud uuid;
 equipos uuid[]; v_codigo text; categoria text; peso numeric; modelo uuid; evidencia uuid; traslado uuid; x uuid;
BEGIN
 IF EXISTS (SELECT 1 FROM trz.objeto_trazable WHERE codigo='SIN-LOT-0001') THEN
   RAISE NOTICE 'Escenario SIN ya cargado; no se modifica.'; RETURN;
 END IF;
 IF EXISTS (SELECT 1 FROM org.organizacion WHERE codigo LIKE 'SIN-%') OR EXISTS (SELECT 1 FROM trz.objeto_trazable WHERE codigo LIKE 'SIN-%') THEN
   RAISE EXCEPTION 'Prefijo SIN- ocupado parcialmente: no se sobreescribirán datos';
 END IF;
 INSERT INTO org.organizacion(ecosistema_id,codigo,nombre,tipo_persona,sector,canton,parroquia)
 SELECT e.id,'SIN-GEN-'||lpad(g::text,2,'0'),'Generador ficticio '||g,'JURIDICA',
  (ARRAY['PUBLICO','PRIVADO','ACADEMICO','COMUNITARIO'])[1+(g%4)],
  (ARRAY['Quito','Quito','Quito','Rumiñahui','Mejía'])[1+(g%5)],
  (ARRAY['Calderón','Carcelén','Quitumbe','Tumbaco','Pomasqui'])[1+(g%5)]
 FROM seg.ecosistema e CROSS JOIN generate_series(1,40) g WHERE e.codigo='RCM';
 INSERT INTO org.organizacion_actor(organizacion_id,tipo_actor_id)
 SELECT o.id,t.id FROM org.organizacion o CROSS JOIN cat.tipo_actor t WHERE o.codigo LIKE 'SIN-GEN-%' AND t.codigo='GENERADOR';
 INSERT INTO seg.usuario(ecosistema_id,organizacion_id,alias,correo,proveedor_identidad,estado)
 SELECT ecosistema_id,id,'sin.usuario.'||substring(codigo from 9),
  'sin.usuario.'||substring(codigo from 9)||'@example.invalid','COGNITO','ACTIVO'
 FROM org.organizacion WHERE codigo LIKE 'SIN-GEN-%';
 INSERT INTO seg.usuario_rol(usuario_id,rol_id,motivo)
 SELECT u.id,r.id,'Generador ficticio para demostración' FROM seg.usuario u CROSS JOIN seg.rol r
 WHERE u.correo LIKE 'sin.usuario.%@example.invalid' AND r.codigo='GENERADOR';
 INSERT INTO org.centro(organizacion_id,codigo,nombre,canton,parroquia)
 SELECT o.id,'SIN-C-'||lpad(g::text,2,'0'),'Centro ficticio '||g,'Quito',
 (ARRAY['Calderón','Carcelén','Quitumbe','Tumbaco','Pomasqui'])[1+(g%5)]
 FROM org.organizacion o CROSS JOIN generate_series(1,10) g WHERE o.codigo='RED-OPER';
 INSERT INTO org.centro_funcion SELECT c.id,t.id FROM org.centro c CROSS JOIN cat.tipo_centro t
 WHERE c.codigo LIKE 'SIN-C-%' AND t.codigo='ACOPIO';
 INSERT INTO org.ubicacion(centro_id,codigo,nombre,tipo)
 SELECT id,'RAIZ','Área principal ficticia','RAIZ' FROM org.centro WHERE codigo LIKE 'SIN-C-%';
 INSERT INTO cat.modelo_equipo(marca_id,categoria_id,nombre,anio_lanzamiento,peso_kg)
 SELECT m.id,c.id,'SIN-MODELO-'||lpad(g::text,2,'0'),2012+(g%13),
  CASE c.codigo WHEN 'PORTATIL' THEN 2.1 WHEN 'MONITOR' THEN 4.0 WHEN 'CELULAR' THEN 0.2 WHEN 'IMPRESORA' THEN 6.5 ELSE 0.5 END
 FROM generate_series(1,60) g
 JOIN cat.marca m ON m.codigo=(ARRAY['DELL','HP','LENOVO','SAMSUNG','ACER','LG'])[1+(g%6)]
 JOIN cat.categoria_raee c ON c.codigo=(ARRAY['PORTATIL','MONITOR','CELULAR','IMPRESORA','TABLET'])[1+(g%5)];
 k:=0;
 FOR i IN 1..300 LOOP
   SELECT s.uid INTO u FROM seg.usuario s JOIN org.organizacion o ON o.id=s.organizacion_id
    WHERE o.codigo='SIN-GEN-'||lpad((1+((i-1)%40))::text,2,'0');
   PERFORM api.fn_iniciar_contexto(u,'BATCH');
   equipos:=ARRAY[]::uuid[]; n:=CASE WHEN i<=200 THEN 7 ELSE 6 END;
   FOR j IN 1..n LOOP
     k:=k+1;
     SELECT c.codigo,m.peso_kg,m.uid INTO categoria,peso,modelo FROM cat.modelo_equipo m
      JOIN cat.categoria_raee c ON c.id=m.categoria_id WHERE m.nombre='SIN-MODELO-'||lpad((1+((k-1)%60))::text,2,'0');
     v_codigo:='SIN-EQ-'||lpad(k::text,5,'0');
     equipos:=array_append(equipos,api.fn_registrar_dispositivo(v_codigo,categoria,peso,false,NULL,NULL,
       'SIN-SERIE-'||lpad(k::text,5,'0'),2012+(k%13),
       '{"ram_gb":8,"almacenamiento_gb":256,"pulgadas":22,"quimica":"Ion de litio"}'::jsonb,NULL,NULL,modelo));
   END LOOP;
   lote:=api.fn_crear_lote('SIN-LOT-'||lpad(i::text,4,'0'),'RECEPCION',equipos,'Lote ficticio');
   solicitud:=api.fn_solicitar_recoleccion(ARRAY[lote],'C1','ENTREGA_DIRECTA',current_date,'Sector ficticio');
   IF i<=270 THEN
     PERFORM api.fn_iniciar_contexto('00000000-0000-4000-8000-000000000003','BATCH');
     evidencia:=api.fn_registrar_evidencia('ACTA_RECEPCION','ecoraee-evidencias',
       'sinteticos/recepcion-'||lpad(i::text,4,'0')||'.pdf',encode(digest('SIN-RECEPCION-'||i,'sha256'),'hex'),
       'application/pdf',1000,true,NULL);
     PERFORM api.fn_recibir(ARRAY[lote],'C1','EST-01',ARRAY[evidencia],
       CASE WHEN i<=260 THEN 'CONFORME' ELSE 'RECHAZADA' END,solicitud);
   END IF;
 END LOOP;
 -- Un recorrido completo, limitado por las capacidades reales de la red semilla.
 SELECT array_agg(uid) INTO equipos FROM (
   SELECT o.uid FROM trz.objeto_trazable o JOIN trz.dispositivo d ON d.objeto_id=o.id
   JOIN cat.categoria_raee c ON c.id=d.categoria_id
   WHERE o.codigo LIKE 'SIN-EQ-%' AND c.codigo='MONITOR' ORDER BY o.codigo LIMIT 5
 ) q;
 PERFORM api.fn_iniciar_contexto('00000000-0000-4000-8000-000000000009','BATCH');
 traslado:=api.fn_transferir(equipos,'C1','E1','LAB',NULL,'Vehículo ficticio');
 PERFORM api.fn_iniciar_contexto('00000000-0000-4000-8000-000000000005','BATCH');
 evidencia:=api.fn_registrar_evidencia('GUIA_REMISION','ecoraee-evidencias','sinteticos/guia-e1.pdf',encode(digest('SIN-GUIA-E1','sha256'),'hex'),'application/pdf',1000,true,NULL);
 PERFORM api.fn_recibir_transferencia(traslado,ARRAY[evidencia]);
 PERFORM api.fn_iniciar_contexto('00000000-0000-4000-8000-000000000006','BATCH');
 FOREACH x IN ARRAY equipos LOOP
   PERFORM api.fn_evaluar(x,'RECICLABLE','RECICLAJE',false,'[{"criterio":"ENCIENDE","valor":false,"cumple":false},{"criterio":"DANO_FISICO","valor":true,"cumple":false}]','COMPLETA',false,35);
 END LOOP;
 PERFORM api.fn_iniciar_contexto('00000000-0000-4000-8000-000000000009','BATCH');
 traslado:=api.fn_transferir(equipos,'E1','K1','PATIO',NULL,'Vehículo ficticio');
 PERFORM api.fn_iniciar_contexto('00000000-0000-4000-8000-000000000011','BATCH');
 evidencia:=api.fn_registrar_evidencia('GUIA_REMISION','ecoraee-evidencias','sinteticos/guia-k1.pdf',encode(digest('SIN-GUIA-K1','sha256'),'hex'),'application/pdf',1000,true,NULL);
 PERFORM api.fn_recibir_transferencia(traslado,ARRAY[evidencia]);
 FOREACH x IN ARRAY equipos LOOP
   evidencia:=api.fn_registrar_evidencia('CERTIFICADO_TRATAMIENTO','ecoraee-evidencias','sinteticos/tratamiento-'||x||'.pdf',encode(digest('SIN-TRATAMIENTO-'||x,'sha256'),'hex'),'application/pdf',1000,true,NULL);
   PERFORM api.fn_registrar_tratamiento(x,'DESENSAMBLE_RECICLAJE','EXITOSO',ARRAY[evidencia],'[]');
   evidencia:=api.fn_registrar_evidencia('CERTIFICADO_TRATAMIENTO','ecoraee-evidencias','sinteticos/cierre-'||x||'.pdf',encode(digest('SIN-CIERRE-'||x,'sha256'),'hex'),'application/pdf',1000,true,NULL);
   PERFORM api.fn_cerrar_trazabilidad(x,now(),ARRAY[evidencia],'Destino ficticio');
 END LOOP;
 UPDATE seg.usuario SET estado='BLOQUEADO',proveedor_identidad='COGNITO',sub_externo=NULL,hash_credencial=NULL
 WHERE correo LIKE 'sin.usuario.%@example.invalid';
END
$sinteticos$;
COMMIT;


