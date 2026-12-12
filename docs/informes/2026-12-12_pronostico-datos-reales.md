# Pronóstico con datos reales de RAEE — 2026-12-12

## Archivos y decisiones

- `database/datos/weee_uk_trimestral.csv`: datos proporcionados; 497 filas efectivas, 15 categorías y 35 trimestres completos para cada categoría mapeada.
- `database/21_referencia_raee.sql`, `database/docker-init.sh`, `database/rebuild.sh`, `database/aplicar_cambios.sql`, `infrastructure/scripts/migrar_base.sh`: carga idempotente, vista de lectura y aplicación en instalaciones nuevas y existentes. Para actualizar el contenedor existente se puede ejecutar `actualizar_ecoraee.bat` o el comando documentado en `database/aplicar_cambios.sql`.
- `backend/app/prediccion.py`, `backend/app/rutas/prediccion.py`: selección por dos cortes móviles, pronósticos y nueva ruta con permisos y fallo aislado. Se conserva la función Holt semanal.
- `frontend/src/shared/api/index.js`, `frontend/src/features/dashboard/index.jsx`: cliente y tarjeta con filtros, gráfico, banda, comparación y procedencia.
- `backend/tests/test_prediccion.py`, `backend/tests/test_fase2.py`: selección, bandas, permisos y respuesta real de la API.
- `docs/adr/ADR-018.md`: decisión y limitaciones.

La fuente es [Environment Agency, WEEE collected in the UK](https://www.gov.uk/government/statistical-data-sets/waste-electrical-and-electronic-equipment-weee-in-the-uk), RAEE doméstico, «Total separately collected», Open Government Licence v3.0. No se alteraron ni escalaron valores. Ecuador no publica series abiertas comparables; la referencia británica no representa recolección ecuatoriana. TODAS suma solo UK 2, 3 y 11.

## MAPE obtenido (%)

| Serie | Estacional ingenuo | Holt | Holt-Winters amortiguado | Elegido |
|---|---:|---:|---:|---|
| TIC | 4,71 | 12,38 | 4,25 | Holt-Winters amortiguado |
| MONITOR | 3,39 | 8,77 | 4,58 | Estacional ingenuo |
| PEQ_ELECTRO | 5,22 | 12,22 | 9,29 | Estacional ingenuo |
| TODAS | 3,59 | 12,53 | 4,32 | Estacional ingenuo |

Los errores son el promedio de ocho errores porcentuales en los dos cortes. Los resultados de Holt y Holt-Winters difieren de los valores de referencia de statsmodels: se reutiliza el ajuste Holt existente, que optimiza sobre una validación interna, y Holt-Winters utiliza inicialización y rejilla propias. La banda es aproximada y no implica cobertura garantizada.

## Verificación

- `docker compose -f docker-compose.pruebas.yml run --rm pruebas`: 51 pruebas aprobadas; 29 advertencias de longitud de clave JWT en el entorno de pruebas.
- `docker compose -f docker-compose.pruebas.yml run --rm pruebas base`: 84 pruebas aprobadas, cero fallos. Un primer intento simultáneo con la suite de API chocó al crear el mismo contenedor; la ejecución secuencial anterior terminó correctamente.
- `npm ci` y `npm run build` en `frontend`: instalación y compilación correctas; npm informó una vulnerabilidad moderada en las dependencias, sin ejecutar cambios automáticos de versiones.
- Aplicación directa de `21_referencia_raee.sql` dos veces sobre la base de pruebas: correcta; la vista contiene 497 filas tras repetirla.
