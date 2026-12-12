# Gráficos, pronóstico y red logística — 12 de diciembre de 2026

## Cambios

- El tablero presenta estados y clasificaciones mediante barras descendentes, sin categorías vacías y con valores y porcentajes. Añade una lectura textual, mantiene filtros por estado y sustituye los dos gráficos de pronóstico por un enlace resumen.
- `/app/prediccion`, bajo la protección de sesión y los permisos de consulta existentes, reúne la referencia trimestral y la proyección semanal. Explica la fuente, el periodo observado, las categorías mapeadas, el intervalo aproximado, el MAPE, los dos cortes temporales y las limitaciones. Incluye una tabla accesible de la referencia y de las estimaciones.
- La red explica flujo máximo y corte mínimo. Los nodos sin capacidad propia muestran formularios para sus rutas conectadas. El nuevo escenario ofrece plantillas, código automático y vista previa: los ajustes propuestos son indicaciones para aplicar manualmente tras crear el borrador, no cambios ejecutados automáticamente.
- Se añadió una prueba de referencia para la transición de año y el rechazo de una serie incompleta. No se modificó el algoritmo ni se creó una migración.

## Archivos

`frontend/src/features/dashboard/index.jsx`, `frontend/src/features/prediccion/index.jsx`, `frontend/src/features/red/FlowEditor.jsx`, `frontend/src/features/red/index.jsx`, `frontend/src/app/App.jsx`, `backend/tests/test_prediccion.py` y este informe. El árbol ya contenía cambios ajenos y se conservaron.

## Fuentes consultadas

- [Apache ECharts: accesibilidad ARIA](https://echarts.apache.org/handbook/en/best-practices/aria/) y [documentación en GitHub](https://github.com/apache/echarts-doc/blob/master/en/tutorial/aria.md): descripciones y formas de distinguir series.
- [USWDS: visualización de datos](https://designsystem.digital.gov/components/data-visualizations/): lectura principal, sencillez y alternativa tabular.
- [Universidad de Arizona: gráficos accesibles](https://accessibility.arizona.edu/documents-media/data-visualizations): contraste, etiquetas y tablas.
- [Environment Agency: WEEE in the UK](https://www.gov.uk/government/statistical-data-sets/waste-electrical-and-electronic-equipment-weee-in-the-uk), Open Government Licence v3.0, fuente declarada por la API.

## Validación

- `npm run lint`: correcto, 0 errores y 3 advertencias de directivas eslint-disable existentes.
- `npm run build`: correcto; aviso de directiva de React Compiler y, en una compilación anterior, tamaño de un chunk.
- `docker compose -f docker-compose.pruebas.yml run --rm pruebas base`: correcto, 84 casos PASS.
- `docker compose -f docker-compose.pruebas.yml run --rm pruebas`: 59 errores de preparación; el script `database/cargar_demo.sh` tiene finales CRLF y Linux no encuentra el intérprete indicado por su shebang. Una ejecución adicional con copias temporales LF de `cargar_demo.sh` y `rebuild.sh` montadas en el contenedor terminó con 63 pruebas aprobadas y 29 advertencias sobre la longitud de la clave JWT de pruebas. Los archivos del repositorio no se modificaron.
- `docker compose up -d --build`: correcto tras reconstruir con el último ajuste; hubo recreaciones simultáneas y un conflicto de nombre de contenedor en intentos anteriores.

## Pendientes

- Comprobar visualmente con datos reales, tamaños móviles, ambos temas, teclado y lector de pantalla; no se ha medido formalmente el contraste.
- El enlace del menú corresponde al trabajo paralelo indicado en la solicitud. Las plantillas son sugerencias editables, no aplican cambios automáticos a la red.
