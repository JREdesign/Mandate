# Principios permanentes de diseño

Estos principios orientan el desarrollo de los sistemas descritos en el [modelo de simulación](simulacion.md). Los estados de desarrollo y las decisiones vigentes se registran en el [roadmap](roadmap.md) y el [registro de decisiones](decisiones.md).

## Prioridad de la experiencia jugable

> Mandate debe ser interesante de jugar antes de ser perfecto de contemplar.

La calidad visual importa y refuerza la inmersión, pero no debe retrasar indefinidamente el desarrollo de sistemas que aportan decisiones significativas, consecuencias verificables, profundidad y variedad a las partidas.

## Dirección artística y funcional: cuatro pilares

Referencia de diseño aprobada por Jorge el 25 de diciembre de 2026, a partir de la exploración de Ratecountry y de la identidad editorial propia de Mandate. Orienta las nuevas interfaces y las revisiones autorizadas; no implica una migración general inmediata.

- **Contraste contemporáneo:** fondos neutros, superficies claras cálidas y acentos vivos. La interfaz debe resultar moderna, atractiva y reconocible, sin depender siempre del azul petróleo y el dorado.
- **Riqueza informativa:** el color ayuda a comprender, distinguir y recordar los datos. Diferenciar categorías y series, conservar etiquetas y trazabilidad, y respetar la semántica favorable/desfavorable/neutra de D-205; no depender exclusivamente del color.
- **Personalidad editorial:** objetos reconocibles, ilustraciones y composiciones con carácter propio. La agenda y el periódico conservan su personalidad; la coherencia no exige que todas las ventanas tengan idéntico aspecto.
- **Ergonomía de escritorio:** ventanas adaptables cuando resulte útil, navegación contextual y continuidad del trabajo. Facilitar la lectura, la consulta y la actuación sin perder el contexto ni crear motores paralelos.

> La profundidad de Mandate debe estar en gobernar un país, no en aprender a manejar su interfaz.

> La coherencia visual no exige uniformidad cromática.

> La seriedad de la simulación no exige solemnidad en la experiencia de juego.

Evaluar las revisiones por utilidad, eficacia, comprensión, comodidad e identidad. La interfaz forma parte de la jugabilidad; la mejora artística también tiene valor, pero no debe desplazar indefinidamente el desarrollo de sistemas jugables. Véase [dirección artística de la interfaz](interfaz.md#dirección-artística-de-referencia).

## Trazabilidad de los datos y explicaciones contextuales

**Principio básico y permanente: todo dato relevante que ve el jugador debe permitirle comprender de dónde procede y por qué tiene ese valor.**

La explicación contextual mediante tooltip al pasar el ratón forma parte del diseño fundamental de Mandate, no es un complemento opcional. Aplicarla a los indicadores, cifras, porcentajes, tendencias y modificadores relevantes de todos los sistemas, sin sobrecargar las ventanas con información permanente. Mostrar la procedencia de la cifra, su unidad y periodo cuando corresponda, y los factores que realmente intervienen en el resultado.

Si el motor calcula un valor mediante contribuciones aditivas, mostrar su base y los ajustes positivos y negativos que reconcilian el resultado. Si emplea ponderaciones, multiplicadores, límites o evolución temporal, explicar el cálculo real sin fingir una suma. Distinguir el nivel actual, las causas de su cambio y las previsiones; identificar estimaciones y datos heredados. No revelar información oculta que el jugador no deba conocer.

Las explicaciones deben derivarse del mismo cálculo o registro del motor que proporciona la cifra: nunca inventar desgloses, atribuciones o fórmulas paralelas en la interfaz. Si no es posible atribuir exactamente un cambio, exponer únicamente lo justificable e identificar la limitación.

El tooltip será breve, legible, coherente con la estética del juego y accesible sin abrir otra ventana. Reutilizar un patrón común. Exigir esta trazabilidad al diseñar, implementar y validar indicadores nuevos o modificados, e incorporarla progresivamente a los existentes al trabajar cada sistema. No implica una reescritura masiva inmediata de todas las pantallas. [Cuaderno de diseño, sección 23](mandate-brainstorming-poder-territorio-identidad.md#23-tooltips-explicativos-y-trazabilidad-de-los-indicadores).

Los indicadores sintéticos requieren tres niveles de lectura. La cifra principal da cuenta del resultado. El tooltip breve explica lo que mide y sitúa su unidad y periodo. Cuando hay varios factores, una consulta contextual presenta el cálculo, sus ponderaciones y límites, y la evolución que puede verificarse en el registro.

## Calidad de la información y competencia de los personajes

> **El jugador debe tener dificultades para gobernar un país, no dificultades para comprender el videojuego con el que está gobernándolo.**

Mandate es un videojuego, no una hoja de cálculo. La dificultad nace de las decisiones, los conflictos de intereses, las restricciones y las consecuencias de gobernar, nunca de ocultar información que el jugador legítimamente puede conocer ni de complicar su acceso. La interfaz facilita la comprensión sin eliminar la incertidumbre, los secretos ni los límites de conocimiento de la simulación.


**La competencia de los personajes afecta a su gestión y a los resultados de las tareas que desempeñan. La calidad de la información que el juego proporciona al jugador es independiente de esa competencia.**

Los ministros, futuros vicepresidentes y demás interlocutores ofrecen información fiable, comprensible y útil en el asesoramiento ministerial, Consejo rápido, la bandeja de entrada y las advertencias. Las oportunidades, explicaciones y recomendaciones se sustentan en datos a los que el jugador tiene acceso. Se respetan los límites de conocimiento y el carácter reservado de los hechos.

Ante idénticas condiciones e información disponible, un ministro con competencia 1/100 debe proporcionar los mismos avisos, oportunidades, recomendaciones y Consejo rápido que uno con competencia 100/100. La competencia puede afectar a los plazos, la eficiencia y las magnitudes de la gestión conforme a las reglas vigentes, pero nunca a la detección, disponibilidad, prioridad o calidad de la asistencia ministerial. Las diferencias indirectas debidas a resultados de gestión distintos son legítimas. Esta regla es obligatoria para todas las carteras presentes y futuras y prevalece sobre cualquier interpretación de la iniciativa autónoma que degrade la asistencia al jugador.

## Transformación territorial

Toda actuación pública susceptible de aplicarse territorialmente debe admitir una gestión nacional automática basada en necesidades y, cuando corresponda, intervención territorial expresa. Ambas modalidades comparten recursos, reglas, costes y consecuencias. La evolución histórica se aprecia en los estados y capacidades actuales; no hace falta conservar cada operación si no aporta valor a la simulación, la consulta o la memoria política. [D-163 · Gestión territorial](mapa.md#seccion-gestion-territorial). D-164 convierte la incorporación al modelo común en criterio obligatorio de aceptación de cada nueva cartera especializada; no se pospone para una refactorización posterior. No regionalizar artificialmente servicios sin capacidad o datos territoriales.

Al volver a un territorio tras años de partida, el jugador debe poder reconocer cómo han cambiado sus ciudades, industrias, infraestructuras, economía, población y sociedad. Representa las transformaciones acumuladas en el mapa y las series históricas con el detalle adecuado a cada entidad. Las obras de escala estratégica tienen una localización y las ordinarias se reflejan en los agregados territoriales. [Visión](vision.md) · [Atlas](mapa.md)

## Profundidad en la simulación, sencillez en la gestión

> Complejidad en la simulación, simplicidad en la gestión.

La dificultad surge de gobernar, tomar decisiones y afrontar sus consecuencias. El jugador fija prioridades e interviene con las herramientas del Gobierno sin quedar abrumado por cifras, menús o procedimientos innecesarios. El motor gestiona los parámetros y la operación cotidiana mediante reglas compartidas y agregados adecuados. Los ministerios comparten la ejecución de proyectos, y las instalaciones iniciales y nuevas se rigen por las mismas reglas operativas. [Construcción e infraestructuras](construccion-infraestructuras.md) · [Interfaz](interfaz.md#profundidad-informativa)

La profundidad se mide por las situaciones y consecuencias que produce la simulación, no por el número de controles, indicadores o personajes visibles. Priorizar una lectura inmediata reducida, detalle voluntario y asesoramiento basado en datos; reutilizar colectivos existentes antes de crear nuevos representantes. [Interior, diseño](interior.md#seccion-interior-diseno-1-cartera-y-profundidad-informativa)

## Interconexión de sistemas

La economía, la política, la sociedad, el territorio, los recursos, la tecnología, las instituciones y las relaciones internacionales se influyen mediante causas identificables. Una crisis energética puede elevar costes y reducir producción y empleo, y esos resultados pueden aumentar la preocupación ciudadana. Al conectar sistemas, justifica qué cambia, por qué y en qué plazo. Evita multiplicadores arbitrarios, efectos duplicados y retroalimentaciones descontroladas. [Modelo de simulación](simulacion.md#integración-política-y-social)

El desarrollo depende de la financiación, los trabajadores y su cualificación, los materiales, la energía, las infraestructuras, la tecnología, la demanda y la capacidad institucional. La simulación identifica qué limita cada actividad y cómo evoluciona con el tiempo. Los beneficios de una red dependen de sus enlaces funcionales y de las alternativas disponibles. La actividad efectiva de las instalaciones determina su aportación productiva y su presión ambiental. La autosuficiencia eléctrica y la independencia energética se evalúan por separado. [Construcción](construccion-infraestructuras.md) · [Recursos y energía](recursos-energia-medioambiente.md)

Distingue propuesta, aprobación, entrada en vigor, ejecución material y reacción. En el modelo acordado, las leyes ordinarias entran en vigor al aprobarse y su aplicación avanza según la medida, el presupuesto, las instituciones y la capacidad administrativa. La popularidad, la eficacia y el grado de aplicación se evalúan por separado, con ritmos propios. [Modelo de simulación](simulacion.md#integración-política-y-social)

Cada magnitud tiene una fuente principal. Personas, partidos, organizaciones, empresas, instituciones, países y territorios conservan su identidad al aparecer en varias fichas o cambiar de rol. Sus acciones dependen de competencias, responsabilidades, afiliaciones y circunstancias. Comparte las referencias y la lógica entre pantallas y ministerios. [Arquitectura](arquitectura.md)

## Libertad política y resultados abiertos

En economía, las disposiciones constitucionales delimitan las actuaciones admisibles. La propiedad efectiva y los resultados siguen de las decisiones, el trabajo, el abastecimiento, la financiación y los costes de cada actividad. La gestión empresarial cotidiana se simula de forma autónoma. [Empresas](empresas.md)

El jugador puede transformar el país según sus prioridades, convicciones y estrategia. La prosperidad, la libertad, la estabilidad, la legitimidad y el bienestar se evalúan en dimensiones distintas. Democracias y regímenes autoritarios, así como economías liberales e intervencionistas, pueden prosperar o atravesar crisis según sus decisiones, instituciones, recursos y circunstancias. La afinidad con una medida depende de varias dimensiones políticas y de los intereses y circunstancias de cada actor. [Visión](vision.md#libertad-para-transformar-el-país)

La Constitución fija las competencias, los derechos y los procedimientos que rigen las actuaciones ordinarias. Distingue la legalidad, el funcionamiento de las instituciones y el cumplimiento efectivo. Modela las libertades económicas y políticas como dimensiones independientes de los resultados materiales. Al transformar un régimen, conserva las identidades y el historial, y establece una transición coherente para los cargos, las decisiones pendientes y el calendario. [Constitución](constitucion.md)

## Historia emergente

Cada partida genera su trayectoria a partir de las decisiones del jugador, las actuaciones de otros actores, el estado del país y los acontecimientos internos e internacionales. Las circunstancias de la partida deben dar lugar a nuevas situaciones y permitir que un mismo escenario inicial produzca historias diferentes. Conserva los hitos y las referencias necesarias para reconstruir esa trayectoria, usando agregados que mantengan viable una campaña de décadas. [Visión](vision.md#cada-partida-debe-generar-su-propia-historia) · [Arquitectura](arquitectura.md)

## Iniciativa autónoma

Las personalidades, organizaciones, instituciones y países deben poder detectar problemas y oportunidades, defender intereses, proponer, asesorar, pedir, negociar, discrepar y reaccionar ante decisiones o ante la inacción del Gobierno. Una misma situación puede originar iniciativas contrapuestas, fundamentadas en datos de la partida y en la competencia y los intereses de cada actor. Reutiliza el registro y las evaluaciones comunes, dosifica las comunicaciones y comprueba la resolución mediante resultados. La Presidencia elige qué priorizar, estudiar o rechazar. [Iniciativa y demandas](iniciativa-y-demandas.md)

Los personajes son actores autónomos, no herramientas controladas por el jugador. La interlocución es bidireccional y contextual: pueden iniciar peticiones, negociar, expresar apoyo o rechazo, esperar o guardar silencio. Una circunstancia abre oportunidades ponderadas, no una secuencia automática; aplicar probabilidades reproducibles y límites de frecuencia. Separar relaciones privadas, competencias, posiciones públicas y acuerdos; permitir consecuencias y memoria de los compromisos. [Interior, diseño de interlocución](interior.md#seccion-interior-diseno-7-interlocución-bidireccional-y-autonomía--aplicación-transversal)

## Repercusión pública y mediática universal

Evalúa la dimensión mediática, pública, social y política de toda actuación gubernamental. El criterio abarca leyes, presupuestos, obras, nombramientos, reuniones, acuerdos y otras actuaciones de cualquier ámbito. La cobertura puede ser favorable, desfavorable o informativa. Los actores pueden respaldar, criticar o ignorar un mismo hecho según sus intereses, la información disponible y las circunstancias.

La relevancia, el alcance y la frecuencia dependen del contexto. Las actuaciones menores pueden agruparse. Los hechos confidenciales llegan al público cuando se divulgan por un cauce pertinente, como un comunicado o una filtración. Los rumores se identifican como tales. La cobertura puede dejar la popularidad intacta. Las reacciones pueden ser inmediatas o diferidas, y sus efectos temporales o persistentes. [Presidencia y sociedad](presidencia-y-sociedad.md#repercusión-pública-y-mediática)

## Memoria política de la sociedad

Distingue cobertura mediática, reacción inicial, consecuencias materiales, memoria política y comportamiento electoral. Una decisión relevante puede seguir influyendo en la confianza, las demandas o el voto mucho después de su reacción inicial. La valoración de los colectivos puede cambiar de signo a medida que se conocen los resultados. El alcance y la duración del recuerdo dependerán de la importancia del hecho, los resultados y los intereses de los afectados.

Las noticias ordinarias conservan su ventana de tres meses de calendario. La futura memoria conservará consecuencias relevantes mediante agregados compactos por colectivos, con persistencia propia. Las fórmulas, los plazos y la influencia sobre las elecciones quedan pendientes de diseño. [Presidencia y sociedad](presidencia-y-sociedad.md#memoria-política-pendiente)

## Responsabilidad por los resultados sostenidos

El Gobierno responde políticamente por sus decisiones, por los resultados sostenidos de su gestión y por los problemas que deja sin resolver. El tiempo y la gravedad determinan la valoración. La continuidad de un problema puede desgastar el apoyo, y una mejora real y prolongada puede recuperarlo o aumentar la confianza.

La responsabilidad parte de lo que recibe cada titular y sigue su trayectoria mientras permanezca en el cargo. Las consecuencias se desarrollan gradualmente, tienen límites proporcionales y pueden revertirse con mejoras verificables. El jugador puede ensayar políticas cuyos resultados tarden en manifestarse. Los indicadores y canales habituales explican el deterioro o la recuperación a medida que se conocen. [Valoración de la gestión](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida)

## Comprensibilidad y profundidad accesible

El jugador debe poder entender qué está ocurriendo, cuáles son sus causas principales, a quién afecta, qué herramientas tiene y qué puede esperar al usarlas. La información orienta la decisión y deja espacio a prioridades distintas. Señala la incertidumbre de las estimaciones y distingue los datos de las interpretaciones. Identifica los valores ficticios y los coeficientes de equilibrio como parámetros configurables de simulación.

1. **Información inmediata.** Indicadores principales, acontecimientos importantes, avisos y tendencias relevantes.
2. **Información detallada.** Causas, informes, históricos, diferencias territoriales y valoraciones por colectivos que el jugador puede consultar cuando las necesite.
3. **Simulación interna.** Fórmulas, ponderaciones, probabilidades, restricciones, relaciones y parámetros que gestiona el motor.

Los indicadores, las noticias, los históricos, las evaluaciones y el asesoramiento de ministros, Jefatura de Gabinete y otras personalidades explican los resultados con el detalle adecuado a cada decisión. [Interfaz](interfaz.md#profundidad-informativa) · [Presidencia y sociedad](presidencia-y-sociedad.md)

## Equilibrio de navegación e identidad de videojuego

La interfaz de Mandate debe transmitir la sensación de jugar a un videojuego de estrategia, no de utilizar una aplicación administrativa o un panel financiero SaaS. La profundidad de la información se consigue mediante una jerarquía clara y accesos voluntarios al detalle, no mediante la acumulación de contenido en una misma ventana.

Usa con moderación los recursos de navegación según la naturaleza del contenido: desplegables para detalles breves o complementarios cuando faciliten la consulta; iconos y enlaces reconocibles para accesos concretos; ventanas independientes para fichas, expedientes, negociaciones e informes con entidad propia; pestañas para grandes ámbitos; tooltips para explicar datos. Los desplegables son válidos: evita su abuso y el anidamiento excesivo, sin sustituirlos indiscriminadamente por ventanas o iconos. Conserva la coherencia visual, la libertad artística y el acceso claro a las acciones. Aplica este criterio progresivamente al trabajar cada pantalla, sin ordenar un rediseño global. [Interfaz](interfaz.md#criterio-de-navegación)

La jerarquía, los iconos, las magnitudes y los estados hacen visible lo que importa en cada decisión. Las acciones principales usan botones reconocibles. Los datos básicos se consultan directamente y el detalle se explica con tooltips. Las fichas derivan del sistema responsable y representan la información reservada con estados neutros. La validación funcional y visual comprueba que las acciones tienen sentido, que el jugador puede encontrarlas y que el escritorio conserva una lectura clara. [D-197](decisiones.md#d-197) · [Ejemplo aplicado](personalidades.md)

## Principios de alcance mundial y temporalidad

- **Simulación asimétrica.** El país controlado concentra el detalle. Los demás mantienen su trayectoria agregada. Las interacciones modifican las posibilidades de ambas partes.
- **Historia emergente.** Combinar decisiones del jugador, iniciativa de los actores, dinámica del modelo y sucesos nacionales e internacionales. Vincular cada hecho al contexto que lo hace posible y a sus consecuencias.
- **Complejidad interpretable.** Mostrar cambios, magnitudes comparables y causas probables antes de ofrecer el detalle. Identificar cuándo faltan datos y qué valores son estimaciones.
- **Transformación progresiva.** Separar las expectativas y reacciones inmediatas de los recursos movilizados, la ejecución y los resultados. Una promesa de inversión puede acabar en apertura, retraso o desistimiento.

## Poder y responsabilidad personal

**La corrupción puede permanecer oculta, pero no carece de consecuencias.**

**La confianza pública tarda mucho más en recuperarse que en destruirse.**

**Los personajes pueden utilizar su poder y sus relaciones en beneficio propio, independientemente de las intenciones del jugador.**

**Power is earned.** La gestión, las relaciones y los compromisos cumplidos construyen poder que la partida debe reconocer. Todo aquello sobre lo que alguien tenga capacidad real de actuación, disposición o influencia puede incorporarse al mismo motor de negociación. La ley determina las responsabilidades y consecuencias. Las restricciones materiales determinan qué puede ejecutarse.

Distinguir la conducta, sus efectos materiales, la información de cada actor y las pruebas hechas públicas. Una acusación puede provocar incertidumbre sin acreditar un hecho. El diseño futuro de [poder, corrupción y patrimonio](poder-corrupcion-y-patrimonio.md) desarrolla estas reglas.

## Profundidad en la simulación y sencillez en la gestión

En [Hacienda](hacienda-publica.md) una decisión sencilla debe permitir anticipar qué se recauda o compromete, cuándo cambia la caja y qué resultados se pueden observar. Las preferencias de los actores y la eficacia de los servicios se evalúan por vías distintas. Una misma medida puede cambiar la renta disponible y la capacidad de financiar servicios en sentidos opuestos. El presupuesto agrega obligaciones y decisiones durante el ejercicio. Cada ley conserva su procedimiento propio.

La actividad ordinaria de Justicia será agregada, con casos individuales excepcionales para personalidades. No imponer cuotas de escándalos o condenas. La responsabilidad sigue a las personas y hechos, no al Gobierno por asociación. Mantener un elenco activo acotado por cargos y relevancia, archivar identidades históricas sin simularlas innecesariamente. Dos indicadores de corrupción, tres fases judiciales y cuatro resoluciones; patrimonio agregado de los demás y bienes detallados solo del jugador. [Justicia](justicia.md#seccion-justicia-diseno)

## Simplicidad y mantenimiento técnico

**Mandate debe ser complejo por lo que simula, no por cómo está programado.**

**No construir sobre defectos existentes. Corregir la base, reutilizar lo válido y eliminar lo sustituido.**

- Localiza el origen de cada problema en el cálculo, la función, el componente o el estilo que lo produce. Corrige allí la regla común y comprueba sus consumidores. Retira las sobrescrituras y excepciones que pierdan su función.
- Busca primero una implementación que puedas reutilizar directamente o ampliar en su origen. Conserva una única fuente para cada dato y comparte la lógica, los componentes y los estilos equivalentes. Crea archivos, capas y abstracciones cuando tengan una responsabilidad propia que justifique su coste de mantenimiento.
- Mantén el repositorio compacto. Codex es la herramienta principal de desarrollo. Gemini AI Studio permite continuar tareas acotadas de desarrollo y pulido cuando se agota la cuota de Codex. Procura que ambas herramientas puedan abarcar el código y retomar el trabajo. Agrupa responsabilidades próximas cuando resulte más claro y conserva los módulos que necesiten un límite propio.
- Comprueba las dependencias antes de eliminar funciones, propiedades, archivos o estilos. Incluye la limpieza comprobada dentro del alcance autorizado. La compatibilidad, la claridad y la integridad de la simulación tienen prioridad sobre la cifra de archivos.

## Modelo ministerial común

**Los ministerios comparten la arquitectura de gestión, navegación y presentación.** Cada cartera aporta sus competencias, su información y una identidad temática moderada. Los elementos con la misma función comparten componentes, estilos y comportamiento. Al especializar una cartera, se adapta el patrón aprobado y se retiran los estilos sustituidos una vez comprobado su uso. Las interfaces provisionales evolucionan conforme sus sistemas estén operativos, conservando las identidades institucionales y los accesos vigentes.

La plantilla universal presenta el ministerio, su titular y la valoración. En Resumen, sitúa el **Consejo del ministro** inmediatamente después de la valoración y antes de las pestañas. El Consejo destaca una recomendación fundamentada, con acceso contextual y a la consulta completa. Ante las mismas condiciones, cualquier titular ofrece la misma asistencia. [Principio de asistencia](#calidad-de-la-información-y-competencia-de-los-personajes)

Después de las pestañas, Resumen empieza con las cuentas comunes de la cartera. Siguen sus indicadores, áreas de competencia, seguimiento y consultas relacionadas. Las cuentas proceden de Hacienda y distinguen previsiones, compromisos, movimientos contabilizados y pagos. Hacienda abre su tesorería general en ese mismo lugar porque administra las cuentas consolidadas del Estado. Las carteras provisionales y las futuras heredan la misma jerarquía. [Presentación](interfaz.md#patrón-ministerial-común)

Legislación establece las reglas, Presupuestos financia los servicios, Construcción transforma el territorio y Resumen explica los resultados. Cada cartera adopta las pestañas de su competencia y comparte los mecanismos de interlocución, fichas legislativas y explicaciones contextuales. Una asignación administrativa complementa las obligaciones de la ley y se liquida en el libro de Hacienda. Construcción presenta primero las infraestructuras estratégicas localizadas, después las dotaciones agregadas y, al final, el seguimiento de las obras y operaciones. Cada cartera muestra las modalidades que puede gestionar. El inventario, la capacidad efectiva y la valoración del Gobierno evolucionan con lo que entra en servicio. [Transporte](transporte.md) · [D-144](decisiones.md) · [D-227](decisiones.md#d-227) · [Incorporación de carteras](arquitectura.md#incorporar-una-cartera-especializada)

En Interior, la lectura de la seguridad combina incidencia estimada, denuncias o detección, confianza y capacidad efectiva. El alcance de las potestades se explica junto con las condiciones legales y materiales de su aplicación. Los compromisos de una audiencia se comprueban en el expediente o el cierre correspondiente. [Interior](interior.md) · [D-149 y D-150](decisiones.md)

## Revisión de diseño y aceptación

Cada fase de desarrollo debe responder estas preguntas en el diseño y retomarlas al verificar sus criterios de aceptación.

1. ¿Cómo funciona el sistema dentro de la simulación?
2. ¿Cómo se relaciona con los sistemas existentes?
3. ¿Qué herramientas ofrece al jugador?
4. ¿Qué iniciativas autónomas pueden surgir de él?
5. ¿Qué personalidades y organizaciones pueden tener interés en intervenir?
6. ¿Qué acontecimientos pueden generar cobertura mediática?
7. ¿Qué repercusiones sociales, políticas o internacionales pueden producirse?
8. ¿Qué consecuencias relevantes podrían mantenerse en la memoria política?
9. ¿Cómo se explicarán las causas y consecuencias al jugador? ¿Permite cada dato relevante nuevo o modificado consultar su origen y los factores reales de su valor mediante un tooltip?
10. ¿Cómo se equilibra la profundidad con la facilidad de gestión?
11. ¿Cómo se evita duplicar efectos o mantener fuentes paralelas para los mismos datos?
12. ¿Qué está implementado y qué depende de sistemas futuros?

Registra las dependencias de las conexiones aplazadas y conserva una vía de integración mediante las referencias, el reloj y los sistemas compartidos. [Arquitectura](arquitectura.md#integración-entre-sistemas) · [Roadmap](roadmap.md)

## Cobertura informativa y cifras acordadas

La prensa es la vía principal para conocer acontecimientos públicos relevantes sin abrir cada ministerio. Publícalos preferentemente en 24 horas y en todo caso antes de superar 48 horas simuladas desde que se hacen públicos. Una noticia inmediata no fuerza el adelanto de una consecuencia política, económica o administrativa. Mantén reservados los hechos no revelados; si salen a la luz, distingue la publicación, la revelación y la fecha o periodo de los hechos cuando se conozca. No uses la popularidad como único criterio editorial, ni publiques operaciones de rutina o preparaciones técnicas de Debug. Una identidad común debe evitar noticias y efectos duplicados. Los mensajes privados son para interlocución y los avisos se reservan para casos que requieren atención. [Canales y cobertura](acontecimientos.md#plazos-y-canales-informativos)

Conserva las cifras, rangos, ponderaciones, probabilidades y plazos aprobados. Documenta cualquier discrepancia observada y presenta el ajuste para decisión de Jorge, sin sustituir el equilibrio acordado por iniciativa propia.

## Rendimientos decrecientes y recuperación temporal

D-194: preferir costes reales, saturación y recuperación gradual de eficacia frente a prohibiciones arbitrarias cuando sea coherente. Mantener límites naturales y evitar evasión por alternancia, recarga o repetición. Usar estado compacto y cálculo bajo demanda; no históricos ilimitados. Aplicar primero a bienestar personal y considerar en futuras mecánicas, sin modificar automáticamente sistemas existentes. [Diseño](bienestar-personal.md#7-d-194--saturación-decay-y-prevención-de-abusos).

## Bienestar personal sin tareas de rutina

La personalidad modifica consecuencias, no elimina decisiones. Comprar y disfrutar bienes puede mejorar las condiciones de vida sin garantizar la supervivencia. Prefiere costes de tiempo real simulado, saturación compartida y recuperación antes que prohibiciones arbitrarias. Salud, estrés y desglose de factores deben consultar el mismo estado del personaje, y la interfaz debe mantener la posición elegida al navegar entre secciones. [Etapa 1B](bienestar-personal.md).

## Conocimiento nacional, capas del mapa y futura armonización visual

> Los ministerios organizan las herramientas del poder. Estado de la nación organiza el conocimiento del país. La simulación conecta ambos.

D-201 a D-203 fijan el criterio permanente para presentar la situación del país en **Estado de la nación** sin duplicar sistemas de información y gestión:

- **Integración obligatoria en sistemas futuros:** cada nuevo sistema o ministerio que se incorpore a Mandate deberá evaluar qué resultados nacionales o territoriales relevantes conviene integrar en **Estado de la nación** (como materia nueva en `NATION_STATE_SUBJECTS` o dentro de una materia existente) y qué magnitudes territoriales deben añadirse al registro común de **Capas del mapa**, reutilizando siempre la fuente de verdad del motor.
- **Separación entre conocimiento y gestión:** **Estado de la nación** sirve para comprender cómo está el país y enlazar con el ministerio, la región o la capa del mapa adecuados; las decisiones legislativas, presupuestarias, constructivas o administrativas se mantienen en sus ministerios y ventanas propias.
- **Tres niveles de consulta:** comprender de un vistazo (cifra principal y visualización directa), explorar mediante relaciones y comparaciones (composición, evolución real, desglose territorial) e investigar bajo demanda en el detalle secundario (tablas y cifras exactas con trazabilidad).
- **Rigor de datos:** nunca se inventan históricos previos a la campaña, pirámides demográficas inexistentes ni indicadores pendientes sin motor real, ni se revela información reservada como la corrupción real oculta.
- **Armonización visual progresiva:** la identidad visual consolidada en la agenda presidencial ([D-210](decisiones.md#d-210)), **Crónica Nacional y Mundial** ([D-211](decisiones.md#d-211)), **Estado de la nación** ([D-201](decisiones.md#d-201)) y **Opinión pública** ([D-204](decisiones.md#d-204)) orienta la evolución hacia una estética editorial e institucional contemporánea diferenciada de una aplicación administrativa; debe alcanzarse progresivamente aprovechando futuras intervenciones funcionales, sin reconstruir simultáneamente todas las ventanas.

## Significado visual semántico frente al signo matemático

[D-205](decisiones.md#d-205) establece como principio permanente de interfaz que el color de cualquier magnitud, variación, tendencia o modificador causal expresa su **significado favorable, desfavorable o neutro** para la situación del país o del asunto, y nunca el signo aritmético `+` o `−` de forma mecánica:

- **Dirección explícita por magnitud:** cuando un valor menor es mejor (como *preocupación ciudadana*, *paro*, *criminalidad*, *déficit*, *deuda*, *estrés* o *corrupción percibida*), un incremento `+` o una tendencia al alza es **desfavorable** (rojo apagado) y una reducción `−` o bajada es **favorable** (verde apagado). Cuando un valor mayor es mejor (como *satisfacción*, *popularidad*, *estabilidad*, *ocupación* o *salud*), un incremento `+` es **favorable** y una reducción `−` es **desfavorable**.
- **Neutralidad de referencias y valores nulos:** las bases de partida (`Valoración de referencia`, `partida`, `base`) y las contribuciones nulas (`0`) se representan siempre en tono neutro y sin signo artificial, nunca coloreadas como mejoras ni deterioros.
- **No depender solo del color:** los signos reales (`+` / `−`), las flechas de tendencia, los rótulos y las barras mantienen su información literal para garantizar legibilidad sin apoyarse únicamente en el color.
- **Separación frente a colores categóricos:** los colores identificativos o categóricos (ejes ideológicos de la población, partidos políticos, ministerios, sectores productivos) utilizan paletas distintas a las de valoración favorable/desfavorable para evitar confundir pertenencia o distribución con juicio de valor.
- **Aplicación progresiva:** el criterio se aplica mediante tokens y utilidades compartidas desde **Opinión pública** y deberá respetarse en toda nueva ventana o revisión futura, sin obligar a reescribir de golpe pantallas existentes fuera del alcance autorizado.

## Transformaciones estructurales y dinámica política (D-207 a D-209)

**Mandate no juzga las decisiones del gobernante: simula sus consecuencias. A grandes transformaciones, grandes reacciones. La sociedad, las instituciones y los resultados determinarán su sentido.**

La neutralidad ideológica no implica neutralidad de consecuencias: distinguir legalidad, derechos efectivos, intereses, bienestar y valoración social. La magnitud, alcance, velocidad, contexto y acumulación de cambios condicionan la capacidad de reacción, que puede ser favorable, desfavorable o simultáneamente ambas entre distintos sectores. No equiparar automáticamente reformas económicas o migratorias con restricciones de derechos. No medir profundidad por número de leyes.

La popularidad debe tener recorrido efectivo, permitir recuperación y picos excepcionales, y constituir una oportunidad política temporal, sin garantizar respaldo electoral. El tiempo puede reducir reacciones inmediatas, pero no borra automáticamente agravios, derechos perdidos ni efectos materiales. La calma observable no equivale a aceptación. Las consecuencias institucionales deben emerger de mecanismos reales, no de un umbral de derrota arbitrario.

[Diseño pendiente y criterios](presidencia-y-sociedad.md#dinámica-política-y-social-pendiente) · [Revisiones](revisiones/README.md#rev-soc-001)

## Veracidad, trazabilidad y acceso contextual a la información

[D-211 a D-213](decisiones.md#d-211) fijan como principios permanentes para la información pública y la prensa de Mandate:

> Toda noticia de Mandate debe tener su origen en un hecho, actuación, declaración, reacción o situación realmente registrada por el motor del juego. La prensa comunica la simulación, no la inventa.

> Las noticias constituyen una fuente fundamental de información para el gobernante y un punto de acceso contextual a la simulación. Todo acontecimiento público debe permitir investigar sus protagonistas, causas y elementos relacionados, dentro de los límites de la información disponible para el jugador.

> La simulación genera la historia. La prensa cuenta la historia. El jugador interviene en la historia.

- **Origen trazable y adaptación a la simulación:** no todos los acontecimientos deben generar noticia, pero toda noticia debe estar respaldada por un hecho, indicador, expediente, obra, movilización o declaración real de la partida. Nunca se inventan despachos para rellenar portadas, completar columnas o forzar una frecuencia fija de publicación; la ausencia de noticias en un ámbito o periodo es un resultado válido. Consultar o publicar una noticia no duplica ni reaplica efectos de simulación.
- **Niveles de conocimiento y veracidad:** distinguir siempre entre (1) el **hecho realmente ocurrido**, (2) la **afirmación** realizada por una persona u organización, (3) la **información públicamente conocida**, (4) la **información no contrastada o rumor** (identificada de forma explícita y visible sin revelar anticipadamente su veracidad real) y (5) la **información reservada** (que no puede quedar expuesta mediante titulares ni enlaces contextuales).
- **Dirección artística editorial e institucional contemporánea:** la agenda presidencial de mano ([D-210](decisiones.md#d-210)) y **Crónica Nacional y Mundial** ([D-211](decisiones.md#d-211)) establecen una referencia de diseño editorial e institucional contemporáneo (marco petróleo oscuro, lectura sobre papel marfil, jerarquía tipográfica con serif, líneas finas y protagonismo de banderas y retratos reales) para futuras revisiones visuales. Este criterio orienta evoluciones graduales futuras y no autoriza por sí solo el rediseño general de todas las ventanas existentes.

## Comprensión de la simulación y capacidad de actuación

Mandate debe poder jugarse sin conocimientos especializados de economía, derecho, administración pública o ciencias políticas. La simulación puede emplear conceptos complejos y rigurosos, pero debe traducirlos en información comprensible, decisiones claras y consecuencias reconocibles. La profundidad del conocimiento debe ser una posibilidad, nunca una obligación.

- **Separar el mundo simulado de la interfaz del videojuego:** personajes, ministros, organizaciones, instituciones y periodistas deben hablar y escribir de forma natural, creíble y acorde con su papel, sin recitar fórmulas, porcentajes internos de cálculo ni registros del motor. Las ponderaciones, desgloses técnicos, ayudas contextuales, tooltips y enlaces directos hacia herramientas pertenecen a la interfaz del videojuego (por ejemplo, bloques de diagnóstico, desgloses visuales de factores y guías en ventanas de gestión), colocando cada información en el lugar y formato adecuados sin eliminar transparencia.
- Mantener una denominación inequívoca para cada concepto en mensajes, noticias, ministerios, indicadores, mapas y actuaciones. Distinguir magnitudes diferentes; reutilizar definiciones, pesos del motor y formateadores comunes sin duplicar fuentes de verdad.
- Comunicar con lenguaje natural, preciso y suficiente: significado, unidad, periodo, relevancia, causas conocidas y herramientas reales de intervención cuando proceda. Usar formato español coherente (separador de miles también en cuatro cifras, fechas completas en prosa narrativa y periodística frente a fechas compactas en tablas densas) y sustituir jerga interna como «al cierre» o «referencia ordinaria» por expresiones claras. No inventar causas ni revelar información reservada.
- Toda recomendación debe explicar qué propone y por qué; distinguir avisos informativos de actuaciones disponibles. Si no existe intervención directa o queda fuera del alcance vigente (por ejemplo, en la oposición), decirlo claramente.
- Los enlaces de actuación deben abrir la ventana, pestaña, apartado y elemento exactos que permiten consultar o intervenir, conservando el contexto de regreso y los borradores activos. Un destino genérico no satisface un enlace de actuación específico.
- La interfaz muestra lo necesario para jugar y ofrece las explicaciones adicionales cuando el jugador las solicita. Comprender el videojuego no debe exigir leer continuamente grandes cantidades de texto. [D-218](decisiones.md#d-218)

**Criterio obligatorio de aceptación:** recorrer las funcionalidades nuevas o modificadas desde la perspectiva de un jugador sin conocimientos previos: detectar, comprender, decidir, actuar y evaluar. Verificar en navegador los destinos concretos y la claridad de textos y controles, además de las pruebas técnicas. Registrar evidencia, limitaciones y recorridos no comprobados; no declarar cumplido el criterio solo porque compile.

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
