# Datos sintéticos — 12 de diciembre de 2026

## Estado: implementación parcial

Se crearon `database/22_datos_sinteticos.sql`, `database/23_verificar_sinteticos.sql` y este informe. La carga es transaccional: si falla, revierte también las cuentas temporalmente activas. Usa el prefijo `SIN-`, semilla fija y secuencias deterministas para los valores de negocio; UUID, marcas de tiempo y números de documento los asigna la aplicación. Una segunda ejecución reconoce el lote inicial y no modifica la carga. Ante un prefijo parcialmente ocupado antes de la primera carga, falla sin sobrescribirlo. Las 40 cuentas terminan bloqueadas, en Cognito, sin `sub_externo` ni credencial. Durante la transacción se usan para las operaciones; ningún estado activo se confirma en la base.

Los dispositivos, lotes, solicitudes, recepciones, transferencias, evaluaciones, tratamientos y cierres se crean mediante funciones de negocio y mantienen activos los triggers y restricciones. Los archivos de evidencia son referencias ficticias: el script registra sus metadatos, no sube archivos a S3. Los centros adicionales tienen función de acopio y ubicación raíz; no están conectados al grafo. Los cinco recorridos completos usan las rutas existentes C1 → E1 → K1 y la matriz permitida RECICLABLE → RECICLAJE. Las diez recepciones rechazadas no ingresan inventario; treinta solicitudes quedan pendientes. Las fechas de los eventos corresponden a la ejecución.

Conteos reales de la base limpia con 01–05, 10, 13–20, 17b y 12, después de dos ejecuciones (contados por prefijo o por relación con objetos sintéticos):

| Tabla o conjunto | Cantidad |
|---|---:|
| Organizaciones generadoras | 40 |
| Usuarios | 40 |
| Centros | 10 |
| Modelos de equipo | 60 |
| Dispositivos | 2.000 |
| Lotes | 300 |
| Solicitudes | 300 |
| Recepciones | 270 |
| Evaluaciones | 5 |
| Transferencias | 2 |
| Tratamientos | 5 |
| Cierres | 5 |
| Historial de estado | 4.360 |
| Movimientos de inventario | 1.795 |
| Metadatos de evidencias | 282 |

Estados de los 2.300 objetos sintéticos, incluidos lotes: 5 CERRADO, 2.015 RECIBIDO y 280 REGISTRADO. Las consultas de verificación devolvieron cero dispositivos sin historial, cero destinos de evaluación no permitidos, cero cuentas inseguras y cero series sintéticas duplicadas. La comprobación de destinos solo cubre las cinco evaluaciones existentes.

## Pendiente para cumplir el objetivo

**La carga no cumple todavía el alcance completo solicitado.** Solo hay una semana PLATAFORMA, no 18 meses ni estacionalidad histórica; la vista mostró semana 2026-12-07 y 1.769 equipos, incluidos los datos demo. No se debe usar esta carga como historia suficiente para Holt. Las funciones usan `now()` y el historial tiene un trigger de inmutabilidad; no se retrofecharon eventos ni se desactivaron reglas. Hace falta diseñar y validar una carga histórica explícita y coherente con documentos, estados, movimientos y fechas.

Todos los usuarios sintéticos tienen rol GENERADOR; faltan roles variados. Hay solo cinco evaluaciones, tratamientos y cierres, dos transferencias, y no se generaron escenarios de red adicionales ni alertas o mediciones de indicadores específicas. Los 10 centros no están en la red. Las evidencias referencian objetos inexistentes en almacenamiento. La semilla fija no vuelve deterministas los UUID ni las fechas automáticas. La comprobación de idempotencia usa la presencia del primer lote como marcador y no repara borrados posteriores o modificaciones parciales. La carga exige que los usuarios demo operativos usados por las funciones estén activos y que haya capacidad disponible en las rutas existentes; en producción, si esas cuentas están bloqueadas, no debe ejecutarse sin adaptar el mecanismo de identidad de carga.

## Orden de ejecución y pruebas

Ejecutar opcionalmente como propietario, después de 01–20, 17b y 12, con usuarios demo operativos activos. Los archivos de inicialización están fuera del alcance autorizado y no se modificaron: registrar ahí el paso 22 después de 12 si se decide integrarlo. Ejecutar 23 después de 22. No se registró el script en `database/docker-init.sh`, `database/aplicar_cambios.sql` ni en los demás archivos excluidos.

En el proyecto Docker aislado `ecoraee_sint`, se reconstruyó una base independiente `sinteticos`, se cargaron los scripts indicados y se ejecutó dos veces el script 22 mediante `psql -v ON_ERROR_STOP=1`. La primera carga tardó **19,50 s** y la segunda **0,01 s**, ambas sin error; luego se ejecutó 23 y se obtuvieron los conteos anteriores. La base usa PostgreSQL 16 del servicio de pruebas. El comando de carga medido fue:

```sh
psql -U postgres -d sinteticos -v ON_ERROR_STOP=1 -q -f /tmp/22.sql
```

Se ejecutaron las suites solicitadas en su propio proyecto:

```sh
docker compose -p ecoraee_sint -f docker-compose.pruebas.yml run --rm pruebas base
docker compose -p ecoraee_sint -f docker-compose.pruebas.yml run --rm pruebas
```

Resultados observados: base **84 PASS, 0 FAIL**; API **51 passed, 29 warnings**, 29,66 s en la primera ejecución. Las suites recrean su propia base, por lo que estos resultados verifican regresiones del repositorio, no la ejecución de las suites sobre la base cargada con 22. La base `sinteticos` fue independiente de la base recreada por las suites.

Resumen: carga sintética transaccional e idempotente verificada para registro y recepción masivos y cinco ciclos completos; quedan pendientes la historia de 18 meses y el resto de los escenarios y volúmenes operativos descritos arriba.
