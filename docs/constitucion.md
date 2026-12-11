# Constitución y fundamentos del Estado

La Constitución es la norma fundamental de cada país jugable. La campaña permite cambiar las instituciones, las libertades y el marco económico mediante reformas compatibles entre sí. Las disposiciones determinan qué potestades existen y qué actuaciones admite su marco jurídico. El cumplimiento de los derechos, la actuación de las instituciones y las condiciones materiales dependen de sus sistemas de simulación. [Visión](vision.md#libertad-para-transformar-el-país) · [Principios](principios-diseno.md#libertad-política-y-resultados-abiertos)

## Configuración española y catálogo

España inicia el 1 de enero de 2027 como monarquía parlamentaria descentralizada, con Felipe VI como jefe del Estado y Alejandro Serrano como presidente ficticio del Gobierno. El perfil mantiene el escenario económico, territorial y político de partida. La cámara jugable representa al Congreso con 350 escaños. El requisito inicial uniforme de dos tercios es una regla de Mandate. La Constitución española real contempla procedimientos distintos en sus artículos 167 y 168. El perfil toma como fecha de inicio del reinado la proclamación de Felipe VI el 19 de junio de 2014. Las características simuladas de las personalidades y el resto de parámetros de juego corresponden al escenario. [Constitución española en el BOE](https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229) · [Biografía de Felipe VI en la Casa Real](https://www.casareal.es/ES/FamiliaReal/ReyFelipe/Paginas/biografia.aspx)

El catálogo universal reúne 34 artículos en seis títulos. Cada artículo tiene una sola alternativa vigente y el perfil de cada país elige su configuración inicial. Las tablas marcan en **negrita** la disposición inicial española e indican el alcance actual de cada artículo. [Catálogo](../src/game/constitution/catalog.ts) · [Perfiles nacionales](../src/game/constitution/profiles.ts)

### I. Organización del Estado

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 1. Forma del Estado | **Monarquía**, república | Identifica el cargo y abre la transición cuando cambia la forma. |
| 2. Designación del jefe del Estado | **Sucesión hereditaria**, elección popular, elección parlamentaria, designación por una institución del Estado | Comprueba los requisitos de la designación y permite cubrir interinamente una vacante. |
| 3. Poderes del jefe del Estado | **Poderes representativos y ceremoniales**, poder ejecutivo compartido, dirección del poder ejecutivo, plenos poderes de gobierno | Determina quién puede ejercer la decisión ejecutiva directa. |
| 4. Designación del jefe del Gobierno | **Elección por el Parlamento**, elección popular directa, nombramiento por el jefe del Estado, unificación con la jefatura del Estado | Activa la investidura cuando corresponde y adapta las jefaturas. |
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
| 19. Libertad de prensa | **Garantizada**, prensa sometida a restricciones estatales, medios bajo control estatal | Filtra publicaciones por medio identificado y tono. Condiciona medidas ordinarias sobre prensa. |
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

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 29. Modelo económico | Economía libre, **mixta**, dirigida, socialista de mercado, planificada | Identifica el marco productivo y comprueba su coherencia con la iniciativa empresarial. |
| 30. Derecho a la propiedad privada | **Garantizada**, subordinada a los intereses del Estado, limitada a determinadas actividades, medios de producción exclusivamente públicos o colectivos | Delimita el marco de las futuras actuaciones sobre la propiedad. |
| 31. Libertad de empresa | **Garantizada**, sujeta a autorización, iniciativa privada limitada a actividades autorizadas, prohibición de la iniciativa empresarial privada | Delimita el marco de la futura creación e inversión empresarial. |
| 32. Titularidad de sectores estratégicos | Libre participación pública y privada, **titularidad mixta y posible reserva pública**, sectores estratégicos reservados al Estado | Marco para los sectores que concrete la futura legislación. |
| 33. Derechos sociales | Protección limitada, **garantía de servicios públicos y protección social**, garantía universal y amplia | Define la orientación de programas y servicios futuros. |

### VI. Reforma constitucional

| Artículo | Alternativas | Alcance de la Fase 5 |
| --- | --- | --- |
| 34. Procedimiento de reforma constitucional | Decisión del Ejecutivo, mayoría absoluta parlamentaria, **mayoría de dos tercios parlamentaria** | Decide el trámite de cada expediente, incluida su propia reforma. |

## Datos y validación

`GameState.constitution` guarda las alternativas por identificador estable, la confesión oficial y los partidos reconocidos cuando proceden, las dos jefaturas y sus mandatos, los expedientes pendientes y las reformas concluidas. El catálogo describe artículos y alternativas. El perfil nacional establece el punto de partida. Las consultas de autoridad, los trámites y las transiciones viven en módulos compartidos. Las pantallas consultan el mismo estado y las mismas evaluaciones que aplica la simulación. [Modelo](../src/game/constitution/model.ts) · [Arquitectura](arquitectura.md)

La evaluación combina todos los cambios del borrador y devuelve las causas y los artículos relacionados. La designación popular necesita elecciones y sufragio. Las convocatorias libres o con participación restringida necesitan renovación periódica. Una investidura o una reforma parlamentaria necesita una cámara con miembros. La unificación de jefaturas necesita poderes ejecutivos. Una república requiere una designación distinta de la sucesión hereditaria. Un mandato ligado a la confianza requiere designación parlamentaria y control vigente. La propiedad productiva exclusivamente pública o colectiva exige delimitar la iniciativa privada, y la economía libre requiere que exista iniciativa empresarial privada. Una confesión oficial tiene un identificador de religión válido. El multipartidismo restringido y el partido único exigen señalar los partidos reconocidos, exactamente uno en el segundo caso. Las combinaciones coherentes, como monarquía con economía planificada o confesionalidad con libertad de culto, se pueden tramitar. [Validación](../src/game/constitution/validation.ts)

## Tramitación, mayorías y negociación

En **Estado → Constitución**, el jugador consulta el texto vigente, prepara uno o varios cambios y evalúa su impacto y sus apoyos. Editar el borrador es una consulta. La presentación registra un expediente con autor, fecha y diferencias. Se vota y se incorpora el texto completo como una unidad. La comprobación se repite al tramitar y al resolver. Si cambian las disposiciones de partida, la legislatura o el procedimiento aplicable y el expediente pierde vigencia, este se retira con su motivo y se limpia la convocatoria. [Interfaz](interfaz.md#constitución) · [Reformas](../src/game/constitution/reforms.ts)

| Procedimiento en vigor | Aprobación | Con 350 escaños |
| --- | --- | --- |
| Decisión del Ejecutivo | Confirmación expresa del Ejecutivo con potestad directa. Entra en vigor en ese momento. | — |
| Mayoría absoluta | La mitad entera de todos los escaños más uno. | 176 |
| Dos tercios | Dos tercios del total de escaños, redondeados hacia arriba. | 234 |

Las abstenciones no reducen el umbral. La disposición del artículo 34 vigente decide incluso la reforma que la modifica. Una nueva regla empieza a aplicarse tras aprobar el cambio por la vía anterior.

La vía parlamentaria agenda el pleno siete días después de la presentación y comparte agenda, reuniones con diputados y hemiciclo con la legislación ordinaria. En el pleno se usa el reparto de escaños vigente y se registran los votos a favor, en contra y las abstenciones. La previsión muestra el umbral, el reparto por grupo y los motivos del apoyo. Incluye la posición institucional del partido, los ejes económico y social, el impacto sobre sus atribuciones y su ámbito territorial, las relaciones y los compromisos de sus diputados. Una audiencia puede modificar compromisos personales. La disciplina final puede ajustar la previsión con la semilla de la partida. [Posiciones](../src/game/constitution/reformOpinions.ts) · [Plenos](../src/game/parliament.ts)

## Gobierno, jefaturas y calendario

Las dos jefaturas referencian personalidades existentes por identificador. Un cambio de forma o designación abre una transición de la jefatura del Estado y conserva a sus anteriores titulares. La unificación expresa de las jefaturas puede vincularlas interinamente al gobernante en ejercicio. En una unificación hereditaria con titular registrado se pide confirmar el relevo. La persona del jugador, las relaciones, las afiliaciones, los territorios y el estado de la economía sobreviven a la reforma. Si el jugador confirma el relevo por otra persona, pasa a una posición sin autoridad ejecutiva y la campaña continúa. Los procedimientos definitivos de sucesión, elección presidencial y juego desde la oposición quedan pendientes. [Transiciones](../src/game/constitution/transitions.ts)

La confianza y la moción de censura dependen de la designación y el control previstos. Con control limitado quedan disponibles la confianza y los pactos parlamentarios cuando corresponden. La censura exige control pleno. Cuando se recupera la designación parlamentaria se reabre la investidura. La ratificación provisional del jugador exige la mayoría absoluta del bloque de apoyo. Una gestión en funciones conserva la identidad y la fecha del mandato en curso. Los mandatos de duración fija se computan desde su toma de posesión y el vencimiento limita la autoridad ejecutiva. La duración vitalicia o indefinida y la sucesión hereditaria hacen inaplicable el límite de mandatos. Los relevos provisionales quedan fechados en el historial de cargos. [Reglas institucionales](../src/game/constitution/rules.ts)

La duración de una legislatura parte de su fecha de inicio. Si se acorta y el nuevo plazo ya está agotado, el calendario usa la regla electoral provisional del escenario, el primer domingo a partir de 54 días. Cuando se pierde la posibilidad de celebrar elecciones se eliminan las convocatorias pendientes incompatibles. Al recuperarla se vuelve a calcular una fecha válida si existe renovación ordinaria y hay candidaturas elegibles. Los escaños históricos permanecen y la siguiente elección aplica la elegibilidad vigente. En el prototipo el formato restringido, sin una lista expresa de partidos, admite partidos con representación. En una elección no competitiva se computa el partido oficial único o, cuando corresponde, el del Gobierno si sigue reconocido. La candidatura sin partido y la circunscripción presidencial independiente quedan para el desarrollo electoral. [Sistema electoral](simulacion.md#futuro-sistema-electoral)

## Legislación ordinaria y supremacía constitucional

La potestad ordinaria y la constituyente se consultan por separado. Un Parlamento consultivo o con potestad ordinaria reducida puede conservar su función constituyente. En el ámbito ordinario, la cámara con potestad plena aplica su mayoría simple actual. En el régimen compartido quedan reservadas al Parlamento las medidas presupuestarias, las que afectan a ingresos y las que tienen una comprobación constitucional expresa. En los regímenes consultivo y exclusivamente ejecutivo la autoridad habilitada resuelve la medida sin un recuento vinculante.

Las comprobaciones de la Fase 5 vinculan las variantes existentes sobre prensa, huelga, vigilancia, régimen de cultos y religión en la escuela con los artículos pertinentes. Un texto incompatible se explica con enlaces y se bloquea al presentar, revisar o resolver. Cuando una reforma deja una medida anterior fuera de marco, se detienen su aplicación futura y sus efectos fiscales aplicables. Se conservan el registro de lo ocurrido y los efectos materiales ya producidos. El control de constitucionalidad, el cumplimiento efectivo y sus futuras vulneraciones serán procesos distinguibles, con causas y expedientes propios. [Compatibilidad ordinaria](../src/game/constitution/ordinaryLaw.ts) · [Aplicación de leyes](../src/game/policyExecution.ts)

## Organizaciones, libertades y repercusiones

El estatus jurídico y la capacidad de actuación pública se consultan aparte de la identidad de partidos, asociaciones, patronales, sindicatos, religiones y sectas. Restringirlos conserva la afiliación histórica, los dirigentes, los simpatizantes y, en los partidos, el mandato de los representantes actuales. La autorización y el control estatal se muestran como estatus. La Fase 5 ajusta las publicaciones, declaraciones y avisos públicos de movilización existentes. Las creencias, los intereses y la insatisfacción conservan sus propios procesos. El ajuste provisional de libre circulación usa multiplicadores de 1 en ambos flujos, 0,65 en el flujo exterior con restricción internacional y 0,35 exterior y 0,4 interior si ambos requieren autorización. [Presidencia y sociedad](presidencia-y-sociedad.md#instituciones-y-organizaciones)

La crónica distingue un comunicado institucional, una publicación de un medio y una valoración. Una prensa restringida filtra ciertas críticas de medios nacionales. El control estatal limita esos medios al canal público del escenario. Los hechos, los datos materiales, las opiniones y los avisos internos siguen sus respectivos procesos y son consultables. La cobertura por sí sola carece de un efecto fijo sobre la popularidad.

La presentación, la retirada y el resultado pueden generar noticias con referencias al expediente, los artículos y su autor. El resultado registra la entrada en vigor cuando corresponde. Una repercusión diferida por resultado usa la cola común del reloj, con un retraso simulado entre 18 y 54 horas. Los colectivos reaccionan según la materia, lo que ganan o pierden y sus intereses. La Jefatura de Gabinete puede advertir sobre vacantes y vencimientos por el registro de iniciativas, y emitir un informe sobre apoyos próximos en la bandeja privada. La historia de la reforma y la reacción coyuntural son consultables por separado. Las fórmulas duraderas de memoria electoral y las respuestas diplomáticas, reconocimiento externo y sanciones se reservan para sus fases. [Iniciativas](iniciativa-y-demandas.md#constitución) · [Memoria](presidencia-y-sociedad.md#memoria-política-pendiente)

## Marco económico y fase de empresas

La libertad económica y las libertades políticas se pueden combinar independientemente mientras las disposiciones sean compatibles. El marco orienta la futura titularidad, la iniciativa y la intervención. Las condiciones territoriales, el trabajo, la cualificación, la demanda, los recursos, la energía, la financiación, la seguridad jurídica y la estabilidad determinan la evolución efectiva. Un cambio de modelo conserva la propiedad de las instalaciones, los balances y las obras. La iniciativa pública para construir infraestructuras y prestar servicios sigue disponible cuando el Gobierno tiene autoridad.

La Fase 6 desarrollará **Empresas, propiedad e intervención económica**. El tejido ordinario será estadístico y territorial, con actividad autónoma. Se podrá destacar una empresa por actividad económica nacional como criterio inicial pendiente de concretar. Sus instalaciones, trabajadores y producción deberán corresponder a la actividad que ya existe en las cuentas. Tendrá identidad, ficha, localización y representantes en Personalidades, con capacidad de solicitar apoyo, proponer inversiones, negociar y expresar posiciones públicas. La formación de organizaciones sectoriales dependerá de la actividad y el marco jurídico. [Modelo de empresas](simulacion.md#empresas-intervención-y-propiedad)

## Historial, guardado y pruebas

Cada expediente cerrado guarda alternativas anteriores y propuestas, procedimiento, autor, legislatura, fechas y, si se votó, recuento y umbral. La campaña conserva todas las reformas aprobadas y hasta 48 cerradas con otro resultado. La crónica conserva sus noticias ordinarias tres meses. Los identificadores de artículo y expediente permiten recuperar referencias al texto vigente o al hecho histórico. La historia puede servir de fuente para el futuro sistema de memoria política.

El guardado local serializa el estado constitucional, cargos y mandatos, reformas y plenos, y las reacciones pendientes. Al recuperar una partida de prueba anterior a la fase se inicializa el perfil constitucional español que faltaba. La agenda, los efectos y las reacciones reutilizan el reloj normal y el acelerado.

La suite de la fase comprueba el catálogo y su perfil, los límites exactos en las mayorías, la negociación, el recuento en ambos modos de avance, los trámites por decisión ejecutiva, las transiciones y la estabilidad del guardado y la economía. Incluye una campaña de 32 meses con varias reformas y una recarga. En navegador se verificaron la ventana de Constitución, un borrador conjunto con un conflicto inicial, su pleno, el rechazo por 214 votos de los 234 exigidos, la navegación desde la crónica al expediente y su recuperación al continuar la partida. [Pruebas constitucionales](../src/game/constitution.test.ts)

## Alcance pendiente

- **Instituciones y territorio.** Competencias regionales, sucesiones y elecciones presidenciales, desarrollo judicial, garantías efectivas y poderes de emergencia. La cámara actual se conserva a través de los cambios en sus potestades.
- **Elecciones y representación.** Determinar candidaturas, censo del sufragio restringido, campañas, encuestas, designación definitiva de cargos y continuidad jugable desde la oposición. El plazo ordinario de las sesiones, las reglas de investidura provisional y la transición electoral usan la calibración inicial del prototipo.
- **Derechos y sociedad.** Aplicación material de los derechos, permisos, cobertura y propiedad mediática completas, memoria política, organización sindical y conflictos internos. La identidad histórica permite distinguir ilegalización, clandestinidad, radicalización, uso de violencia y designación jurídica mediante procesos futuros independientes.
- **Economía.** Empresas, titularidad e intervención, comercio, presupuestos y desarrollo sectorial de servicios y derechos. Se usan todavía los balances y la aplicación de medidas existentes.

[Roadmap](roadmap.md) · [Decisiones](decisiones.md#aprobada)

## Archivos de la fase

| Área | Archivos creados y conexiones modificadas |
| --- | --- |
| Constitución | `src/game/constitution/` con `catalog.ts`, `profiles.ts`, `model.ts`, `rules.ts`, `validation.ts`, `ordinaryLaw.ts`, `reformOpinions.ts`, `reforms.ts` y `transitions.ts`. |
| Gobierno y tiempo | Nuevo `parliament.ts`. Integraciones en `calendar.ts`, `governance.ts`, `legislation.ts`, `meetings.ts`, `politics.ts`, `policyExecution.ts`, `personnel.ts`, `construction.ts`, `simulation.ts`, `worldData.ts` y `types.ts`. |
| Sociedad y registros | `affiliations.ts`, `initiatives.ts`, `initiativeTypes.ts`, `privateMessages.ts`, `navigation.ts`, `news.ts`, `repercussions.ts`, `retention.ts` y `economy/demography.ts` y `economy/model.ts`. |
| Ventanas y guardado | Nuevos `ConstitutionWorkspace.tsx`, `ConstitutionReforms.tsx` y `constitution.css`. Integraciones en `App.tsx`, `MinistryFloatingWindow.tsx`, `PoliticsWorkspace.tsx`, `CongressHemicycle.tsx`, `ParliamentDialogs.tsx`, `PoliticalAudience.tsx`, `CivicWorkspace.tsx`, `CalendarAgendaPanel.tsx`, `ContactCard.tsx`, `ReferenceWindow.tsx`, `VacantPortrait.tsx` y `utils/storage.ts`. |
| Pruebas y documentación | Nuevo `constitution.test.ts`, ajustes a `society.test.ts` y `worldData.test.ts`. Documento especializado y actualizaciones en `AGENTS.md`, `README.md`, `vision.md`, `principios-diseno.md`, `arquitectura.md`, `simulacion.md`, `interfaz.md`, `presidencia-y-sociedad.md`, `iniciativa-y-demandas.md`, `decisiones.md` y `roadmap.md`. |
