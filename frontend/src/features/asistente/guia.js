// Explicaciones en lenguaje sencillo para cada herramienta del asistente.
// El registro de herramientas (BD) define qué puede ejecutar cada rol; aquí solo se explica cómo usarlas.
// "opciones" indica de dónde sale la lista desplegable de un campo.

export const GUIA = {
  ejecutar_flujo_maximo: {
    que: 'Calcula cuántos equipos pueden viajar como máximo desde los puntos de acopio hasta los centros de tratamiento en un escenario de la red, y dónde está el cuello de botella.',
    cuando: 'Antes de decidir si conviene abrir una ruta, ampliar un centro o comparar dos escenarios.',
    como: 'Elige un escenario de la lista y pulsa Ejecutar. Lee primero el resumen verde: te dice cuántos equipos caben y qué ruta frena la red.',
    obtienes: 'El flujo máximo (equipos por periodo), cuánto pasa por cada ruta y las rutas saturadas que limitan la red (el corte mínimo).',
    campos: { escenario: { label: 'Escenario de la red', ayuda: 'Elige el escenario que quieres analizar. Puedes crear o editar escenarios en la página Red.', opciones: 'escenarios' } },
    presentar: (v, n) => {
      const ruta = ([a, b]) => `${n(a)} → ${n(b)}`;
      const corte = (v.cortes_minimos ?? [])[0];
      const limites = [...(corte?.aristas ?? []).map((x) => `la ruta ${ruta(x)}`), ...(corte?.nodos ?? []).map((x) => `la capacidad de ${n(x)}`)];
      const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0]);
      return {
        resumen: [
          `Como máximo pueden llegar ${v.flujo_maximo} equipos por periodo a los centros de tratamiento.`,
          v.generacion != null && `Se generan unos ${v.generacion} equipos por periodo, así que la red atiende el ${v.cobertura} % de ellos.`,
          limites.length > 0 && `El cuello de botella está en ${lista(limites)}. Mientras no se amplíe${limites.length > 1 ? 'n' : ''}, la red no puede mover más equipos.`,
        ].filter(Boolean),
        tablas: [{ titulo: 'Equipos que pasan por cada ruta', filas: (v.flujos ?? []).filter((f) => f.flujo > 0).map((f) => ({ Ruta: ruta([f.origen, f.destino]), 'Equipos por periodo': f.flujo })) }],
      };
    },
  },
  comparar_escenarios: {
    que: 'Pone lado a lado el último cálculo de flujo de varios escenarios.',
    cuando: 'Para ver qué escenario mueve más equipos o cuál tiene menos rutas saturadas.',
    como: 'Marca dos o más escenarios (o ninguno para verlos todos) y pulsa Ejecutar. Compara la columna de flujo máximo: el más alto mueve más equipos.',
    obtienes: 'Una tabla con el flujo máximo, las rutas saturadas y el número de cortes de cada escenario.',
    campos: { escenarios: { label: 'Escenarios a comparar', ayuda: 'Marca los que quieras. Si no marcas ninguno, se comparan todos.', opciones: 'escenarios', multiple: true } },
  },
  registrar_resultado_flujo: {
    que: 'Guarda el resultado de un cálculo de flujo hecho fuera de la plataforma (por ejemplo, el módulo matemático).',
    cuando: 'Solo para integraciones técnicas: lo normal es ejecutar el flujo desde la página Red, que lo guarda solo.',
    como: 'Copia el hash, los flujos y los cortes que devolvió "Ejecutar flujo máximo", pégalos aquí y confirma. Si el escenario cambió, se rechaza.',
    obtienes: 'El resultado queda registrado y auditado. Se rechaza si el escenario cambió desde que se leyó.',
    campos: {
      escenario: { label: 'Escenario', opciones: 'escenarios' },
      hash: { label: 'Huella del escenario (hash)', ayuda: 'La entrega la herramienta "Ejecutar flujo máximo"; sirve para comprobar que el escenario no cambió.' },
      flujo_maximo: { label: 'Flujo máximo calculado' },
      flujos: { label: 'Flujo por ruta (JSON)', ayuda: 'Lista con origen, destino y flujo de cada ruta.' },
      cortes: { label: 'Rutas del corte mínimo (JSON)' },
    },
  },
  buscar_objetos: {
    que: 'Busca equipos y lotes que puedes ver según tu rol.',
    cuando: 'Para encontrar rápido, por ejemplo, todos los celulares pendientes de evaluar en un centro.',
    como: 'Elige uno o varios filtros (o ninguno) y pulsa Ejecutar. Con el código de un resultado puedes abrir su ficha o consultar su trazabilidad.',
    obtienes: 'Una lista de equipos con su código, estado, categoría y ubicación.',
    campos: {
      estado: { label: 'Estado', opciones: 'estados', ayuda: 'Déjalo vacío para ver todos.' },
      clasificacion: { label: 'Clasificación', opciones: 'clasificaciones' },
      categoria: { label: 'Categoría', opciones: 'categorias' },
      centro: { label: 'Centro', opciones: 'centros' },
      limite: { label: 'Máximo de resultados', ayuda: 'Hasta 200.', ejemplo: '50' },
    },
  },
  consultar_trazabilidad: {
    que: 'Muestra toda la historia de un equipo: quién lo registró, por dónde pasó y qué se decidió con él.',
    cuando: 'Para responder "¿dónde está este equipo?" o demostrar su cadena de custodia.',
    como: 'Escribe el código del equipo tal como aparece en su ficha (por ejemplo LAP-1001) y pulsa Ejecutar. Los eventos salen en orden, del más antiguo al más reciente.',
    obtienes: 'La línea de tiempo del equipo, del registro al destino final.',
    campos: { codigo: { label: 'Código del equipo', ayuda: 'El código de trazabilidad que aparece en su ficha.', ejemplo: 'LAP-1001' } },
  },
  consultar_inventario: {
    que: 'Resume cuántos equipos hay en cada centro, por categoría y clasificación.',
    cuando: 'Para planificar recolecciones o ver qué centro se está llenando.',
    como: 'Elige un centro o déjalo en "Todos" y pulsa Ejecutar. Revisa las unidades y el peso por ubicación.',
    obtienes: 'Saldos por centro, ubicación, categoría y clasificación.',
    campos: { centro: { label: 'Centro', opciones: 'centros', ayuda: 'Déjalo vacío para ver todos los centros.' } },
  },
  consultar_indicadores: {
    que: 'Muestra los indicadores del proyecto (ambientales, sociales, técnicos y operativos) y si cumplen su meta.',
    cuando: 'Para reportes o para revisar cómo va el programa.',
    como: 'Elige una dimensión o déjala en "Todos" y pulsa Ejecutar. Fíjate en la columna "cumple meta".',
    obtienes: 'El último valor de cada indicador, su meta y si la cumple.',
    campos: { dimension: { label: 'Dimensión', opciones: 'dimensiones', ayuda: 'Déjala vacía para ver todas.' } },
  },
  alertas_abiertas: {
    que: 'Lista las alertas que todavía nadie ha atendido (por ejemplo, equipos detenidos demasiado tiempo).',
    cuando: 'Al empezar el día, para saber qué requiere atención.',
    como: 'Solo pulsa Ejecutar. Atiende primero las alertas más antiguas.',
    obtienes: 'Las alertas pendientes con su motivo y el equipo afectado.',
    campos: {},
  },
  utilizacion_red: {
    que: 'Indica qué tan llena está cada ruta de la red en el periodo actual.',
    cuando: 'Para detectar rutas al límite antes de que se conviertan en cuello de botella.',
    como: 'Solo pulsa Ejecutar. Las rutas cerca del 100 % son las que conviene ampliar.',
    obtienes: 'Capacidad, consumo y porcentaje de uso de cada ruta.',
    campos: {},
  },
  explicar_entidad: {
    que: 'Explica una tabla de la base de datos: para qué sirve y qué significa cada columna.',
    cuando: 'Para entender el modelo de datos o preparar la defensa del proyecto.',
    como: 'Escribe el nombre de una tabla (por ejemplo dispositivo) y pulsa Ejecutar. Cada fila explica una columna.',
    obtienes: 'Las columnas de la tabla con su tipo y descripción, tomadas del diccionario de datos.',
    campos: { tabla: { label: 'Nombre de la tabla', ayuda: 'Escribe el nombre técnico, sin el esquema.', ejemplo: 'dispositivo' } },
  },
  registrar_dispositivo: {
    que: 'Registra un equipo nuevo en la plataforma.',
    cuando: 'Cuando prefieres hacerlo desde el asistente. Desde "Equipos y lotes → Registrar equipo" tienes un formulario guiado con fotos.',
    como: 'Llena el código, la categoría y el peso, pulsa Ejecutar y revisa los datos. Solo se guarda cuando pulsas Confirmar.',
    obtienes: 'El equipo queda registrado. Antes de guardar, Chispa te pide confirmación.',
    campos: {
      codigo: { label: 'Código de trazabilidad', ayuda: 'Debe ser único.', ejemplo: 'LAP-2001' },
      categoria: { label: 'Categoría', opciones: 'categorias_hoja' },
      peso_kg: { label: 'Peso (kg)', ejemplo: '2.2' },
      atributos: { label: 'Características (JSON, opcional)', ayuda: 'Por ejemplo, el tamaño de pantalla.' },
    },
  },
  solicitar_recoleccion: {
    que: 'Pide que pasen a recoger equipos de tu organización.',
    cuando: 'Cuando tienes equipos listos para entregar a un centro de acopio.',
    como: 'Pega los identificadores de los equipos, elige el centro de destino y pulsa Ejecutar. La solicitud se envía solo cuando pulsas Confirmar.',
    obtienes: 'Una solicitud de recolección creada. Antes de enviarla, Chispa te pide confirmación.',
    campos: {
      objetos: { label: 'Equipos a recoger', ayuda: 'Identificadores (UID) de los equipos, separados por coma. Es más fácil hacerlo desde la ficha del equipo con "Solicitar recolección".' },
      centro_destino: { label: 'Centro de destino', opciones: 'centros_acopio' },
    },
  },
};

export const DIMENSIONES = [['AMBIENTAL', 'Ambiental'], ['SOCIAL', 'Social'], ['TECNICA', 'Técnica'], ['OPERATIVA', 'Operativa']];
