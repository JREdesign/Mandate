# Directrices de desarrollo de Mandate

## Información y asistencia al jugador

**El jugador debe tener dificultades para gobernar un país, no dificultades para comprender el videojuego con el que está gobernándolo.**

La competencia ministerial afecta a la gestión, no a la asistencia. Ante idénticas condiciones e información disponible, los ministros de competencia 1/100 y 100/100 deben ofrecer los mismos avisos, oportunidades, recomendaciones y Consejo rápido. Aplicar el [principio permanente](docs/principios-diseno.md#calidad-de-la-información-y-competencia-de-los-personajes) en todas las carteras y validar su cumplimiento al desarrollar o modificar el asesoramiento.

## Lenguaje natural obligatorio en todo Mandate

**Requisito de aceptación para todos los agentes de desarrollo (Codex, Gemini y cualquier otro): si un texto visible para el jugador no suena natural, no resulta comprensible o no cumple una función informativa o narrativa útil, no está terminado y debe reescribirse.**

- Queda prohibido el lenguaje robótico, telegráfico, críptico, artificial o innecesariamente técnico en toda la experiencia de juego. Esta regla incluye tooltips, indicadores, etiquetas, gráficos, ventanas, mensajes, informes, noticias, conversaciones, iniciativas, alertas, restricciones, confirmaciones, estados vacíos y textos generados dinámicamente.
- Escribe como una persona que comprende el asunto y quiere explicárselo a otra. No traslades nombres de variables, fórmulas, rutinas ni jerga interna del motor al jugador. Evita sucesiones de palabras clave, frases inconexas, explicaciones circulares y expresiones ambiguas como «en cada cierre» sin indicar el periodo real.
- Los términos económicos, jurídicos, políticos y administrativos legítimos pueden conservarse; explica su significado cuando sea necesario. Los rótulos breves y las unidades convencionales son válidos si resultan claros en contexto. La brevedad nunca justifica la incomprensión.
- Un tooltip debe aportar conocimiento: explica qué representa el dato, su unidad y periodo, su relevancia, los factores reales y las vías de actuación disponibles cuando proceda. No basta con repetir el nombre del indicador usando otras palabras. No inventes causas, efectos ni posibilidades de actuación, ni reveles información reservada.
- Adapta el registro al contexto: un ministro, un periodista y una ayuda de interfaz no tienen por qué expresarse igual, pero todos deben resultar naturales y comprensibles. No confundas claridad con infantilización ni con pérdida de profundidad.
- Antes de cerrar cualquier tarea, revisa todos los textos visibles nuevos o modificados, incluidos los generados dinámicamente y los tooltips, en su contexto real de uso. Comprueba en navegador los recorridos afectados cuando sea posible y declara las limitaciones. Compilar y superar pruebas automatizadas no sustituye esta revisión editorial. Corrige los defectos lingüísticos dentro del alcance autorizado antes de dar la tarea por terminada.
- Aplica esta norma a todo desarrollo futuro y a las revisiones autorizadas de textos existentes. No constituye por sí sola autorización para una reescritura masiva fuera del encargo vigente.

**Mandate puede ser un videojuego complejo, pero nunca debe ser un videojuego difícil de entender por culpa de su lenguaje.**

## Contexto antes de trabajar

- Trabaja sobre la versión local más reciente. Revisa el estado de Git, incluidos los cambios pendientes de publicar, y lee el código afectado.
- Consulta la [visión](docs/vision.md), los [principios de diseño](docs/principios-diseno.md), la [arquitectura](docs/arquitectura.md) y el [registro de decisiones](docs/decisiones.md).
- Para retomar una conversación o un encargo anterior, consulta el [handoff de colaboración y continuidad](docs/handoff.md) y contrasta su estado con Git y la documentación vigente. No constituye por sí solo autorización para implementar tareas.
- Revisa los documentos de los sistemas afectados. El [README](README.md) enlaza el modelo de simulación, la interfaz y las guías especializadas.
- Respeta las decisiones aprobadas hasta que el usuario indique expresamente un cambio. En ese caso, aplica la nueva instrucción y actualiza la decisión y sus referencias. El [roadmap](docs/roadmap.md) distingue lo implementado, el diseño aprobado pendiente, lo que sigue en debate y las ampliaciones futuras. Implementa únicamente lo autorizado en la tarea.

## Desarrollo

- Orienta las nuevas interfaces y revisiones autorizadas por los [cuatro pilares de identidad visual](docs/principios-diseno.md#dirección-artística-y-funcional-cuatro-pilares): contraste contemporáneo, riqueza informativa, personalidad editorial y ergonomía de escritorio. No confundir coherencia con uniformidad cromática ni esta referencia con autorización de rediseño global.

- Conserva la filosofía del proyecto y la coherencia visual y funcional de la interfaz. Reutiliza sistemas, modelos y componentes existentes para resolver cada necesidad una sola vez. [Modelo ministerial común](docs/principios-diseno.md#modelo-ministerial-común)
- Mantén una identidad de videojuego de estrategia. Utiliza desplegables, ventanas independientes, iconos, pestañas y tooltips con moderación y según el contexto; evita el abuso de desplegables anidados sin prohibirlos ni sustituirlos indiscriminadamente. [Navegación](docs/interfaz.md#criterio-de-navegación)
- Comparte el motor de fichas, agenda y reuniones; las actuaciones específicas dependen del cargo, competencias y circunstancias del interlocutor. Amplíalas solo en el alcance autorizado. [Interlocución](docs/presidencia-y-sociedad.md#agenda-y-comunicaciones)
- Cada entidad tiene una única valoración que consultan todos sus representantes. Aplica cada efecto a su entidad o a la persona cuando actúe a título propio. Conserva el apoyo y los acuerdos durante los relevos. Reutiliza el cálculo y sus explicaciones en cualquier ficha, reunión o sistema que lo consuma. [Relaciones](docs/presidencia-y-sociedad.md#una-valoración-por-entidad)
- Las citas ordinarias tienen disponibilidad flexible. Las interacciones pueden mejorar o empeorar la valoración. Los compromisos son voluntarios, verificables y relevantes para gobernar. Comparte las relaciones, el registro de compromisos, la agenda y las interrupciones. Distingue prensa, mensajes privados, avisos importantes y acontecimientos críticos. [Compromisos](docs/presidencia-y-sociedad.md#compromisos) · [Comunicaciones](docs/presidencia-y-sociedad.md#canales-e-interrupciones)
- Cada entidad tiene una única valoración que consultan todos sus representantes. Aplica cada efecto a su entidad o a la persona cuando actúe a título propio. Conserva el apoyo y los acuerdos durante los relevos. Reutiliza el cálculo y sus explicaciones en cualquier ficha, reunión o sistema que lo consuma. [Relaciones](docs/presidencia-y-sociedad.md#una-valoración-por-entidad)
- Las citas ordinarias tienen disponibilidad flexible. Las interacciones pueden mejorar o empeorar la valoración. Los compromisos son voluntarios, verificables y relevantes para gobernar. Comparte las relaciones, el registro de compromisos, la agenda y las interrupciones. Distingue prensa, mensajes privados, avisos importantes y acontecimientos críticos. [Compromisos](docs/presidencia-y-sociedad.md#compromisos) · [Comunicaciones](docs/presidencia-y-sociedad.md#canales-e-interrupciones)
- No introduzcas dependencias de APIs externas de inteligencia artificial en la ejecución del juego. Distingue las herramientas de asistencia al desarrollo de las dependencias del motor. [Arquitectura](docs/arquitectura.md#tecnologías-y-estructura)
- Mantén módulos pequeños con responsabilidades claras. Justifica las refactorizaciones y las dependencias externas por una necesidad de la tarea. Prefiere soluciones sencillas que admitan ampliaciones. [Simplicidad y mantenimiento técnico](docs/principios-diseno.md#simplicidad-y-mantenimiento-técnico)
- Separa los datos de cada país de las reglas compartidas. Usa identificadores estables, deriva los datos de su fuente principal y da a los valores, modificadores y efectos una función verificable en la simulación.
- Las actuaciones ordinarias deben reutilizar las consultas constitucionales compartidas y respetar las disposiciones vigentes. Distingue legalidad, funcionamiento institucional y cumplimiento efectivo. Los resultados dependen de la simulación y del contexto. [Constitución](docs/constitucion.md)
- Las instalaciones usan el empleo y el VAB de su actividad existente. Distingue reservas, capacidades y flujos, y conserva la unidad y el periodo de los datos físicos y monetarios.
- Las empresas ordinarias se representan por actividad y región. Conserva una identidad por empresa destacada y concilia sus cuentas con el empleo, el VAB y los balances físicos existentes. Comprueba autoridad, titularidad efectiva, financiación y plazo antes de aplicar intervenciones. [Empresas](docs/empresas.md)
- Mantén la simulación mundial asimétrica. Desarrolla el detalle en el país jugable y los agregados autónomos en el resto. Usa `playerNationId` y conecta los efectos en ambos sentidos. [Comercio y economía mundial](docs/comercio-y-economia-mundial.md)
- La historia emerge de las decisiones, la iniciativa de los actores, los sistemas y los acontecimientos nacionales e internacionales. Integra los sucesos en el calendario común con semilla, condiciones, periodos de recuperación y consecuencias verificables. [Acontecimientos](docs/acontecimientos.md)
- Registra cada movimiento público una sola vez en [Hacienda](docs/hacienda-publica.md). Las leyes fijan tipos y obligaciones. Los cierres usan bases efectivas, conservan atrasos y concilian la caja con cobros y pagos. Separa principal, intereses, activos y compromisos. Consolida flujos y conserva los saldos finales. Mantén la financiación administrativa separada del procedimiento legislativo y evita introducir un presupuesto anual sometido a votación.
- Separa demanda final e intermedia, oferta local y comercio exterior. Concilia producción, ventas, excedentes, importaciones y déficit aunque una actividad aún no exista. Al calibrar, contrasta varias semillas y escenarios controlados con [las pruebas de consolidación](docs/fase-7.1.md).
- Conserva propuestas, autor y mensajes originales. Vincula cada acción con la evaluación vigente. Las obras reservan personal por cualificación y frente territorial, comparten los balances físicos y solo entregan la infraestructura al completar todos los frentes.
- Respeta la [dimensión personal del poder](docs/poder-corrupcion-y-patrimonio.md). Distingue hechos, pruebas y conocimiento público. Reutiliza el [motor de casos judiciales](docs/justicia.md#seccion-justicia-casos) para expedientes excepcionales y fundados, con identidades históricas y límites de retención. El patrimonio y el motor de corrupción conservan sus propios encargos pendientes. Mantén separadas las cuentas personales, del partido y públicas.
- Haz interpretable la complejidad. Comparte las cifras entre indicadores y fichas. Muestra periodo, unidad, origen, incertidumbre y comparaciones útiles para decidir. [Indicadores y gráficos](docs/interfaz.md#seccion-indicadores-y-graficos)
- **Trazabilidad de los datos:** principio básico obligatorio. Cada dato relevante nuevo o modificado debe explicar su origen y los factores reales de su valor mediante un tooltip al pasar el ratón, sin añadir información permanente innecesaria. Deriva la explicación del mismo cálculo o registro del motor, muestra contribuciones y unidades cuando sean atribuibles, distingue niveles, variaciones y previsiones, y no inventes desgloses ni reveles información oculta. Reutiliza el patrón común y verifica la coherencia entre el dato y su explicación. Extiende la cobertura progresivamente dentro del alcance autorizado. [Principio permanente](docs/principios-diseno.md#trazabilidad-de-los-datos-y-explicaciones-contextuales).
- Las transformaciones estructurales son progresivas. Distingue anuncio, reacción, recursos comprometidos, ejecución y resultado efectivo. Reparte las cuotas entre todas las empresas de una actividad y su tejido residual. [Inversión extranjera](docs/comercio-y-economia-mundial.md#seccion-inversion-extranjera) · [Turismo](docs/comercio-y-economia-mundial.md#seccion-turismo)
- Genera nombres solo al crear entidades ficticias mediante el motor local de `src/game/naming/`. Usa la semilla de campaña, un identificador estable y el registro de nombres existentes. Conserva los nombres iniciales y guardados. Separa las convenciones culturales de la nacionalidad y de los atributos personales. Al ampliar los diccionarios, documenta las fuentes y comprueba la cobertura y las colisiones. [Identidades](docs/personalidades.md#seccion-generacion-de-identidades)
- Conserva hasta 24 cierres mensuales y 30 ejercicios cerrados de estadísticas ordinarias en el calendario de campaña. Aplica la retención después de consolidar y conserva límites inferiores, referencias iniciales, obligaciones, entidades y hechos relevantes. [Conservación de históricos](docs/fase-8.1.md#conservación-de-históricos)
- Integra cada proceso con el reloj de juego y sus distintos modos de avance. Las partidas actuales son de prueba. Reserva las migraciones extensas de partidas para solicitudes expresas.
- Comparte el motor de proyectos entre ministerios. Aplica las mismas reglas a infraestructuras iniciales y nuevas, conserva sus coordenadas geográficas y representa en el mapa los elementos de escala estratégica.
- Toda actuación pública susceptible de aplicarse territorialmente debe ofrecer gestión nacional automática basada en necesidades y, cuando proceda, intervención territorial expresa con las mismas reglas, costes, recursos y consecuencias. La transformación histórica se refleja en los estados y capacidades actuales; conserva solo datos útiles para simulación, consulta o memoria política. [Gestión territorial](docs/mapa.md#seccion-gestion-territorial)
- En cada nueva cartera especializada, incorpora desde el principio las obras agregadas, dotaciones y servicios regionalizables al modelo D-163: líneas presupuestarias comunes, registro de servicios, necesidades, medida real, pago local y accesos compartidos. No crees un segundo sistema territorial ni añadas controles sin efectos. La gestión nacional automática debe ser suficiente. Es un criterio de aceptación obligatorio, no una ampliación opcional posterior. Consulta la [guía de incorporación de servicios](docs/mapa.md#seccion-gestion-territorial-incorporar-una-nueva-cartera-o-servicio).
- Evalúa en el diseño y la aceptación de cada fase la iniciativa autónoma, la repercusión pública, la memoria política y la comprensibilidad. Registra las conexiones con los sistemas actuales y las dependencias futuras. Reutiliza las evaluaciones, el registro de iniciativas y los canales existentes. Fundamenta los avisos en datos de la partida y limita las repeticiones. [Criterios de aceptación](docs/principios-diseno.md#revisión-de-diseño-y-aceptación) · [Iniciativas](docs/iniciativa-y-demandas.md) · [Presidencia y sociedad](docs/presidencia-y-sociedad.md)
- Limita los cambios al alcance solicitado. Realiza commits, publicaciones en GitHub u operaciones destructivas solo con autorización.
- Atribuye la valoración de los resultados sostenidos al titular competente. Usa cierres comparables, conserva la referencia heredada y limita los efectos correlacionados. La persistencia y la recuperación deben ser graduales y trazables. [Responsabilidad por los resultados sostenidos](docs/principios-diseno.md#responsabilidad-por-los-resultados-sostenidos)

## Priorización, control del alcance y finalización

- Distingue cuatro niveles orientativos de intervención: (1) profundidad jugable y nuevas decisiones significativas, (2) coherencia, integridad y equilibrio de la simulación, (3) usabilidad y comprensión de la información, y (4) pulido artístico y mejoras secundarias. Este orden orienta prioridades sin impedir corregir problemas urgentes de interfaz, mantenimiento o arquitectura.
- Antes de plantear una nueva funcionalidad o intervención, valora si aporta decisiones interesantes al jugador, si resuelve un problema observado en partidas, si es requisito para otros sistemas, cuál es su coste de implementación, mantenimiento y validación, y si puede aplazarse sin perjudicar el desarrollo.
- Una idea interesante no constituye por sí sola una prioridad ni autorización para implementarla. Evita la expansión innecesaria del alcance de los encargos, registra las propuestas secundarias para revisiones futuras sin interrumpir la hoja de ruta y no alteres el orden de las fases aprobadas sin autorización expresa de Jorge.
- Una intervención se considera terminada cuando cumple sus objetivos funcionales y visuales aprobados, conserva la integridad del proyecto y supera las validaciones correspondientes. No prolongues indefinidamente una tarea con mejoras menores aplazables; distingue entre defectos que impiden cerrar, regresiones que deben corregirse, mejoras convenientes pero aplazables y preferencias estéticas menores, registrando solo mejoras pendientes con valor real.

## Herramientas de depuración

- Mantén Debug como módulo auxiliar, localizado, desacoplado y eliminable. Puede utilizar motores ordinarios. Los motores funcionan de forma independiente, sin procesos periódicos, históricos adicionales, estructuras persistentes ni cálculos permanentes para Debug. Las herramientas se ejecutan bajo demanda y su código queda fuera de las compilaciones públicas. La retirada del módulo permite conservar todas las funcionalidades jugables. [Arquitectura de Debug](docs/debug.md)
- Cuando una mecánica relevante dependa del azar, de condiciones excepcionales o de periodos largos, incorpora una herramienta al registro común si facilita comprobarla. Reutiliza el motor y comprueba sus consecuencias dentro del juego. Reserva las herramientas para recorridos que aporten valor más allá de la comprobación ordinaria. Complementan las pruebas automatizadas.

## Plataforma objetivo y resolución de pantalla

- Mandate se diseña prioritariamente para ordenadores de escritorio y portátiles, con ratón y teclado. La resolución de referencia es 1920 × 1080; conserva una experiencia funcional en 1366 × 768 y otras resoluciones habituales de escritorio.
- Mantén una adaptación razonable de las ventanas al espacio disponible en escritorio, sin dedicar trabajo a diseños específicos para teléfonos o tabletas.
- No implementes variantes móviles ni realices pruebas de viewports móviles salvo petición expresa del usuario. La adaptación móvil queda aplazada y no es un requisito de aceptación actual.
- Esta directriz prevalece sobre las recomendaciones de adaptación móvil de las skills utilizadas.

## Comprensión y navegación del jugador

- **Asesoramiento fiable:** la competencia de los personajes afecta a su gestión y a los resultados de sus tareas. La información que recibe el jugador mediante ministros, futuros vicepresidentes y otros interlocutores conserva la misma calidad con cualquier titular. Da consejos, advertencias y explicaciones con datos fiables, destinos concretos y los límites de conocimiento vigentes. Aplica la regla en el asesoramiento, Consejo rápido y bandeja de entrada.
- **Indicadores sintéticos:** muestra la cifra principal, ofrece un tooltip breve para interpretarla y abre un desglose contextual cuando haya varios factores que explicar. El desglose comparte el cálculo que produce el dato y conserva sus ponderaciones, límites y periodo. [Principios](docs/principios-diseno.md#trazabilidad-de-los-datos-y-explicaciones-contextuales)

- **Criterio obligatorio:** diseña para un jugador que desconoce Mandate. Armoniza denominaciones, explica significado, unidad, periodo, causas conocidas y actuaciones reales; evita lenguaje interno sin explicación. Cada enlace de actuación debe abrir su destino exacto, no un ministerio genérico. Si no existe actuación directa, indícalo. Comprueba en navegador el recorrido detectar → comprender → decidir → actuar → evaluar, con retorno contextual, y documenta evidencia y limitaciones. El manual no sustituye la orientación del juego. [Principio](docs/principios-diseno.md#comprensión-de-la-simulación-y-capacidad-de-actuación).

## Comprobaciones

Al modificar la lógica, añade o actualiza las pruebas pertinentes. Comprueba los recorridos afectados y las funcionalidades previas relacionadas. Ejecuta las comprobaciones de tipos y compilación disponibles y verifica el avance normal y acelerado cuando corresponda. Busca duplicidades, referencias inválidas y estados incoherentes. Informa únicamente de las comprobaciones realizadas y de su resultado.

## Mantenimiento y cierre

- Consulta el [índice documental](docs/README.md). Amplía preferentemente el documento temático existente; crea otro solo cuando el sistema tenga entidad propia. Conserva decisiones, estados y referencias históricas.

- Al implementar una funcionalidad, actualiza su estado en el [roadmap](docs/roadmap.md). Al aprobar o modificar un diseño, actualiza el [registro de decisiones](docs/decisiones.md) y conserva el vínculo entre la decisión sustituida y la vigente.
- Documenta los cambios de estructura técnica y sus limitaciones en [Arquitectura](docs/arquitectura.md). Actualiza el documento especializado de cada mecánica afectada y la guía de [Interfaz](docs/interfaz.md) cuando cambien las convenciones visuales.
- Actualiza las secciones afectadas y corrige las descripciones que hayan quedado obsoletas. Conserva la visión y los principios permanentes salvo instrucción expresa.
- **Mantenimiento técnico continuo:** el mantenimiento debe ser una práctica habitual del desarrollo. Al sustituir componentes, estilos CSS, funciones, recursos o dependencias, retira los restos cuya falta de uso quede confirmada dentro del mismo encargo o en revisiones acotadas, siempre con evidencias y validaciones completas, sin emprender refactorizaciones generalizadas ni eliminar elementos de uso incierto o compatibilidad pendiente.
- Al cerrar una tarea, indica los cambios, los archivos creados o modificados, las decisiones técnicas relevantes, las pruebas y resultados, las limitaciones, los pendientes y la documentación actualizada.

## Cobertura pública y cifras de diseño

- Todo acontecimiento público relevante debe tener cobertura comprensible en los canales existentes. La prensa es el canal principal: publica preferentemente en las primeras 24 horas simuladas y nunca después de 48 horas desde que el hecho se hace público. No publiques hechos reservados antes de su revelación; después, distingue la fecha de publicación de la fecha o periodo del hecho, solo si son conocidos. Separa cobertura y repercusión política, reutiliza identidades y no dupliques noticias ni llenes la crónica de operaciones rutinarias. [Principio](docs/principios-diseno.md#cobertura-informativa-y-cifras-acordadas).
- Las cifras, rangos, ponderaciones, probabilidades y plazos aprobados por Jorge son referencias de implementación. Si las pruebas aconsejan modificarlos, documenta los resultados y propone el ajuste antes de cambiarlo.

## Patrimonio y negociación

- Sigue el [diseño aprobado de patrimonio y negociación](docs/patrimonio-y-negociacion.md). La profundidad surge de combinar opciones, no de multiplicar controles o datos. Reutiliza el motor común de reuniones, relaciones y compromisos para nuevas negociaciones; no crees motores paralelos. Implementa por etapas autorizadas.
- Toda personalidad elegible comparte Conversación, Propuestas y Compromisos. La especialidad amplía las opciones y el relevo conserva la identidad. Cada elemento de Propuestas identifica quién puede actuar y qué motor ejecuta y verifica sus términos. Preserva el borrador y la disposición de la cita sin duplicar registros ni revelar atributos reservados. [D-196](docs/decisiones.md#d-196) · [Catálogo](docs/propuestas-y-negociacion.md)
- El retrato abre la ficha común, separada de la reunión vigente. La ficha deriva sus datos del motor y representa los rasgos reservados con un estado neutro. Las actuaciones negociables comparten Propuestas y distinguen facultad de interés. Usa jerarquía, iconos, magnitudes, botones y tooltips para conservar el acceso inmediato a la información básica. Verifica los recorridos y la presentación en ambos tamaños de escritorio. [D-197](docs/decisiones.md#d-197) · [Personalidades](docs/personalidades.md)
- D-186: advertir antes de actuaciones ilegales con lenguaje sencillo. Todo acto de corrupción cometido aumenta la real; la percibida no tiene subida inmediata obligatoria. Separar hecho, ejecución, conocimiento y publicidad, sin duplicar movimientos ni consecuencias.

- D-187 concreta D-186: una sola evaluación probabilística por hecho corrupto cometido, creciente con corrupción real acumulada, determinista y sin tercer indicador ni riesgo numérico visible. Consultar el diseño antes de implementar.

- D-188: solo la corrupción percibida tiene consecuencias sociales y políticas directas. La real alimenta posibles descubrimientos, sin omnisciencia ni condenas por índice. Conservar costes materiales observables y reglas judiciales vigentes.

## Bienestar personal y estabilidad visual (D-189–195)

- Consultar [bienestar personal](docs/bienestar-personal.md). Mantener dimensiones y posición coherentes entre secciones de una ventana; contenido desplazable y adaptación a escritorio, sin rigidez universal.
- Una fuente de verdad para atributos propios, HUD y ficha. Preferir saturación, rendimientos decrecientes y recuperación temporal frente a límites arbitrarios; persistencia compacta por identidad, sin reinicios explotables. Respetar límites naturales y privacidad NPC. Máximo 30 movimientos personales además de caducidad ordinaria, cuando se implemente D-195. No adelantar motores dependientes ni implementar sin encargo.

## Bienestar y patrimonio personal

- Consulta [bienestar](docs/bienestar-personal.md) para mantener salud, estrés y rasgos en la identidad del jugador. Reutiliza agenda, interrupciones, final ordinario y fuentes de trazabilidad. No añadas un registro paralelo ni reveles datos reservados de personalidades ajenas.
- Aplica beneficios de compra y uso cuando se ejecuten, con saturación común y tiempo simulado. Mantén hasta 30 movimientos efectivos durante 24 meses, sin que ese recorte altere saldos, activos ni obligaciones.
- Mantén estable el marco de cada ventana entre secciones, con desplazamiento interno y adaptación a escritorio antes que recentrado continuo. Respeta las duraciones, límites y exclusiones documentados.

## Registro de revisiones

Consultar [docs/revisiones/README.md](docs/revisiones/README.md) para observaciones de pruebas y equilibrio. Una revisión pendiente no autoriza cambios ni altera el encargo activo. Registrar hallazgos por tema y revisar por lotes con autorización de Jorge; separar evidencia, hipótesis y decisiones.

- D-185: todo elemento realizable y negociable, legal o ilegal, se integra en el motor común de reuniones, propuestas, contrapropuestas y compromisos. Advertir y simular consecuencias de lo ilegal; distinguir imposibilidad material. Diplomacia futura reutiliza el mismo motor con capacidades específicas. Secretos solo según conocimiento real; investigación avanzada aplazada. Consultar [alcance vigente](docs/patrimonio-y-negociacion.md#d-185--el-arte-de-negociar) antes de implementar.
