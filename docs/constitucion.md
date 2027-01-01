# Constitución y fundamentos del Estado

La Constitución es la norma fundamental de cada país jugable. La campaña permite cambiar las instituciones, las libertades y el marco económico mediante reformas compatibles entre sí. Las disposiciones determinan qué potestades existen y qué actuaciones admite su marco jurídico. El cumplimiento de los derechos, la actuación de las instituciones y las condiciones materiales dependen de sus sistemas de simulación. [Visión](vision.md#libertad-para-transformar-el-país) · [Principios](principios-diseno.md#libertad-política-y-resultados-abiertos)

## Configuración española y catálogo

Los marcos de ayudas, exoneraciones y recargos de [Economía](economia.md#legislación-y-presupuestos) se tramitan mediante el cauce legislativo ordinario. La autoridad ejecutiva aplica los programas autorizados por esos marcos. La titularidad de las actividades estratégicas se rige por el artículo 32 y prevalece sobre la ley ordinaria. Un cambio de cotización por cuenta propia utiliza la misma facultad fiscal que las otras cotizaciones.

España inicia el 1 de enero de 2027 como monarquía parlamentaria descentralizada, con Felipe VI como jefe del Estado y Alejandro Serrano como presidente ficticio del Gobierno. El perfil mantiene el escenario económico, territorial y político de partida. La cámara jugable representa al Congreso con 350 escaños. El requisito inicial uniforme de dos tercios es una regla de Mandate. La Constitución española real contempla procedimientos distintos en sus artículos 167 y 168. El perfil toma como fecha de inicio del reinado la proclamación de Felipe VI el 19 de junio de 2014. Las características simuladas de las personalidades y el resto de parámetros de juego corresponden al escenario. [Constitución española en el BOE](https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229) · [Biografía de Felipe VI en la Casa Real](https://www.casareal.es/ES/FamiliaReal/ReyFelipe/Paginas/biografia.aspx)

El catálogo universal reúne 34 artículos en seis títulos. Cada artículo tiene una sola alternativa vigente y el perfil de cada país elige su configuración inicial. Las tablas marcan en **negrita** la disposición inicial española e indican el alcance actual de cada artículo. [Catálogo](../src/game/constitution/catalog.ts) · [Perfiles nacionales](../src/game/constitution/profiles.ts)

### I. Organización del Estado

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 1. Forma del Estado | **Monarquía**, república | Identifica el cargo y abre la transición cuando cambia la forma. |
| 2. Designación del jefe del Estado | **Sucesión hereditaria**, elección popular, elección parlamentaria, designación por una institución del Estado | Comprueba los requisitos de la designación y permite cubrir interinamente una vacante. |
| 3. Poderes del jefe del Estado | **Poderes representativos y ceremoniales**, poder ejecutivo compartido, dirección del poder ejecutivo, plenos poderes de gobierno | Determina quién puede ejercer la decisión ejecutiva directa. |
| 4. Designación del jefe del Gobierno | **Elección por el Parlamento**, elección popular directa, nombramiento por el jefe del Estado, unificación con la jefatura del Estado | Fija el origen de la autoridad. La designación electoral usa el resultado efectivo en la Fase 5.1. |
| 5. Organización territorial | Estado centralizado, **descentralizado**, federal, confederal | Marco para el futuro reparto de competencias. |
| 6. Relaciones entre el Estado y la religión | Estado laico, **aconfesional**, confesional, teocrático | Identifica la confesión oficial cuando corresponde y condiciona variantes de culto. |

### II. Instituciones y poderes del Estado

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 7. Poder legislativo | **Parlamento con plena potestad legislativa**, potestad compartida, Parlamento consultivo, potestad exclusiva del Ejecutivo | Asigna el trámite de la ley ordinaria. |
| 8. Control parlamentario del Gobierno | **Pleno**, limitado, Gobierno independiente del control parlamentario | Habilita los actuales mecanismos de confianza, pactos y censura cuando procede. |
| 9. Independencia judicial | **Poder judicial independiente**, parcialmente dependiente del Ejecutivo, subordinado al Ejecutivo | Marco para Justicia. |
| 10. Control de constitucionalidad | **Órgano independiente**, control dependiente del Gobierno, ausencia de control efectivo | Identifica al responsable jurídico. Las comprobaciones de compatibilidad se aplican en los tres casos. La revisión institucional efectiva queda pendiente. |
| 11. Poderes extraordinarios del Gobierno | **Sujetos a control institucional**, amplios poderes de emergencia, sin control institucional | Marco para futuras declaraciones de emergencia. |

### III. Sistema político y electoral

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 12. Pluralidad política | **Multipartidismo libre**, multipartidismo restringido, partido único, prohibición de partidos | Reconocimiento y elegibilidad futura de partidos. |
| 13. Régimen electoral | **Elecciones libres y competitivas**, con participación restringida, no competitivas, ausencia de elecciones populares | Habilita o suspende convocatorias y delimita las candidaturas del prototipo. |
| 14. Derecho de sufragio | **Universal de los ciudadanos adultos**, restringido, ausencia de sufragio popular | La supresión desactiva el voto popular. La definición de electores restringidos depende del futuro sistema electoral. |
| 15. Duración de la legislatura | Dos, tres, **cuatro**, cinco, seis, siete o diez años, legislatura indefinida | Recalcula la renovación desde el inicio de la legislatura en curso. |
| 16. Duración del mandato del gobernante | **Vinculado a la legislatura y a la confianza**, cuatro, cinco, seis, siete o diez años, indefinido, vitalicio | Guarda la fecha de toma de posesión, comprueba los plazos aplicables y ofrece transiciones interinas. |
| 17. Límite de mandatos | Uno, dos, tres, **sin límite** | Comprueba una nueva toma de posesión cuando el límite es aplicable. |

### IV. Derechos y libertades fundamentales

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 18. Libertad de expresión | **Garantizada**, restringida, expresión política sometida a control estatal | Limita la difusión de determinadas valoraciones públicas. |
| 19. Libertad de prensa | **Garantizada**, prensa sometida a restricciones estatales, medios bajo control estatal | Condiciona medidas ordinarias sobre prensa y las reacciones a la reforma. La aplicación efectiva de las restricciones queda pendiente. |
| 20. Derecho de reunión y manifestación | **Garantizado**, manifestaciones sujetas a autorización, prohibición de manifestaciones públicas | Restringe los informes de movilización pública del prototipo. |
| 21. Libertad de asociación | **Garantizada**, asociaciones sujetas a autorización, sometidas a control estatal, prohibición de asociaciones independientes | Define el estatus y la capacidad pública de asociaciones y patronales. |
| 22. Libertad sindical y derecho de huelga | **Garantizados**, libertad sindical con huelgas restringidas, sindicatos sometidos a control estatal, prohibición de sindicatos independientes y huelgas | Define el estatus de los sindicatos y revisa variantes ordinarias sobre huelga. |
| 23. Libertad religiosa | **Garantizada**, restringida, cultos sometidos a control estatal, prohibición de la práctica religiosa | Define la actuación pública de cultos y condiciona variantes ordinarias de religión. |
| 24. Libertad de circulación | **Garantizada**, circulación internacional restringida, circulación interior y exterior sujeta a autorización | Modifica los flujos migratorios agregados en el cierre mensual. |
| 25. Igualdad ante la ley | **Igualdad jurídica universal**, igualdad con excepciones institucionales, diferenciación jurídica entre colectivos | Marco para medidas específicas, con ámbito y destinatario definidos. |
| 26. Garantías judiciales | **Plenas**, limitadas, suspendidas | Marco para Justicia e Interior. |
| 27. Derecho a la privacidad | **Privacidad y comunicaciones protegidas**, privacidad limitada por seguridad, amplias facultades estatales de vigilancia | Comprueba las variantes de una ley existente. La investigación y la vigilancia efectivas son futuras. |
| 28. Pena de muerte | **Abolida**, permitida excepcionalmente, permitida | Marco para una futura legislación penal. |

### V. Orden económico y social

| Artículo | Alternativas | Alcance actual |
| --- | --- | --- |
| 29. Modelo económico | Economía libre, **mixta**, dirigida, socialista de mercado, planificada | Condiciona la predisposición a invertir y la iniciativa admitida. |
| 30. Derecho a la propiedad privada | **Garantizada**, subordinada a los intereses del Estado, limitada a determinadas actividades, medios de producción exclusivamente públicos o colectivos | Condiciona la adquisición privada y la conservación de la titularidad efectiva. |
| 31. Libertad de empresa | **Garantizada**, sujeta a autorización, iniciativa privada limitada a actividades autorizadas, prohibición de la iniciativa empresarial privada | Condiciona altas, nueva inversión privada y privatizaciones. |
| 32. Titularidad de sectores estratégicos | Libre participación pública y privada, **titularidad mixta y posible reserva pública**, sectores estratégicos reservados al Estado | Condiciona la participación y la financiación privada en las actividades estratégicas del escenario. |
| 33. Derechos sociales | Protección limitada, **garantía de servicios públicos y protección social**, garantía universal y amplia | Define la orientación de programas y servicios futuros. |

### VI. Reforma constitucional

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 34. Procedimiento de reforma constitucional | Decisión del Ejecutivo, mayoría absoluta parlamentaria, **mayoría de dos tercios parlamentaria** | Decide el trámite de cada expediente, incluida su propia reforma. |

## Datos y validación

`GameState.constitution` guarda las alternativas por identificador estable, la confesión oficial y los partidos reconocidos cuando proceden, las dos jefaturas y sus mandatos, los expedientes pendientes y las reformas concluidas. El catálogo describe artículos y alternativas. El perfil nacional establece el punto de partida. Las consultas de autoridad, los trámites y las transiciones viven en módulos compartidos. Las pantallas consultan el mismo estado y las mismas evaluaciones que aplica la simulación. [Modelo](../src/game/constitution/model.ts) · [Arquitectura](arquitectura.md)

La evaluación combina todos los cambios del borrador y devuelve las causas y los artículos relacionados. La designación popular necesita elecciones y sufragio. Las convocatorias libres o con participación restringida necesitan renovación periódica. La designación parlamentaria y la reforma por el Parlamento necesitan una cámara con miembros. La unificación de jefaturas necesita poderes ejecutivos. Una república requiere una designación distinta de la sucesión hereditaria. Un mandato ligado a la confianza requiere designación parlamentaria y control vigente. La propiedad productiva exclusivamente pública o colectiva exige delimitar la iniciativa privada, y la economía libre requiere que exista iniciativa empresarial privada. Una confesión oficial tiene un identificador de religión válido. El multipartidismo restringido y el partido único exigen señalar los partidos reconocidos, exactamente uno en el segundo caso. Las combinaciones coherentes, como monarquía con economía planificada o confesionalidad con libertad de culto, se pueden tramitar. [Validación](../src/game/constitution/validation.ts)

## Tramitación, mayorías y negociación

En **Estado → Constitución**, el jugador consulta el texto vigente, prepara uno o varios cambios y evalúa su impacto y sus apoyos. Editar el borrador es una consulta. La presentación registra un expediente con autor, fecha y diferencias. Se vota y se incorpora el texto completo como una unidad. La comprobación se repite al tramitar y al resolver. Si cambian las disposiciones de partida, la legislatura o el procedimiento aplicable y el expediente pierde vigencia, este se retira con su motivo y se limpia la convocatoria. [Interfaz](interfaz.md#constitución) · [Reformas](../src/game/constitution/reforms.ts)

| Procedimiento en vigor | Aprobación | Con 350 escaños |
| --- | --- | --- |
| Decisión del Ejecutivo | Confirmación expresa del Ejecutivo con potestad directa. Entra en vigor en ese momento. | — |
| Mayoría absoluta | La mitad entera de todos los escaños más uno. | 176 |
| Dos tercios | Dos tercios del total de escaños, redondeados hacia arriba. | 234 |

Las abstenciones no reducen el umbral. La disposición del artículo 34 vigente decide incluso la reforma que la modifica. Una nueva regla empieza a aplicarse tras aprobar el cambio por la vía anterior.

La vía parlamentaria agenda el pleno siete días después de la presentación y comparte agenda, reuniones con diputados y hemiciclo con la legislación ordinaria. En el pleno se usa el reparto de escaños vigente y se registran los votos a favor, en contra y las abstenciones. La previsión muestra el umbral, el reparto por grupo y los motivos del apoyo. Incluye la posición institucional del partido, los ejes económico y social, el impacto sobre sus atribuciones y su ámbito territorial, las relaciones y los compromisos de sus diputados. Una audiencia puede modificar compromisos personales. La disciplina final puede ajustar la previsión con la semilla de la partida. [Posiciones](../src/game/constitution/reformOpinions.ts) · [Plenos](../src/game/parliament.ts)

La amistad con quien dirige un grupo parlamentario puede mejorar la valoración de la relación con su partido y abrir margen para negociar. La previsión y el pleno usan los factores políticos del partido y los compromisos que se hayan registrado para la medida. [D-217](presidencia-y-sociedad.md#una-valoración-por-entidad)

## Gobierno, jefaturas y calendario

La ficha del país presenta al titular del Gobierno cuando dirige el Ejecutivo o al titular del Estado cuando la Constitución atribuye a ese cargo dirección o plenos poderes. La jefatura institucional se consulta en Personalidades. La agenda admite las audiencias y actuaciones compatibles con el cargo. [Interlocución](fase-8.1.md#interlocutores-ejecutivos)

Las dos jefaturas referencian personalidades existentes por identificador. Un cambio de forma o designación abre una transición de la jefatura del Estado y conserva a sus anteriores titulares. La unificación expresa de las jefaturas puede vincularlas interinamente al gobernante en ejercicio. En una unificación hereditaria con titular registrado se pide confirmar el relevo. La persona del jugador, las relaciones, las afiliaciones, los territorios y el estado de la economía sobreviven a la reforma. Si el jugador confirma el relevo por otra persona, pasa a una posición sin autoridad ejecutiva y la campaña continúa. Los procedimientos definitivos de sucesión, elección presidencial y juego desde la oposición quedan pendientes. [Transiciones](../src/game/constitution/transitions.ts)

La Fase 5.1 usa el ganador efectivo por escaños, con el desempate de voto del prototipo, en las designaciones parlamentaria y popular. Si gana el partido del jugador y su titular puede ejercer, el jugador asume o continúa en el Gobierno al llegar el resultado. Si pierde, conserva su personaje y cesa en el cargo ejecutivo. El juego busca la dirección parlamentaria del partido vencedor y, si hace falta, otra personalidad habilitada del mismo partido. La jefatura queda vacante si falta una persona elegible. Las designaciones institucional, hereditaria y por nombramiento conservan su propio cauce. El reloj sigue en marcha después de las elecciones y los pactos vigentes con representación pueden mantenerse al reelegir al mismo partido. Las leyes y reformas requieren los apoyos que correspondan a su trámite.

Los mandatos ligados a la legislatura se renuevan al ganarla, con el límite vigente. Si el mismo Gobierno gana mientras corre un mandato fijo, vitalicio o indefinido, continúa su mandato. Un mandato fijo se calcula desde la toma de posesión. Al vencer o requerirse un mandato nuevo se aplican los límites por titular. La duración vitalicia o indefinida y la sucesión hereditaria hacen inaplicable el límite. La confianza y la moción de censura conservan sus requisitos constitucionales. Cuando prospera la censura, el Gobierno cesa y se convocan elecciones si hay candidaturas habilitadas. Con la jefatura vacante el reloj sigue disponible. El juego completo desde la oposición, la formación detallada de gobiernos y la investidura definitiva quedan para la fase electoral. [Reglas institucionales](../src/game/constitution/rules.ts) · [Transiciones](../src/game/constitution/transitions.ts)

La duración de una legislatura parte de su fecha de inicio. Si se acorta y el nuevo plazo ya está agotado, el calendario usa la regla electoral provisional del escenario, el primer domingo a partir de 54 días. Sin candidaturas habilitadas quedan suspendidos las convocatorias y el sondeo electoral. Los escaños en curso y el historial se conservan. Tras recuperar candidaturas válidas, se calcula una fecha futura si la Constitución prevé renovación ordinaria. En el prototipo el formato restringido, sin una lista expresa de partidos, admite partidos con representación. En una elección no competitiva se computa el partido oficial único o, cuando corresponde, el del Gobierno si sigue reconocido. Si una circunscripción carece de candidatos, sus escaños quedan vacantes. La candidatura sin partido y la circunscripción presidencial independiente quedan para el desarrollo electoral. [Sistema electoral](simulacion.md#futuro-sistema-electoral)

## Legislación ordinaria y supremacía constitucional

La potestad ordinaria y la constituyente se consultan por separado. Un Parlamento consultivo o con potestad ordinaria reducida puede conservar su función constituyente. En el ámbito ordinario, la cámara con potestad plena aplica su mayoría simple actual. En el régimen compartido quedan reservadas al Parlamento las medidas presupuestarias, las que afectan a ingresos y las que tienen una comprobación constitucional expresa. En los regímenes consultivo y exclusivamente ejecutivo la autoridad habilitada resuelve la medida sin un recuento vinculante.

Las comprobaciones de la Fase 5 vinculan las variantes existentes sobre prensa, huelga, vigilancia, régimen de cultos y religión en la escuela con los artículos pertinentes. Un texto incompatible se explica con enlaces y se bloquea al presentar, revisar o resolver. Cuando una reforma deja una medida anterior fuera de marco, se detienen su aplicación futura y sus efectos fiscales aplicables. Se conservan el registro de lo ocurrido y los efectos materiales ya producidos. El control de constitucionalidad, el cumplimiento efectivo y sus futuras vulneraciones serán procesos distinguibles, con causas y expedientes propios. [Compatibilidad ordinaria](../src/game/constitution/ordinaryLaw.ts) · [Aplicación de leyes](../src/game/policyExecution.ts)

### Actuaciones de Interior y poderes extraordinarios

Los objetivos de agentes y cámaras y los niveles de control de identidad se confirman por la autoridad administrativa competente. Las leyes de seguridad, libertades, inmigración y regulación social pasan por la vía ordinaria. Un expediente puede agrupar varias disposiciones. Los artículos 11, 24, 26 y 27 se consultan junto con las libertades de expresión, asociación y empresa para delimitar los actos pertinentes.

El estado de emergencia habilita una coordinación temporal ante un suceso grave en curso. El texto vigente determina el plazo inicial y el cauce de prórroga. La prórroga bajo control institucional se tramita en el pleno antes del vencimiento. La caducidad y el fin anticipado se registran en la crónica. Las garantías judiciales conservan efectos propios. [Interior](interior.md#seguridad-migración-y-capacidad-efectiva)

### Justicia penal y organizaciones

Las variantes de nombramiento, pena capital, prisión indefinida, matrimonio, adopción, cultos y regulación de organizaciones consultan sus disposiciones constitucionales aplicables. La pena capital exige habilitación del artículo 28 y una disposición ordinaria expresa al sentenciar y al ejecutar. El artículo 26 y las facultades de seguridad ciudadana condicionan la detención individual. El régimen de indultos distingue revisión institucional y actuación de la autoridad ejecutiva competente. El artículo 12 conserva la pluralidad general y D-160 establece la competencia y garantías de una futura actuación sobre una entidad concreta. [Procedimiento individual](justicia.md#seccion-justicia-casos-procedimiento-y-autoridad)

## Estabilidad legislativa

Cada resolución abre un plazo en el calendario de campaña. Una ley ordinaria aprobada espera seis meses y una reforma constitucional aprobada espera doce. Una propuesta rechazada espera tres meses y una retirada, uno. También cuentan las decisiones directas del Ejecutivo y los expedientes cerrados como retirados al cambiar sus condiciones de tramitación.

La ley ordinaria agrupa sus variantes, altas y supresiones por identificador de política. Una reforma conjunta aplica el plazo a todos los artículos que modifica, incluidos el de la confesión oficial y el de la lista de partidos cuando cambian esos datos. Si el borrador reúne varios artículos en espera, puede presentarse desde la última de sus fechas de disponibilidad. La ficha permite preparar el texto durante la espera y muestra la fecha exacta. El motor consulta las actas guardadas y habilita la presentación desde ese día en ambos modos del reloj. [Acuerdo de diseño](mandate-brainstorming-poder-territorio-identidad.md#20-estabilidad-legislativa-y-plazos-de-reiteración)

## Organizaciones, libertades y repercusiones

El estatus jurídico y la capacidad de actuación pública se consultan aparte de la identidad de partidos, asociaciones, patronales, sindicatos, religiones y sectas. Los partidos prohibidos conservan siglas, logotipo, posiciones, afiliados, simpatizantes, relaciones, historial y escaños vigentes. Quedan fuera de futuras candidaturas y se distinguen en la ficha de partido y en los logotipos de afiliación. Al recuperar el reconocimiento, el distintivo desaparece y la elegibilidad se consulta con las reglas vigentes. El ajuste provisional de libre circulación usa multiplicadores de 1 en ambos flujos, 0,65 en el flujo exterior con restricción internacional y 0,35 exterior y 0,4 interior si ambos requieren autorización. [Presidencia y sociedad](presidencia-y-sociedad.md#instituciones-y-organizaciones)

La Fase 5.1 mantiene la cobertura informativa, favorable y crítica de hechos públicos en todas las variantes de prensa. Los artículos siguen determinando la compatibilidad jurídica de las medidas y las reformas sobre prensa pueden generar reacciones. La censura efectiva, la propaganda y el control operativo quedan pendientes. Los cauces de confidencialidad, reuniones y filtraciones siguen determinando cómo llega cada hecho a la crónica.

La presentación, la retirada y el resultado pueden generar noticias con referencias al expediente, los artículos y su autor. El resultado registra la entrada en vigor cuando corresponde. Una repercusión diferida por resultado usa la cola común del reloj, con un retraso simulado entre 18 y 54 horas. Los colectivos reaccionan según la materia, lo que ganan o pierden y sus intereses. La Jefatura de Gabinete puede advertir sobre vacantes y vencimientos por el registro de iniciativas, y emitir un informe sobre apoyos próximos en la bandeja privada. La historia de la reforma y la reacción coyuntural son consultables por separado. Las fórmulas duraderas de memoria electoral y las respuestas diplomáticas, reconocimiento externo y sanciones se reservan para sus fases. [Iniciativas](iniciativa-y-demandas.md#constitución) · [Memoria](presidencia-y-sociedad.md#memoria-política-pendiente)

Cuando la reforma prohíbe partidos, su repercusión incorpora la intención de voto estimada y los escaños afectados, el contexto electoral, las posiciones y los intereses de los colectivos, y la relación de los afiliados con el gobernante. El mismo expediente comunica la prohibición y registra las reacciones. [Repercusiones sociales](presidencia-y-sociedad.md#repercusión-pública-y-mediática)

## Derrotas parlamentarias

Al confirmarse un rechazo en el pleno, el apoyo al gobernante baja entre **5 y 10 puntos porcentuales** para una ley ordinaria y entre **25 y 30 puntos porcentuales** para una reforma constitucional. La fórmula provisional pondera la relevancia de la propuesta y la distancia al umbral de aprobación. Respeta el suelo de cero y registra la caída efectiva en el acta, la crónica y la barra de popularidad. Los modificadores afectan al objetivo diario durante 60 días en leyes ordinarias y 120 en reformas. La recuperación sigue el modelo normal de opinión pública.

Cada derrota modifica la relación de los personajes según su implicación y su posición. La reacción diferida de los colectivos refleja el estado de sus prioridades tras la votación. Utiliza el mismo despacho para mostrarla. El pleno, el guardado y la retención conservan la identidad de cada efecto y los borradores, retiradas y decisiones ejecutivas quedan fuera de esta penalización. [Derrotas y relaciones personales](presidencia-y-sociedad.md#derrotas-parlamentarias)

## Marco económico y fase de empresas

La libertad económica y las libertades políticas se pueden combinar independientemente mientras las disposiciones sean compatibles. El marco condiciona la iniciativa privada y la intervención. Las condiciones territoriales, la cualificación, la demanda, el abastecimiento, la financiación y la estabilidad determinan la evolución efectiva. Un cambio de modelo conserva la propiedad, los balances y las obras. La iniciativa pública sigue disponible para el Gobierno en ejercicio.

La Fase 6 incorpora operaciones compensadas sobre la propiedad, inversión, instrumentos de financiación y dirección pública por mayoría. Las exenciones requieren un marco ordinario aprobado por la vía prevista en el artículo 7 y aplicado por Hacienda. La libertad sindical determina la formación y el alcance de la actuación pública de los sindicatos sectoriales. [Empresas](empresas.md)

## Hacienda y competencias

El artículo 7 se consulta al presentar y resolver cada alta, cambio, supresión o reinstauración de un impuesto. La vía parlamentaria usa el pleno común, el calendario y las consecuencias de derrota. La vía ejecutiva exige dirección competente. El tramo administrativo de financiación y las operaciones de crédito comprueban la autoridad ejecutiva. La oposición conserva sus consultas, sin poder ordenar esos cambios. [Hacienda](hacienda-publica.md).

Las decisiones de actuación territorial exigen competencias ejecutivas y control efectivo de la unidad regional. El mecanismo de consulta es el punto de extensión de las competencias derivadas del artículo 5; no habilita por sí solo gobiernos o presupuestos autonómicos. [Gestión territorial](mapa.md#seccion-gestion-territorial-autoridad-iniciativa-y-guardado)

## Historial, guardado y pruebas

Cada expediente cerrado guarda alternativas anteriores y propuestas, procedimiento, autor, legislatura, fechas y, si se votó, recuento y umbral. Las nuevas votaciones guardan también la identidad de los grupos de ese pleno. La campaña conserva todas las reformas aprobadas, las 48 más recientes con otro resultado y cualquier acta que siga determinando un plazo activo. La crónica conserva sus noticias ordinarias tres meses. Los identificadores de artículo y expediente permiten recuperar referencias al texto vigente o al hecho histórico. La historia puede servir de fuente para el futuro sistema de memoria política.

El guardado local serializa las disposiciones, cargos y mandatos, reformas, plenos y repercusiones pendientes y vigentes. Al recuperar una partida sin Constitución se inicializa el perfil que faltaba. Al cargar una guardada de la Fase 5 el mismo día de sus elecciones con una confirmación pendiente, se resuelve su resultado mediante la regla de la Fase 5.1. Las demás confirmaciones obsoletas se retiran del guardado y una censura pendiente de relevo puede dejar la jefatura vacante. La agenda y las repercusiones reutilizan el reloj normal y el acelerado.

La suite de la fase comprueba el catálogo y su perfil, los límites exactos en las mayorías, la negociación, el recuento en ambos modos de avance, los trámites por decisión ejecutiva, las transiciones y la estabilidad del guardado y la economía. Incluye una campaña de 32 meses con varias reformas y una recarga. En navegador se verificaron la ventana de Constitución, un borrador conjunto con un conflicto inicial, su pleno, el rechazo por 214 votos de los 234 exigidos, la navegación desde la crónica al expediente y su recuperación al continuar la partida. [Pruebas constitucionales](../src/game/constitution.test.ts)

La Fase 5.1 añade comprobaciones de victoria en minoría, reelección, relevo, mandatos, eliminación de confirmaciones pendientes, candidaturas y cobertura bajo los tres regímenes de prensa. La suite de 136 pruebas verificó la pérdida directa, los modificadores de relación y su persistencia. En navegador se comprobó el distintivo en el partido y en un afiliado, su retirada al legalizarlo y el rechazo constitucional con 213 votos de 234. La popularidad pasó del 54,1 % al 27,1 % y se mantuvo tras recargar. Los detalles de la relación y de la crónica permitieron abrir el expediente. También se verificaron la continuidad del Gobierno tras unas elecciones anticipadas y el avance al día siguiente.

## Alcance pendiente

- **Instituciones y territorio.** Competencias regionales, sucesiones y elecciones presidenciales, desarrollo judicial, garantías efectivas y poderes de emergencia. La cámara actual se conserva a través de los cambios en sus potestades.
- **Elecciones y representación.** Determinar candidaturas, censo del sufragio restringido, campañas, encuestas, designación definitiva de cargos y continuidad jugable desde la oposición. El resultado directo de la Fase 5.1, los relevos y el calendario son provisionales.
- **Derechos y sociedad.** Aplicación material de los derechos, permisos, cobertura y propiedad mediática completas, memoria política, organización sindical y conflictos internos. La identidad histórica permite distinguir ilegalización, clandestinidad, radicalización, uso de violencia y designación jurídica mediante procesos futuros independientes.
- **Economía.** El [comercio](comercio-y-economia-mundial.md) comprueba autoridad, competencia europea provisional y disposiciones económicas. Quedan la negociación avanzada, presupuestos y financiación estatal definitivos, autorizaciones sectoriales detalladas, expropiación y desarrollo material de servicios y derechos.

[Roadmap](roadmap.md) · [Decisiones](decisiones.md#aprobada)

## Archivos de la fase

| Área | Archivos creados y conexiones modificadas |
| --- | --- |
| Constitución | `src/game/constitution/` con `catalog.ts`, `profiles.ts`, `model.ts`, `rules.ts`, `validation.ts`, `ordinaryLaw.ts`, `reformOpinions.ts`, `reforms.ts` y `transitions.ts`. |
| Gobierno y tiempo | Nuevo `parliament.ts`. Integraciones en `calendar.ts`, `governance.ts`, `legislation.ts`, `meetings.ts`, `politics.ts`, `policyExecution.ts`, `personnel.ts`, `construction.ts`, `simulation.ts`, `worldData.ts` y `types.ts`. |
| Sociedad y registros | `affiliations.ts`, `initiatives.ts`, `initiativeTypes.ts`, `privateMessages.ts`, `navigation.ts`, `news.ts`, `repercussions.ts`, `retention.ts` y `economy/demography.ts` y `economy/model.ts`. |
| Ventanas y guardado | Nuevos `ConstitutionWorkspace.tsx`, `ConstitutionReforms.tsx` y `constitution.css`. Integraciones en `App.tsx`, `MinistryFloatingWindow.tsx`, `PoliticsWorkspace.tsx`, `CongressHemicycle.tsx`, `ParliamentDialogs.tsx`, `PoliticalAudience.tsx`, `CivicWorkspace.tsx`, `CalendarAgendaPanel.tsx`, `ContactCard.tsx`, `ReferenceWindow.tsx`, `VacantPortrait.tsx` y `utils/storage.ts`. |
| Pruebas y documentación | Nuevo `constitution.test.ts`, ajustes a `society.test.ts` y `worldData.test.ts`. Documento especializado y actualizaciones en `AGENTS.md`, `README.md`, `vision.md`, `principios-diseno.md`, `arquitectura.md`, `simulacion.md`, `interfaz.md`, `presidencia-y-sociedad.md`, `iniciativa-y-demandas.md`, `decisiones.md` y `roadmap.md`. |

### Cambios de la Fase 5.1

| Área | Archivos principales |
| --- | --- |
| Derrotas y repercusiones | Nuevo `src/game/parliamentaryDefeats.ts`. Conexiones en `legislation.ts`, `parliament.ts`, `constitution/reforms.ts`, `repercussions.ts` y `news.ts`. |
| Gobierno y elecciones | `constitution/transitions.ts`, `constitution/rules.ts`, `governance.ts`, `politics.ts`, `simulation.ts` y `src/utils/storage.ts`. |
| Prohibiciones | Nuevo `src/game/constitution/partyProhibitions.ts`, integrado con `reformOpinions.ts`, `reforms.ts` y la conservación de personalidades en `retention.ts`. |
| Interfaz | `AffiliationLogo.tsx`, `ContactPortrait.tsx`, `PoliticsWorkspace.tsx`, `CivicWorkspace.tsx`, `ConstitutionWorkspace.tsx`, `ParliamentDialogs.tsx`, `PoliticalAudience.tsx`, `LeaderBadgeCard.tsx` y `NewsChroniclePanel.tsx`, con navegación y estilos compartidos. |
| Pruebas y documentación | `constitution.test.ts`, `politics.test.ts`, `simulation.test.ts`, `longCampaign.test.ts` y `economy.test.ts`. Se actualizaron Constitución, Presidencia y sociedad, Simulación, Interfaz, Arquitectura, Decisiones y Roadmap. |
