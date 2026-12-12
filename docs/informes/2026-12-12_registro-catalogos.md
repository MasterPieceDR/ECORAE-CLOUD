# Registro y catálogos — 12 de diciembre de 2026

## Trabajo realizado

- Formulario de registro con categoría, marca y modelo encadenados, ilustración por tipo, peso con límites, año 2000–2026, opciones de RAM, disco y procesador cuando la categoría las contempla, generación de serie sintética y revisión previa. El código se asigna automáticamente.
- El servidor valida rangos y valores de atributos para registros que seleccionan modelo; la API y la base conservan el registro existente y los atributos como JSON.
- Se reutilizaron las ilustraciones originales de equipos que ya se muestran en inventario y catálogo. Se agregó un avatar ilustrado y `foto_url` en el perfil.
- Siete videos públicos consultados con oEmbed (HTTP 200), asociados a contenidos de demostración en la migración 27. Se reproducen con youtube-nocookie.com y se muestra la fuente.
- Migración 27 registrada en los scripts de inicialización y aplicada a la base local.

## Imágenes y atribuciones

| Recurso | Origen | Licencia o derechos |
| --- | --- | --- |
| Ilustraciones de producto | `frontend/src/shared/ui/EquipoIlustracion.jsx` (existente en el proyecto) | Ilustraciones propias del proyecto; no se usaron fotografías externas. |
| Avatar | `frontend/public/avatares/demo.svg` (creado para el proyecto) | Ilustración original del proyecto. |

## Videos y fuentes

Los videos son contenidos públicos de sus respectivos canales; la comprobación oEmbed confirma disponibilidad, no una licencia CC. Se enlazan y embeben desde YouTube, sin copiarlos al repositorio.

| Título | Canal | URL de origen |
| --- | --- | --- |
| DESMONTAJE MANUAL en el proceso de RECICLAJE DE RAEE ¦ ACS Recycling | ACS Recycling | https://www.youtube.com/watch?v=os-kU6qCSzQ |
| Anuncio RAEE Teletica | PROSICucr | https://www.youtube.com/watch?v=ldUNFv0oAw4 |
| RESIDUOS TECNOLÓGICOS QUE AFECTAN SALUD | De Película Magazine | https://www.youtube.com/watch?v=0L_xOckco90 |
| DERECHO A LA REPARACIÓN y lucha CONTRA EL GREENWASHING | Comisión Europea en España | https://www.youtube.com/watch?v=CMFu6hK8zws |
| Índice de reparabilidad | CECU Consumo | https://www.youtube.com/watch?v=8M6IpqE31R4 |
| La ECONOMÍA CIRCULAR ♻️ ¿QUÉ ES? ¿Cuáles son sus BENEFICIOS? | Ecovida Saludable | https://www.youtube.com/watch?v=o3Kx1H5S81Q |
| PRODUCTOS REACONDICIONADOS: ¿Qué son? ¿Valen la pena? | OpenTecno | https://www.youtube.com/watch?v=UQ1FkRlYhBI |

## Archivos tocados

- `frontend/src/features/objetos/RegistrarDialog.jsx`, `frontend/src/features/capacitacion/index.jsx`, `frontend/src/features/profile/index.jsx`.
- `frontend/public/productos/LICENCIAS.md`, `frontend/public/avatares/demo.svg`.
- `backend/app/rutas/objetos.py`, `backend/app/rutas/capacitacion.py`, `backend/tests/test_fase2.py`.
- `database/27_catalogos_registro.sql`, `database/docker-init.sh`, `database/aplicar_cambios.sql`, `database/rebuild.sh`, `database/cargar_demo.sh`, `infrastructure/scripts/migrar_base.sh`.

## Verificación

- `npm run lint`: correcto, con tres advertencias preexistentes en archivos fuera del alcance.
- `npm run build`: correcto; advertencia de Rolldown sobre la directiva de una dependencia.
- `docker compose exec -T db psql ... -f /database/27_catalogos_registro.sql`: correcto, siete filas actualizadas; repetición correcta.
- Suite base: 84 PASS y 0 fallos.
- Suite API: 63 pruebas aprobadas, 29 advertencias de longitud de clave JWT de pruebas. La primera ejecución falló por finales de línea CRLF en scripts; se corrigieron antes de repetirla.
- `docker compose up -d --build`: correcto en el último intento; los intentos anteriores coincidieron con operaciones concurrentes sobre los contenedores.

## Pendientes y limitaciones

- Falta la subida y persistencia de fotos de perfil en almacenamiento local/S3; `foto_url` solo contiene el avatar ilustrado predeterminado.
- El catálogo existente no tiene modelos para todas las categorías, por lo que esas categorías no permiten completar el formulario nuevo; faltan modelos y especificaciones persistidas por modelo.
- La serie usa una regla genérica, no patrones específicos por marca. No se comprueba disponibilidad antes de enviar; la base sigue rechazando duplicados.
- La validación nueva se aplica solo si se proporciona `modelo_uid`; clientes antiguos pueden usar el contrato previo, incluido un código suministrado por el cliente.
- Las opciones de especificaciones y rangos están en código, no en tablas de catálogo; faltan ampliación de cobertura y pruebas integrales de la interfaz y de la subida de fotos.
- Las imágenes son ilustraciones SVG por tipo existentes, no fotografías ni archivos individuales en `productos/`.
