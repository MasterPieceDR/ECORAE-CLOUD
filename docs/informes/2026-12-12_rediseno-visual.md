# Fase 4 — rediseño visual local

Fecha: 12 de diciembre de 2026. No se hicieron commits, push ni operaciones en AWS. No se modificaron backend, database ni services para esta fase; sus cambios preexistentes se conservaron.

## Cambios por archivo

- `frontend/src/shared/styles/tokens.css`: incorpora los cinco colores solicitados y actualiza los tokens de superficie, texto y acentos en ambos temas. El selector persistente Claro/Oscuro/Sistema ya existía en landing, login y panel, y se conservó.
- `frontend/src/features/landing/index.jsx`, `landing.css`, `Escena.jsx`: gradiente y globo low-poly procedural con Three/Fiber/Drei, iluminación sensible al tema y carga mediante `lazy`/`Suspense`. Se conservan las animaciones GSAP/ScrollTrigger existentes y la preferencia de movimiento reducido. No se usan modelos externos.
- `frontend/src/features/auth/LoginPage.jsx`, `auth.css`, `Mascota.jsx`: mascota SVG original que sigue el puntero y cubre los ojos mientras el campo de contraseña tiene foco; con movimiento reducido no sigue el puntero.
- `frontend/src/app/layouts/AppLayout.jsx`, `AppLayout.css`, `Guia.jsx`: guía inicial con Joyride, orientada por rol y permisos disponibles, saltar, reapertura desde el menú y marca por usuario en localStorage. Conserva la navegación previa.
- `frontend/src/app/layouts/ChatWebhook.jsx`: panel flotante con POST JSON `mensaje`, `usuario_rol`, `ruta`, `sesion_id`; muestra aviso y abre el asistente existente si no se configura n8n. La respuesta admite texto o JSON con `respuesta`, `output` o `message`.
- `frontend/Dockerfile`, `docker-compose.yml`: transmiten `VITE_N8N_WEBHOOK_URL` como argumento de compilación de Vite. Es público en el código servido, no debe contener secretos. La URL debe admitir CORS desde el origen de la aplicación.
- `frontend/src/shared/ui/EquipoIlustracion.jsx`, `features/catalogo/index.jsx`, `catalogo.css`, `features/objetos/ObjetosPage.jsx`, `objetos.css`: ilustraciones SVG originales por familia de equipo, reutilizadas en catálogo y listado. El botón Nuevo producto abre el formulario de modelos existente, sujeto a permisos y API existente. Se conservan filtros de categoría y marca del catálogo.
- `frontend/src/features/objetos/ObjetoPage.jsx`: recorrido visual secuencial de eventos y centros, sin presentar posiciones geográficas inventadas; se conserva la línea de tiempo detallada.
- `frontend/package.json`, `package-lock.json`, `eslint.config.js`: dependencias y comando lint nuevo, con reglas para identificadores indefinidos, código inalcanzable y casos duplicados.

## Dependencias nuevas

Versiones instaladas: `three` 0.187.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9, `react-joyride` 3.2.0; desarrollo: `eslint` 10.17.0, `eslint-plugin-react-hooks` 7.1.1 y `globals` 17.15.0. Todas declaran licencia MIT. Los SVG y geometrías añadidos son originales del proyecto. GSAP ya estaba instalado.

## Contraste

Cálculo de luminancia relativa WCAG para pares de tokens sólidos (texto normal requiere 4,5:1): texto #252808 sobre fondo #F6EEDC 13,12:1; texto secundario #50533B sobre superficie #FFF9EC 7,58:1; texto de botón #FFF9EC sobre oliva #5C6300 6,18:1; texto claro #F6EEDC sobre #1C1E12 14,62:1; secundario #D4CEBB sobre #292C1B 9,08:1; texto oscuro #1C1E12 sobre #D8C09D 9,60:1. Estos pares superan AA. No constituye una auditoría completa de todos los estados, gráficos, imágenes, transparencias y componentes preexistentes; se necesita una revisión visual y automatizada integral antes de afirmar conformidad AA de toda la aplicación.

## Prueba

1. En `frontend/`, ejecutar `npm ci`, `npm run lint` y `npm run build`. Lint terminó sin errores y con tres advertencias preexistentes por directivas desactivadas no utilizadas; su alcance es el descrito arriba.
2. Desde la raíz ejecutar `docker compose up -d --build web` y abrir http://localhost:8080. Para n8n establecer `VITE_N8N_WEBHOOK_URL` en el entorno de Compose antes de reconstruir. Para desarrollo Vite se puede usar `frontend/.env.local` y reiniciar el servidor. El valor se incorpora al compilar.
3. Probar selector de tema en landing, acceso y panel; recargar; activar movimiento reducido en el sistema. En login enfocar contraseña. Entrar con una cuenta sintética habilitada, probar guía, asistente, catálogo y línea de tiempo. Para repetir la primera visita, borrar la clave local `eco-guia-<uid o alias>` o usar el botón del menú.
4. Si n8n está configurado, verificar en un webhook local de prueba la forma del JSON y su respuesta, y CORS. No se probó contra un webhook real.

La compilación anterior produjo el chunk principal JS de 381,45 kB (128,88 kB gzip); después, 382,35 kB (129,18 kB gzip). La escena diferida añade 919,48 kB (243,13 kB gzip) cuando se carga la landing y Vite advierte que supera 500 kB. La guía diferida ocupa 75,83 kB (25,76 kB gzip). Las cifras son de chunks, no de transferencia total de página.

## Limitaciones y trabajo pendiente

- El rediseño es parcial: no se crearon islas 3D para cada parada ni tarjetas de categorías específicas en la landing. La escena se solicita al montar la landing, aunque en un chunk separado; no espera a entrar en viewport. No se ha comprobado fallback para navegadores sin WebGL.
- La guía adapta texto y un destino a rol/permisos, pero no hay un guion individual para cada uno de los roles; requiere pruebas funcionales en móvil y con cada cuenta. La configuración de movimiento reducido de la mascota se consulta al mover el puntero; no es un interruptor independiente.
- El catálogo disponible no expone de forma normalizada tamaño en pulgadas ni capacidad en sus modelos; por ello no se añadieron filtros que simulen esos datos. El formulario usa la API existente de modelos y no registra atributos específicos de producto. El listado de equipos sigue siendo una tabla con ilustraciones, no tarjetas.
- Se estudiaron [React Leaflet](https://react-leaflet.js.org/docs/start-setup/) para mapa OSM y [React Flow](https://reactflow.dev/) para grafo. La información revisada no proporciona latitud/longitud de centros en las respuestas de trazabilidad; por ello no se inventaron coordenadas ni se añadieron tiles o atribuciones que no se usan. El grafo SVG interactivo de red ya existente conserva su leyenda y detalles. Falta implementar mapa geográfico con datos verificables, línea animada y popups; la ruta añadida es esquemática y estática. También faltan cambios específicos al grafo de red.
- No se hizo una prueba completa de accesibilidad, responsive, integración n8n o regresión de todos los roles. Los elementos con colores fijos y fotografías heredadas requieren revisión adicional.
- `npm audit --omit=dev` señala vulnerabilidad moderada en ECharts 5.6.0 preexistente (GHSA-fgmj-fm8m-jvvx); la corrección ofrecida actualiza a 6.1.0 con cambio mayor, fuera de este rediseño.

- Docker Compose terminó correctamente y `http://localhost:8080/` respondió HTTP 200 tras la reconstrucción. Eso verifica la entrega HTTP, no el renderizado ni las funciones en navegador. Playwright no está instalado; el intento de captura con Edge no produjo archivos, el intento alternativo fue bloqueado por la política automática sin motivo adicional, y el servicio de navegador integrado no estaba disponible. No se pudieron obtener las seis capturas ni comprobar visualmente el panel.


## Segunda pasada

### Cambios

- `frontend/src/features/landing/index.jsx`, `landing.css`, `Visual3D.jsx` y `Escena.jsx`: categorías ilustradas y seis etapas del flujo (solicitud, recolección/recepción, evaluación, transferencia, tratamiento y cierre), con islas low-poly procedurales. Las escenas se montan cerca del viewport mediante IntersectionObserver; SVG alternativo cuando no hay WebGL o se solicita movimiento reducido, y límite de error. Se conserva ScrollTrigger para la aparición de las paradas.
- `frontend/vite.config.js`: separa Three, Fiber y la escena en chunks diferidos; se elimina el uso de Drei en la escena. La escena queda en 2,28 kB (0,81 kB gzip), Fiber 186,76 kB (59,31 gzip) y Three 742,85 kB (187,51 gzip). El volumen combinado sigue siendo considerable y Three todavía supera el umbral de 500 kB de Vite; dividir no reduce por sí solo la transferencia total.
- `frontend/src/app/layouts/Guia.jsx`: cinco pasos con mensajes propios para los roles de usuario base, generador, operador de centro, técnico evaluador, gestor de tratamiento, beneficiario, administrador, auditor, coordinador logístico, comité de arquitectura y sistema batch; apuntan a controles comunes visibles en la vista. Se conserva la persistencia y reapertura.
- `database/25_atributos_catalogo.sql`: columnas opcionales para pulgadas, capacidad y unidad GB/W/L, controles y función con los permisos y ventana de edición del catálogo; vista de modelos ampliada. Añade coordenadas **sintéticas aproximadas de ciudades**, no localizaciones reales, y una vista de eventos geográficos. Inicializa atributos coherentes por categoría cuando corresponden, incluidos los modelos SIN-. La migración se ejecutó dos veces en la base local para comprobar que puede repetirse; la segunda no actualizó filas. La base local tenía 60 modelos SIN- con atributos y 16 centros con coordenadas.
- `database/docker-init.sh`, `database/aplicar_cambios.sql`, `database/rebuild.sh`, `database/cargar_demo.sh` e `infrastructure/scripts/migrar_base.sh`: incorporación del script 25 a los recorridos correspondientes; no se ejecutó la migración remota. Se normalizaron finales de línea de scripts necesarios para Linux.
- `backend/app/rutas/catalogo.py`, `backend/app/rutas/objetos.py`: lectura y escritura de atributos, conservando atributos omitidos por clientes anteriores, y coordenadas vinculadas al centro del evento. `backend/tests/test_fase2.py` comprueba creación, lectura, preservación y rechazo de una combinación incompleta.
- `frontend/src/features/catalogo/index.jsx`: formulario y filtros por pulgadas, capacidad y unidad. `frontend/src/features/objetos/ObjetosPage.jsx` y `objetos.css`: conmutador entre tabla y tarjetas ilustradas con selección.
- `frontend/src/features/red/GrafoInteractivo.jsx`, `red/index.jsx`: grafo React Flow con nodos desplazables, zoom, selección y etiquetas de flujo/capacidad; el grafo y panel de detalle originales se conservan. `frontend/src/features/objetos/MapaRuta.jsx`, `ObjetoPage.jsx`, `objetos.css`: mapa Leaflet con puntos y ventanas por evento, línea animada, leyenda y atribución a OpenStreetMap; con movimiento reducido se detiene la animación. La línea es esquemática y no representa carreteras.
- `frontend/package.json` y `package-lock.json`: `@xyflow/react` 13.1.0 (MIT), `leaflet` 1.9.4 (BSD-2-Clause), `react-leaflet` 5.0.0 (Hippocratic-2.1). Esta última licencia contiene condiciones de uso adicionales y debe revisarse antes de distribuir o desplegar el proyecto.

### Verificación y límites

- `docker compose -f docker-compose.pruebas.yml run --rm pruebas base`: 84 PASS, sin casos fallidos. Esta suite base utiliza los scripts base y 10, no prueba por sí sola el script 25.
- `npm run lint`: sin errores, tres advertencias previas por directivas ESLint no utilizadas. `npm run build`: correcto; Vite advierte del tamaño de Three y de la directiva de react-compiler-runtime.
- La ruta y los centros son datos de demostración; no usar las coordenadas como direcciones operativas. Los eventos sin centro no aparecen en el mapa. Los tiles de OSM requieren red y están sujetos a su política de uso.
- El navegador integrado seguía sin estar disponible para una revisión visual; compilación y HTTP no sustituyen la prueba manual de accesibilidad, móvil, mapa, Joyride y WebGL. La licencia Hippocratic de React Leaflet y el tamaño del chunk Three quedan para evaluación posterior.

- `docker compose -f docker-compose.pruebas.yml run --rm pruebas`: 58 aprobadas, 29 advertencias por clave JWT de pruebas corta. La primera ejecución falló por finales de línea CRLF en los scripts de carga; se normalizaron y la repetición pasó.
- `docker compose up -d --build`: correcto; servicios API, base y MCP saludables y `http://localhost:8080` respondió HTTP 200 después de reconstruir. No se ha verificado el renderizado en navegador.


## Ajustes tras revisión visual

- Login (`frontend/src/features/auth/auth.css`): por debajo de 900 px la mascota entra en la cuadrícula junto al título y pasa encima en anchos muy estrechos; se verificó en Edge con anchos CSS equivalentes a tableta y móvil.
- Categorías (`frontend/src/shared/ui/EquipoIlustracion.jsx`): ilustraciones SVG propias para impresoras, equipos de red y electrodomésticos, además de variantes para baterías, cables, grandes electrodomésticos y audio.
- Paradas (`frontend/src/features/landing/Escena.jsx` y `Visual3D.jsx`): cada etapa tiene un motivo propio tanto en geometría 3D como en la alternativa SVG; se observaron en navegador las escenas de solicitud y recolección.
- Tutorial (`frontend/src/app/layouts/Guia.jsx`): Escape marca la guía como vista y la X usa el mismo cierre que Saltar; con Joyride real en una página temporal y un usuario sintético se comprobó para ambos que no reaparece al cambiar de vista ni al recargar. Verificación final: `npm run lint` y `npm run build` correctos (tres advertencias previas de lint); `docker compose up -d --build web` terminó correctamente y la web respondió HTTP 200.
