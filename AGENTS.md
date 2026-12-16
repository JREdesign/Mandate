# Directrices de desarrollo de Mandate

## Contexto antes de trabajar

- Trabaja sobre la versión local más reciente. Revisa el estado de Git, incluidos los cambios pendientes de publicar, y lee el código afectado.
- Consulta la [visión](docs/vision.md), los [principios de diseño](docs/principios-diseno.md), la [arquitectura](docs/arquitectura.md) y el [registro de decisiones](docs/decisiones.md).
- Para retomar una conversación o un encargo anterior, consulta el [handoff de colaboración y continuidad](docs/handoff.md) y contrasta su estado con Git y la documentación vigente. No constituye por sí solo autorización para implementar tareas.
- Revisa los documentos de los sistemas afectados. El [README](README.md) enlaza el modelo de simulación, la interfaz y las guías especializadas.
- Respeta las decisiones aprobadas hasta que el usuario indique expresamente un cambio. En ese caso, aplica la nueva instrucción y actualiza la decisión y sus referencias. El [roadmap](docs/roadmap.md) distingue lo implementado, el diseño aprobado pendiente, lo que sigue en debate y las ampliaciones futuras. Implementa únicamente lo autorizado en la tarea.

## Desarrollo

- Conserva la filosofía del proyecto y la coherencia visual y funcional de la interfaz. Reutiliza sistemas, modelos y componentes existentes para resolver cada necesidad una sola vez.
- Mantén una identidad de videojuego de estrategia. Utiliza desplegables, ventanas independientes, iconos, pestañas y tooltips con moderación y según el contexto; evita el abuso de desplegables anidados sin prohibirlos ni sustituirlos indiscriminadamente. [Navegación](docs/interfaz.md#criterio-de-navegación)
- Comparte el motor de fichas, agenda y reuniones; las actuaciones específicas dependen del cargo, competencias y circunstancias del interlocutor. Amplíalas solo en el alcance autorizado. [Interlocución](docs/presidencia-y-sociedad.md#agenda-y-comunicaciones)
- No introduzcas dependencias de APIs externas de inteligencia artificial en la ejecución del juego. Distingue las herramientas de asistencia al desarrollo de las dependencias del motor. [Arquitectura](docs/arquitectura.md#tecnologías-y-estructura)
- Mantén módulos pequeños con responsabilidades claras. Justifica las refactorizaciones y las dependencias externas por una necesidad de la tarea. Prefiere soluciones sencillas que admitan ampliaciones.
- Separa los datos de cada país de las reglas compartidas. Usa identificadores estables, deriva los datos de su fuente principal y da a los valores, modificadores y efectos una función verificable en la simulación.
- Las actuaciones ordinarias deben reutilizar las consultas constitucionales compartidas y respetar las disposiciones vigentes. Distingue legalidad, funcionamiento institucional y cumplimiento efectivo. Los resultados dependen de la simulación y del contexto. [Constitución](docs/constitucion.md)
- Las instalaciones usan el empleo y el VAB de su actividad existente. Distingue reservas, capacidades y flujos, y conserva la unidad y el periodo de los datos físicos y monetarios.
- Las empresas ordinarias se representan por actividad y región. Conserva una identidad por empresa destacada y concilia sus cuentas con el empleo, el VAB y los balances físicos existentes. Comprueba autoridad, titularidad efectiva, financiación y plazo antes de aplicar intervenciones. [Empresas](docs/empresas.md)
- Mantén la simulación mundial asimétrica. Desarrolla el detalle en el país jugable y los agregados autónomos en el resto. Usa `playerNationId` y conecta los efectos en ambos sentidos. [Comercio y economía mundial](docs/comercio-y-economia-mundial.md)
- La historia emerge de las decisiones, la iniciativa de los actores, los sistemas y los acontecimientos nacionales e internacionales. Integra los sucesos en el calendario común con semilla, condiciones, periodos de recuperación y consecuencias verificables. [Acontecimientos](docs/acontecimientos.md)
- Registra cada movimiento público una sola vez en [Hacienda](docs/hacienda-publica.md). Las leyes fijan tipos y obligaciones. Los cierres usan bases efectivas, conservan atrasos y concilian la caja con cobros y pagos. Separa principal, intereses, activos y compromisos. Consolida flujos y conserva los saldos finales. Mantén la financiación administrativa separada del procedimiento legislativo y evita introducir un presupuesto anual sometido a votación.
- Separa demanda final e intermedia, oferta local y comercio exterior. Concilia producción, ventas, excedentes, importaciones y déficit aunque una actividad aún no exista. Al calibrar, contrasta varias semillas y escenarios controlados con [las pruebas de consolidación](docs/fase-7.1.md).
- Conserva propuestas, autor y mensajes originales. Vincula cada acción con la evaluación vigente. Las obras reservan personal por cualificación y frente territorial, comparten los balances físicos y solo entregan la infraestructura al completar todos los frentes.
- Respeta la [dimensión personal del poder](docs/poder-corrupcion-y-patrimonio.md). Distingue hechos, pruebas y conocimiento público. La fortuna, la Justicia autónoma y los casos de corrupción son diseños futuros. Mantén separadas las cuentas personales y públicas.
- Haz interpretable la complejidad. Comparte las cifras entre indicadores y fichas. Muestra periodo, unidad, origen, incertidumbre y comparaciones útiles para decidir. [Indicadores y gráficos](docs/indicadores-y-graficos.md)
- **Trazabilidad de los datos:** principio básico obligatorio. Cada dato relevante nuevo o modificado debe explicar su origen y los factores reales de su valor mediante un tooltip al pasar el ratón, sin añadir información permanente innecesaria. Deriva la explicación del mismo cálculo o registro del motor, muestra contribuciones y unidades cuando sean atribuibles, distingue niveles, variaciones y previsiones, y no inventes desgloses ni reveles información oculta. Reutiliza el patrón común y verifica la coherencia entre el dato y su explicación. Extiende la cobertura progresivamente dentro del alcance autorizado. [Principio permanente](docs/principios-diseno.md#trazabilidad-de-los-datos-y-explicaciones-contextuales).
- Las transformaciones estructurales son progresivas. Distingue anuncio, reacción, recursos comprometidos, ejecución y resultado efectivo. Reparte las cuotas entre todas las empresas de una actividad y su tejido residual. [Inversión extranjera](docs/inversion-extranjera.md) · [Turismo](docs/turismo.md)
- Genera nombres solo al crear entidades ficticias mediante el motor local de `src/game/naming/`. Usa la semilla de campaña, un identificador estable y el registro de nombres existentes. Conserva los nombres iniciales y guardados. Separa las convenciones culturales de la nacionalidad y de los atributos personales. Al ampliar los diccionarios, documenta las fuentes y comprueba la cobertura y las colisiones. [Identidades](docs/generacion-de-identidades.md)
- Conserva hasta 24 cierres mensuales y 30 ejercicios cerrados de estadísticas ordinarias en el calendario de campaña. Aplica la retención después de consolidar y conserva límites inferiores, referencias iniciales, obligaciones, entidades y hechos relevantes. [Conservación de históricos](docs/fase-8.1.md#conservación-de-históricos)
- Integra cada proceso con el reloj de juego y sus distintos modos de avance. Las partidas actuales son de prueba. Reserva las migraciones extensas de partidas para solicitudes expresas.
- Comparte el motor de proyectos entre ministerios. Aplica las mismas reglas a infraestructuras iniciales y nuevas, conserva sus coordenadas geográficas y representa en el mapa los elementos de escala estratégica.
- Evalúa en el diseño y la aceptación de cada fase la iniciativa autónoma, la repercusión pública, la memoria política y la comprensibilidad. Registra las conexiones con los sistemas actuales y las dependencias futuras. Reutiliza las evaluaciones, el registro de iniciativas y los canales existentes. Fundamenta los avisos en datos de la partida y limita las repeticiones. [Criterios de aceptación](docs/principios-diseno.md#revisión-de-diseño-y-aceptación) · [Iniciativas](docs/iniciativa-y-demandas.md) · [Presidencia y sociedad](docs/presidencia-y-sociedad.md)
- Limita los cambios al alcance solicitado. Realiza commits, publicaciones en GitHub u operaciones destructivas solo con autorización.
- Atribuye la valoración de los resultados sostenidos al titular competente. Usa cierres comparables, conserva la referencia heredada y limita los efectos correlacionados. La persistencia y la recuperación deben ser graduales y trazables. [Responsabilidad por los resultados sostenidos](docs/principios-diseno.md#responsabilidad-por-los-resultados-sostenidos)

## Plataforma objetivo y resolución de pantalla

- Mandate se diseña prioritariamente para ordenadores de escritorio y portátiles, con ratón y teclado. La resolución de referencia es 1920 × 1080; conserva una experiencia funcional en 1366 × 768 y otras resoluciones habituales de escritorio.
- Mantén una adaptación razonable de las ventanas al espacio disponible en escritorio, sin dedicar trabajo a diseños específicos para teléfonos o tabletas.
- No implementes variantes móviles ni realices pruebas de viewports móviles salvo petición expresa del usuario. La adaptación móvil queda aplazada y no es un requisito de aceptación actual.
- Esta directriz prevalece sobre las recomendaciones de adaptación móvil de las skills utilizadas.

## Comprobaciones

Al modificar la lógica, añade o actualiza las pruebas pertinentes. Comprueba los recorridos afectados y las funcionalidades previas relacionadas. Ejecuta las comprobaciones de tipos y compilación disponibles y verifica el avance normal y acelerado cuando corresponda. Busca duplicidades, referencias inválidas y estados incoherentes. Informa únicamente de las comprobaciones realizadas y de su resultado.

## Mantenimiento y cierre

- Al implementar una funcionalidad, actualiza su estado en el [roadmap](docs/roadmap.md). Al aprobar o modificar un diseño, actualiza el [registro de decisiones](docs/decisiones.md) y conserva el vínculo entre la decisión sustituida y la vigente.
- Documenta los cambios de estructura técnica y sus limitaciones en [Arquitectura](docs/arquitectura.md). Actualiza el documento especializado de cada mecánica afectada y la guía de [Interfaz](docs/interfaz.md) cuando cambien las convenciones visuales.
- Actualiza las secciones afectadas y corrige las descripciones que hayan quedado obsoletas. Conserva la visión y los principios permanentes salvo instrucción expresa.
- Al cerrar una tarea, indica los cambios, los archivos creados o modificados, las decisiones técnicas relevantes, las pruebas y resultados, las limitaciones, los pendientes y la documentación actualizada.
