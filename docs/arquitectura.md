# Arquitectura técnica

La descripción técnica corresponde a la copia local revisada el 13 de diciembre de 2026. Incluye la economía territorial, los balances físicos, las obras, las empresas, las iniciativas, los agregados internacionales y el [cierre mensual de la Fase 7](#orden-mensual-desde-la-fase-7). El [roadmap](roadmap.md) distingue lo disponible del diseño pendiente.

## Tecnologías y estructura

El juego es una aplicación web de TypeScript con React 19 y Tailwind CSS 4. Vite compila el cliente y sirve la aplicación en desarrollo. Node.js ejecuta el servidor Express 4, que usa Vite como middleware en desarrollo y sirve `dist/` en producción. La ruta `/api/health` comprueba que el servidor responde. El motor y el guardado se ejecutan en el navegador. [Dependencias y comandos](../package.json) · [Servidor](../server.ts) · [Configuración de Vite](../vite.config.ts)

**Independencia tecnológica acordada:** el funcionamiento de Mandate no depende de APIs externas de inteligencia artificial. Los cálculos, las identidades y las actuaciones de los actores se resuelven mediante los sistemas propios del juego. La asistencia de Codex, Google AI Studio u otras herramientas durante el desarrollo es una cuestión separada y no autoriza incorporar servicios de IA al juego en ejecución. La auditoría `6cdf317` retiró la dependencia directa de Gemini y su configuración heredada; no garantiza la compatibilidad de futuros entornos de desarrollo sin comprobación.

El mapa usa D3 Geo y TopoJSON sobre Canvas 2D con capas SVG y controles HTML. Lucide React proporciona iconos de interfaz. El atlas conserva sus geometrías e identificadores. Las banderas nacionales y regionales se resuelven desde la biblioteca local y se solicitan al mostrarlas. [Mapa](mapa.md) · [Interfaz](interfaz.md)

Vite publica `public/` en la raíz de la aplicación y lo copia a `dist/` al compilar. El catálogo provincial relaciona identificadores y regiones, y las topologías por países aportan la geometría que se solicita al acercar el mapa. Las banderas se resuelven por ruta territorial, por lo que varios archivos con el mismo dibujo pueden atender identificadores distintos. Los retratos actuales se dibujan como SVG en React. [Atlas y control territorial](mapa.md) · [Biblioteca de banderas](fase-8.1.md#biblioteca-de-banderas)

| Ubicación | Responsabilidad |
| --- | --- |
| `src/main.tsx` y `src/index.css` | Montaje de React, tema y estilos comunes. |
| `src/App.tsx` | Estado de campaña en React, reloj de ejecución, navegación, coordinación de acciones, paneles y guardado. |
| `src/game/` | Tipos, catálogos, reglas de campaña, simulación y pruebas de lógica. |
| `src/components/` | Mapa, HUD, menús, fichas, ventanas y estilos específicos. |
| `src/debug/` | Herramientas internas de pruebas, con registro y ventana cargados a demanda. |
| `src/utils/` | Persistencia local y audio. |
| `public/` y `scripts/` | Logotipos, banderas, topologías, metadatos de fuentes, regeneración del atlas provincial y comprobación de campañas prolongadas. |
| `docs/` | Visión, reglas de desarrollo, decisiones, estado y documentación especializada. |

## Depuración interna

Vite fija una condición estática en el arranque de desarrollo y en el modo de compilación `internal`. La integración en `App` monta el acceso interno en la barra superior y carga la ventana al abrirla. Los adaptadores llaman a motores ordinarios y entregan su resultado completo al mismo estado de React. El guardado habitual se encarga de los cambios en las magnitudes de campaña. Cada preparación que necesite el reloj suspende sus dos modos mientras se ejecuta. El diagnóstico se calcula en la ventana por petición del usuario. [Registro, dependencias y retirada](debug.md)

## Estado de partida y flujo de datos

`GameState` reúne fecha, minuto del día, escenario y país jugable. Contiene `nations` para las magnitudes nacionales, `regionControllers` para el control territorial, `politics` para la cámara y las elecciones, `constitution` para disposiciones, reformas y jefaturas, `civic` para administración, opinión y personalidades, y la agenda y la crónica. `territorialEconomy` guarda las cuentas territoriales, la población, la producción y el empleo del país que tiene un perfil detallado. El atlas aporta la geometría y los catálogos geográficos. Las ventanas abiertas, el zoom, los borradores de interfaz y los filtros se gestionan como estado de presentación. [Tipos](../src/game/types.ts) · [App](../src/App.tsx)

`createInitialGameState` combina los catálogos y los perfiles económico y constitucional de España para iniciar cada campaña el 1 de enero de 2027. El guardado mantiene la fecha y el identificador de las partidas anteriores para conservar su trayectoria y su secuencia de acontecimientos. Las acciones de interfaz llaman a funciones de `src/game/` que consultan el estado y devuelven un estado actualizado. `App` publica el resultado en React y guarda los hitos de campaña. Los indicadores y vistas de detalle consultan esos datos o derivan los suyos. [Inicialización](../src/game/worldData.ts) · [Persistencia](../src/utils/storage.ts)

## Módulos del juego

| Sistema | Módulos y relación con el resto de la campaña |
| --- | --- |
| Reloj y calendario | `calendar.ts` resuelve el calendario gregoriano, los intervalos y los eventos diarios. `simulation.ts` avanza por minutos o por pasos rápidos de día, semana y mes. `App` ejecuta los intervalos y detiene el reloj según el resultado. |
| Política y elecciones | `politics.ts` reúne partidos, circunscripciones, reparto D’Hondt, intención de voto y legislaturas del prototipo. `governance.ts` tramita pactos, censura y disolución. El reloj aplica el resultado y `constitution/transitions.ts` resuelve el cargo con la designación y los mandatos vigentes. La revisión electoral tendrá una [fase propia](simulacion.md#futuro-sistema-electoral). |
| Parlamento y legislación | `measures.ts` define las medidas y `policies.ts` calcula sus efectos. `parliament.ts` comparte calendario, cola de pleno y reparto de votos. `legislation.ts` coordina las vías ordinaria y constitucional y registra el texto ordinario. `legislativeStability.ts` deriva la fecha de reiteración de las actas guardadas. `meetings.ts` conecta expedientes y compromisos de voto con las audiencias y las relaciones. |
| Constitución | `constitution/catalog.ts` define los artículos universales y `profiles.ts` las disposiciones iniciales de cada país. `rules.ts` centraliza consultas jurídicas y `validation.ts` comprueba la propuesta completa. `reforms.ts` gestiona expedientes, votaciones y efectos, con las transiciones de cargos y calendario en `transitions.ts`. `ordinaryLaw.ts` conecta las medidas existentes con los artículos pertinentes. |
| Ministerios y ejecución | `ministries.ts` y `ministrySections.ts` definen las 17 carteras y sus secciones. `ministryData.ts` proyecta el gasto y obtiene la actividad para cada ficha. `policyExecution.ts` calcula la efectividad del titular y aplica los impactos materiales pendientes. |
| Personalidades y afiliaciones | `characters.ts` y `personalities.ts` inicializan y clasifican los contactos. `affiliations.ts` mantiene afiliaciones independientes. `personnel.ts` aplica nombramientos, ceses, vacantes y relevos. `foreignLeaders.ts` vincula los cortes de `foreignLeaderData.ts` con países y cargos. |
| [Nombres e identidades](generacion-de-identidades.md) | `naming/people.ts` y `naming/companies.ts` comparten los sorteos por clave y `naming/validation.ts`. Los perfiles, vocabularios y formas jurídicas residen en `naming/data/`. Las familias empresariales se indexan por los identificadores de `economy/activities.ts`. |
| Organizaciones, relaciones y popularidad | `relationships.ts` resuelve la identidad propietaria de una relación y el registro que la conserva. `opinions.ts` evalúa el apoyo de organizaciones, los factores personales y la opinión pública. `opinionModifiers.ts` comparte el límite, el desglose y la atenuación. `integrity.ts` aporta corrupción e incidentes. `ideology.ts` actualiza las distribuciones electorales. |
| Repercusiones | `repercussions.ts` agenda los efectos y evita duplicarlos por identificador. `parliamentaryDefeats.ts` registra una pérdida inmediata por resultado y sus modificadores explicables. `constitution/partyProhibitions.ts` evalúa el alcance de la ilegalización dentro de la reacción común a la reforma. |
| Economía territorial | `economy/` simula población, empleo y actividades de las grandes regiones españolas. El cierre mensual agrega el PIB y la población en `Nation`. Los acontecimientos y las leyes alimentan demanda, precios o parámetros productivos. `worldData.ts` activa el perfil del país y los demás países conservan el modelo agregado. |
| Empresas | `enterprises/` añade celdas empresariales, participaciones destacadas, cuentas, dirección, inversiones, propiedad e instrumentos. `profile.ts` contiene las referencias españolas. `model.ts` liquida las cuentas tras el motor territorial y físico. `interventions.ts` aplica el evaluador común y `queries.ts` alimenta la misma ficha desde el directorio, el mapa y las carteras. |
| Recursos e instalaciones | `resources/catalog.ts` y `technologies.ts` definen unidades y reglas. `spain.ts` y `spainPower.ts` aportan datos del país. `workforce.ts` comparte el personal de las actividades, `demand.ts` proyecta insumos y `operations.ts` calcula producción con los límites de `market.ts`. `model.ts` liquida los flujos y `history.ts` conserva los cortes. |
| Construcción | `construction.ts` valida y evalúa propuestas, registra obras y comisiona su resultado. `constructionWork.ts` reserva tesorería y cuadrillas por región y cualificación. El balance físico devuelve la proporción entregada a cada obra. `constructionPublicity.ts` publica los hitos en la crónica y programa su repercusión social. |
| Conectividad | `transportInfrastructure.ts` aporta el catálogo y las referencias. `transportGeography.ts` reutiliza el atlas existente para validar el trazado completo y derivar kilómetros por unidad territorial. `transportNetwork.ts` compone grafos a partir de nodos, vértices y enlaces de campaña. |
| Iniciativas | `initiativeTypes.ts` define situación, actor, objetivo, referencias y expediente. `industryInitiatives.ts` y `transportInitiatives.ts` leen balances y reutilizan la evaluación de proyectos. `initiatives.ts` aplica elegibilidad, prioridad, seguimiento, resolución y límites temporales. |
| Interfaz física | `resources/queries.ts` y `mapLayers.ts` consultan entidades por identificador. `ResourcePanels`, `PhysicalDetailWindow` y `PhysicalMapLayers` comparten las fichas y los balances. La botonera controla las capas que proyecta `WorldMap`. Los enlaces a un yacimiento usan el marcador de su explotación localizada cuando existe. |
| Consulta de infraestructuras | `infrastructureQueries.ts` agrupa los tramos del atlas por región y consulta los territorios de los proyectos. `PublicWorksPanel` reúne las obras guardadas y `RegionInfrastructure` compone el inventario territorial. `TransportDetailWindow` usa la misma ventana base que las fichas físicas. Las capas y la selección utilizan geometría proyectada y los mismos identificadores del inventario. |
| Economía pública | [finance/](../src/game/finance/) conserva el libro, el calendario de deuda y los cierres. `legislation.ts` resuelve la norma. `ministryData.ts` consulta el mismo plan ordinario que [Hacienda](hacienda-publica.md). `civic.performance` recibe la lectura de la economía. |
| Cartera de Hacienda | `TreasuryWindow` organiza la cartera. `TreasuryReport` coordina periodos, gráficos y tooltips de `Explain`. `finance/reports.ts` entrega la previsión y sus tramos desde el mismo cálculo. `finance/treasury.ts` reúne lecturas e hitos y `MinisterAdviceWindow` presenta la evaluación de `finance/treasuryAdvice.ts`. `FinanceLegislation` abre el expediente por identificador. `PublicFinance` comparte el libro con Indicadores y los controles provisionales con Presupuesto de las carteras. |
| Acreedores y negociación | `DebtPanel` muestra entidades y `TreasuryDebtDialogs` consulta préstamos, fechas, pagos y configuración con la ventana movible `TreasuryDialog`. `DebtNegotiation` muestra una cotización de `finance/debt.ts` y `finance/credit.ts` desde `PoliticalAudience`. `meetings.ts` valida al interlocutor y la cita, vuelve a cotizar y registra la intervención tras ejecutar en el libro. El cierre conserva la última evaluación de confianza para explicar su resultado. |
| Ficha legislativa | `LegislativeWindow` guarda el borrador en React y consulta `billOutlook`, `lawForecast.ts` y el evaluador específico del IVA en `finance/vatConsequences.ts`. Las comparaciones reutilizan la liquidación comercial, el libro, el trámite ordinario y la primera repercusión en instantáneas. `LawConsequences` presenta las tendencias y `LawVoteForecast` representa los escaños. La presentación sigue pasando por `proposeBill`. |
| Territorio y mapa | `regions.ts` carga e indexa topologías, provincias, regiones y capitales, y resuelve el control. `spainCities.ts` aporta las capitales provinciales españolas, su población de referencia y los umbrales visuales. `WorldMap`, `CityMarkers`, `RegionDetails` y `ReferenceWindow` consultan el mismo atlas. |
| Agenda, reuniones y mensajes | `appointments.ts` gestiona turnos, disponibilidad, contrapropuestas e invitaciones. `interlocution.ts` selecciona asuntos y comunicaciones ordinarias. `meetings.ts` y `socialInteractions.ts` comparten los resultados de conversación. `commitments.ts` revisa el registro de interlocución original. `privateMessages.ts` produce informes y avisos. `interruptions.ts` coordina los avisos críticos mediante la agenda. |
| Comercio y mundo | `src/game/exchange/` reúne perfiles de país, agregados, precios, comercio, turismo, propuestas, sucesos, señales e históricos. `GameState.exchange` conserva la última liquidación y los cortes. |
| Implantaciones | `enterprises/foreign.ts` usa las mismas compañías, libros, cuotas, inversores y directivos que el motor nacional. `shares.ts` reparte la capacidad entre titulares y tejido residual. |
| Indicadores | `IndicatorCharts.tsx`, `ExchangePanels.tsx` y `TradePanel.tsx` consultan la partida desde las ventanas existentes. Se utilizan React, CSS y SVG. |
| Noticias y retención | `news.ts` publica y vincula entidades. `navigation.ts` traduce una referencia en una ficha válida. `retention.ts` aplica los plazos de registros temporales y comprueba la ventana estadística en guardados anteriores. `statisticalHistory.ts` comparte los límites con los cierres de cada sistema. |
| Persistencia | `src/utils/storage.ts` guarda la campaña en `localStorage` por origen con la clave `mandate_campaign_v1`. Comprime las campañas grandes con GZIP mediante `fflate` y lee el formato JSON previo. Inicializa los perfiles constitucional, empresarial y de intercambios ausentes en partidas de prueba. El estado del autoguardado distingue una escritura correcta de un rechazo de cuota, acceso o escritura. |

[Mapa del repositorio](../src/game/) · [Atlas territorial](mapa.md) · [Presidencia y simulación social](presidencia-y-sociedad.md) · [Economía territorial](economia-territorial.md)

## Tiempo y reproducibilidad

Las funciones existentes `hashSeed` y `randomDraw` se comparten desde `game/random.ts`. Los nombres usan el prefijo `naming/`, el contexto, el identificador de la entidad, el intento y la pieza sorteada. Un reintento deja intactas las claves de los demás sistemas. La reproducibilidad de una creación depende también de los diccionarios y de las reservas vigentes. El motor construye el registro al necesitarlo y conserva el resultado en el contacto o la empresa. La carga admite entidades antiguas sin partes del nombre, país de origen ni denominación jurídica. [Persistencia y límites](generacion-de-identidades.md#determinismo-y-persistencia)

El cierre mensual incorpora las órdenes de obra al balance físico y liquida el avance con las cantidades efectivamente entregadas tras la actualización territorial. Las adiciones de campaña se combinan con el perfil inicial por identificador. El grafo se deriva de las geometrías y referencias operativas. La fase final del cierre revisa las iniciativas y añade comunicaciones a la bandeja privada. El reloj recibe la geografía ya cargada como contexto para evaluar trazados. El guardado serializa proyectos e iniciativas y el atlas y los grafos se reconstruyen al consultar. [Construcción e infraestructuras](construccion-infraestructuras.md) · [Iniciativas](iniciativa-y-demandas.md)

El reloj representa la fecha ISO `YYYY-MM-DD`, el minuto del día y los días transcurridos. La ejecución continua y el avance rápido comparten el paso diario y la resolución de minutos. El paso diario trata los acontecimientos, la evolución política, el bloque cívico, la crónica, la retención y los mensajes. `reachMinute` procesa las repercusiones vencidas hasta el instante alcanzado y detiene el reloj cuando corresponde una cita. Los plenos siguen bloqueando el avance. Las elecciones actualizan el estado en el paso diario y el reloj continúa. [Calendario](../src/game/calendar.ts) · [Simulación](../src/game/simulation.ts)

La semilla de la campaña se guarda en `civic.seed`. Los sorteos simulados reutilizan esa semilla con claves de fecha o entidad para reproducir su secuencia. Los efectos pendientes mantienen su identidad y su instante de ejecución. Al ampliar el motor, verifica la ejecución una sola vez en el avance continuo, diario, semanal y mensual, así como al cargar una campaña cuando proceda. [Repercusiones](../src/game/repercussions.ts) · [Pruebas de campañas](../src/game/longCampaign.test.ts)

El paso cívico utiliza el mismo cambio de día para registrar impulsos y precios. Al entrar en un nuevo mes, actualiza población, empleo y producción y publica sus cuentas para la interfaz y la opinión pública. El guardado conserva la última fecha procesada, el corte inicial, hasta 24 cortes mensuales y 30 ejercicios cerrados. [Modelo económico](economia-territorial.md#reloj-histórico-y-guardado)

El pase físico vive dentro del cierre mensual, después de la asignación laboral y antes de las cuentas. Cada actividad de instalación conserva su identificador de `economy/activities.ts`; los yacimientos y las instalaciones se vinculan por identificadores del atlas y del perfil. El estado dinámico reside en `territorialEconomy.resources`. El perfil de país y los catálogos se cargan desde código. Las instalaciones con capacidad agregada comparten las reglas operativas de los emplazamientos localizados. El despachador resuelve las dependencias circulares con un máximo de tres cálculos del mismo intervalo sobre los mismos stocks iniciales. La interfaz solo consulta los resultados publicados. [Orden de simulación](recursos-energia-medioambiente.md#orden-mensual-e-integración)

La carga de una partida conserva sus reservas y balances. Una instalación añadida al mismo perfil se inicializa a partir del catálogo por su identificador y aporta su primera producción al siguiente cierre. [Persistencia de recursos](recursos-energia-medioambiente.md#interfaz-históricos-y-persistencia)

El calendario comparte los plenos y la cola de repercusiones entre leyes y reformas. Una reforma actualiza las disposiciones de forma conjunta. Las transiciones consultan la vigencia de los expedientes, las fechas electorales, la elegibilidad y los cargos. Los rechazos se registran en el historial y en los modificadores de popularidad y relación. El resultado inmediato y la recepción diferida comparten el identificador de origen y el enlace a la misma noticia. [Tramitación constitucional](constitucion.md#tramitación-mayorías-y-negociación) · [Guardado](constitucion.md#historial-guardado-y-pruebas)

### Orden mensual desde la Fase 7

1. `simulation.ts` usa el calendario y las tiradas existentes para hechos nacionales y mundiales. Al cambiar de mes, `advanceEconomyAndConstruction` comprueba la fecha procesada. El resto del mundo evoluciona con el cierre anterior y las perturbaciones todavía activas.
2. `planExchange` calcula mercados, precios, accesibilidad, costes, demanda de viajes y recursos de estancia. La construcción y las empresas reservan cuadrillas e insumos. Las implantaciones usan la misma bolsa disponible.
3. `advanceTerritorialDay` resuelve población, contratación, producción, balances físicos y precios con esas condiciones. `settleExchange` concilia ventas y consumos, reparte los flujos físicos ya atendidos entre países y acredita aranceles una vez.
4. Se liquidan obras y cuentas empresariales. El gasto ejecutado financia capacidad posterior. El libro de inversión clasifica el origen una vez. `recordExchange` registra el periodo y `marketReactions` evalúa presiones observables. Los detectores comunes revisan iniciativas tras el cierre.
5. Se conserva el último detalle por socio y región, 24 meses de resúmenes, el acumulador anual y hasta 30 ejercicios cerrados. Los cambios se guardan por el mecanismo común con GZIP de nivel 1 para campañas grandes. Las partidas anteriores empiezan a registrar intercambios al cargar, sin reconstrucción retrospectiva.

### Consolidación del cierre en la Fase 7.1

- [demand.ts](../src/game/exchange/demand.ts) guarda en el mercado la referencia de gasto real al abrir la simulación. El cierre usa la estructura del periodo anterior para calcular demanda final e intermedia. [trade.ts](../src/game/exchange/trade.ts) liquida incluso las actividades sin producción propia. Las cantidades físicas siguen a cargo del balance de recursos.
- [constructionWork.ts](../src/game/constructionWork.ts) calcula la capacidad con el empleo regional existente. Cada frente conserva su avance y su clave de entrega. [investment.ts](../src/game/enterprises/investment.ts) asigna los recursos restantes, agrupa las solicitudes de materiales y reparte cada entrega. El libro de inversión imputa a cada región el incremento de gasto efectivamente ejecutado.
- La pérdida efectiva de capacidad queda en la previsión de inversión del cierre siguiente. El cambio de relevancia conserva la actividad dentro del agregado. Los límites de representación se derivan en [shares.ts](../src/game/enterprises/shares.ts).
- [history.ts](../src/game/exchange/history.ts) agrega también los flujos por sector. [explanations.ts](../src/game/exchange/explanations.ts) calcula diferencias sobre los cierres disponibles. Las iniciativas guardan la apertura, la última evaluación y una selección acotada de cambios. El plazo de envío se controla aparte.
- Se conserva el formato de guardado común. Las campañas de prueba anteriores pueden carecer de referencias, desgloses o frentes previos. Se evita reconstruir un pasado que el modelo anterior no registró. Para comparar trayectorias se parte de enero de 2027.

[Contabilidad y límites](comercio-y-economia-mundial.md) · [Informe de la Fase 7](fase-7.md) · [Comprobaciones y rendimiento actuales](fase-7.1.md)

## Separación de responsabilidades

- Mantén los datos iniciales y catálogos en módulos de datos. Separa las reglas de país, partidos, instituciones, Constitución, divisiones, economía y demografía de los procesos compartidos. España es el primer perfil completo previsto.
- Sitúa las acciones y cálculos de simulación en funciones de lógica. Conserva la coordinación temporal, la presentación y la persistencia como responsabilidades distintas.
- Usa identificadores estables y una fuente principal para cada entidad. Una persona conserva su identidad al cambiar de cargo, una organización al aparecer en varios menús y una empresa al operar en varios territorios. Los datos nacionales que admitan agregación se derivarán de los territorios. Las noticias referencian las entidades existentes.
- Reutiliza módulos y componentes donde compartan comportamiento. Mantén las dependencias dirigidas y evita la lógica circular y las abstracciones para necesidades aún indefinidas.

[Principios de diseño](principios-diseno.md) · [Decisiones vigentes](decisiones.md)

## Integración entre sistemas

`GameState.enterprises` conserva los balances, derechos y operaciones empresariales. El perfil reutiliza la producción y la plantilla de `territorialEconomy`. En el cambio de mes se reservan trabajo e insumos para las obras y la inversión empresarial, se liquida el balance físico, se cierran obras y empresas y se revisan las iniciativas. La expansión ordinaria financiada se incorpora al cierre territorial siguiente. Los directores y los representantes sindicales usan `civic.contacts` y `civic.sectorUnions`, con las referencias del registro común. [Empresas](empresas.md)

Cada módulo de simulación calcula sus cambios de estado y publica los resultados que otros sistemas necesitan. Usa fechas del juego e identificadores estables para vincular decisiones, hechos y efectos. Un mismo hito puede aparecer en una ficha, una noticia y un mensaje, con una única fuente para su estado y sus cifras. Por ejemplo, la crónica de un retraso y el aviso ministerial usan el mismo criterio de obra ralentizada. La cobertura se vincula al proyecto y su reacción diferida se resuelve en la cola común. [Construcción](construccion-infraestructuras.md#crónica-y-reacción-social)

- Los detectores de **iniciativas** consultan balances, expedientes y evaluaciones de sus sistemas de origen. El registro compartido gestiona emisores, objetivos y seguimiento. Las ampliaciones reutilizarán esa estructura y la frecuencia adecuada en el reloj de juego. La bandeja ya entrega avisos ministeriales. La agenda y la crónica podrán enlazar las reuniones y los pronunciamientos de otros actores cuando proceda. [Iniciativa y demandas](iniciativa-y-demandas.md)
- Para extender la **repercusión pública** reutiliza la crónica y las referencias de `news.ts` y la programación de `repercussions.ts`. Un hecho puede tener cobertura y efectos de distinta magnitud o en momentos diferentes. Define su visibilidad y qué actores conocen el hecho. Registra cada consecuencia en el módulo que la aplica y usa la misma referencia si varias vistas la explican. [Repercusiones públicas](presidencia-y-sociedad.md#repercusión-pública-y-mediática)
- Consulta **Constitución** para resolver autoridad, procedimientos y compatibilidad en el módulo dueño de la actuación. Los artículos vigentes son la fuente del estado jurídico. El módulo que aplica cada actuación conserva sus efectos y el estado de su ejecución. La crónica conserva la cobertura ordinaria bajo cualquier régimen de prensa en esta fase y sigue las reglas de difusión de cada hecho. [Reglas constitucionales](constitucion.md#datos-y-validación)
- La futura **memoria política** tendrá una persistencia independiente de la crónica y de los modificadores transitorios. Los agregados por colectivos deben conservar el contexto relevante con un coste adecuado para campañas largas. La evolución electoral podrá consultar esas valoraciones junto con la situación presente, con ponderaciones, vigencia y criterios de actualización todavía por diseñar. [Memoria](presidencia-y-sociedad.md#memoria-política-pendiente) · [Elecciones](simulacion.md#futuro-sistema-electoral)
- La **presentación** toma sus cifras de consultas al mismo estado que usa el motor. Los cálculos conservan su responsabilidad en la simulación. La interfaz resume resultados y expone causas, restricciones o márgenes de incertidumbre cuando ayudan a decidir. Las explicaciones y los informes reutilizan los datos y las referencias de la ficha original. [Profundidad informativa](interfaz.md#profundidad-informativa)

Las conexiones futuras se documentan al revisar cada fase. Conserva los puntos en los que podrán incorporarse y comprueba que las reacciones programadas y los efectos materiales se aplican una sola vez. [Criterios de aceptación](principios-diseno.md#revisión-de-diseño-y-aceptación)

### Cierre financiero de la Fase 8

[ledger.ts](../src/game/finance/ledger.ts) abre la posición y registra lotes inmutables. La nación mantiene la caja disponible y la razón deuda/PIB para los consumidores anteriores. El principal se deriva de las obligaciones. Comercio, Empresas, Construcción y los expedientes remiten sus propios importes. Tras la producción, los intercambios, las obras y el cierre empresarial, [model.ts](../src/game/finance/model.ts) liquida las demás bases, obligaciones y vencimientos una vez. Los relojes comparten esta ruta. El mes se identifica por el día 1 del periodo cubierto y el asiento por la fecha real del cierre.

El guardado conserva dos meses de detalle corriente más el mes abierto, 24 cierres mensuales, 30 ejercicios cerrados como máximo, referencias extraordinarias y últimos pagos dentro de la ventana. Las campañas anteriores abren saldos con su caja y deuda existentes, sin reconstrucción retrospectiva. [Informe y límites](fase-8.md).

La apertura española guarda en `Finance.openingReference` el perfil y las magnitudes de apertura. `finance/history.ts` construye la serie de consulta mediante `spainHistory.ts` y la combina con los cierres de campaña dentro de los límites de conservación. El libro mantiene por separado los apuntes y cierres efectivos. El cierre mensual registra el consumo servido a precios de referencia cuando el mercado dispone de esa base. [Histórico y calibración](hacienda-publica.md#histórico-financiero-de-apertura)

### Cierre y valoración de la gestión

Tras el cierre territorial y el libro de Hacienda, `legislation.ts` actualiza la [valoración de la gestión](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida) antes de evolucionar la opinión del día. `management/economy.ts` transforma las series económicas y fiscales en observaciones. `management/persistence.ts` define la adaptación y la disipación comunes. `management/model.ts` conserva la última fecha revisada, el titular, los agregados por ámbito, los ajustes de los asuntos y los hitos ya comunicados. El calendario comparte esa actualización entre todas las velocidades. La carga inicializa las partidas anteriores sin rellenar cierres políticos pasados.

`management/influence.ts` aporta los modificadores a `opinions.ts`. El valor social se integra como contribución cuantificada en la atención y la satisfacción. La popularidad y las relaciones usan sus agregados atribuibles. `management/communication.ts` entrega los hitos a la crónica y las advertencias a la bandeja mediante las referencias habituales. Para ampliar el sistema, registra el evaluador de la nueva situación, su ámbito, cartera y asuntos, y reutiliza la persistencia, la atribución y las consultas comunes.

### Ministerios y cierre de Transporte

`MinisterialWindow` comparte cabecera, interlocutor, consejo, arrastre y navegación. Cada cartera aporta sus consultas y acciones. `LawDossier` abre `LegislativeWindow` por identificador y conserva el IVA como referencia. Las previsiones comparan instantáneas usando el motor legislativo y las funciones de liquidación. El expediente se comparte con las listas de Hacienda, Transporte y los enlaces de campaña.

`MinisterialWindow` coloca `MinistryPeople` al final de Resumen. La rejilla comparte `ContactCard` y los estilos de Presidencia. Consulta las direcciones del perfil ministerial y admite los cargos institucionales que aporta cada cartera. Las fichas y vacantes consultan los titulares y nombramientos de la partida. [Interfaz](interfaz.md#personas-vinculadas-a-los-ministerios)

`BudgetAllocationControl` comparte la escala de financiación con el listado de asignaciones y el ajuste general de las carteras. La posición usa los límites de cada control y la explicación de los niveles por área usa su factor presupuestario. `LegislativeWindow` toma la variante vigente de la campaña como valor inicial de un borrador de opciones.

`transport/profiles.ts` separa la apertura de las reglas. `transport/budget.ts` prepara el reparto de los gastos, que el libro registra por partida. `transport/services.ts` lee los pagos del periodo, actualiza la capacidad efectiva y entrega al siguiente cierre las señales de acceso, combustible y gestión. Los ingresos atribuidos a la cartera y los pagos actuales por línea se agregan en el mismo cierre financiero. `construction.ts` entrega las obras agregadas junto al resto de proyectos. `transport/inventory.ts` deriva el stock de la referencia regional y de los frentes entregados; la serie anual conserva 30 ejercicios. Las partidas anteriores conservan sus obras y empiezan el nuevo histórico en los cierres posteriores a la carga. [Transporte](transporte.md)

`ConstructionAssessment` comparte la vista de `evaluateConstruction` entre las dos modalidades de Transporte. `TransportWorks` y `TransportConstruction` conservan sus entradas y llaman al mismo cauce de aprobación. La ventana estratégica mantiene el borrador local al suspender el diálogo nativo y cede la entrada al selector del mapa. El borrador pasa al registro persistente al aprobar la actuación. [Patrón de evaluación](construccion-infraestructuras.md#patrón-visual-de-evaluación)

### Cierre de Interior

`interior/profile.ts` reúne el catálogo, las referencias de apertura y los coeficientes de campaña. En el cierre mensual, el reloj puede preparar una emergencia antes de la demografía y del balance productivo. Después de liquidar obra, actividad y Hacienda, `interior/model.ts` convierte pagos y obligaciones en prestación. Añade un corte de seguridad y migración. La valoración del Gobierno consulta esos mismos cierres. Las capas temáticas se resuelven desde el atlas y el estado territorial mediante `thematicLayers.ts`. Las cifras regionales de apertura se derivan de la economía inicial. Tras un cierre se guarda solo el balance regional vigente y las series agregadas.

El selector y la leyenda consumen el catálogo por área de `thematicLayers.ts`. Los intervalos de la leyenda derivan de los mismos umbrales que colorean las regiones y la lectura nacional usa el corte de cada sistema. [Atlas](mapa.md#capas-temáticas-y-de-instalaciones)

`interlocution.ts` comparte citas, mensajes, referencias, repercusiones y revisión de compromisos. `interior/interlocution.ts` aporta asuntos y condiciones para la cartera. La ordenación presupuestaria y la evaluación de obras se consolidan en componentes reutilizados por Transporte e Interior. [Interior](interior.md) · [Presidencia](presidencia-y-sociedad.md#agenda-y-comunicaciones)

### Relaciones, compromisos y pausas de Presidencia

Las organizaciones usan sus modificadores ya guardados. Los partidos combinan su afinidad de partida con sus modificadores institucionales. Empresas y acreedores guardan únicamente los modificadores de las entidades que hayan recibido un efecto. Las personas conservan sus propios modificadores. `billRelations.ts` registra la negociación y sus efectos por contraparte; `repercussions.ts` consolida las reacciones coincidentes y la opinión pública sigue consultando las valoraciones de grupo. Las ramas legislativas y judiciales conservan sus reglas directas.

La disponibilidad queda en el registro de la cita cerrada. Los compromisos viven en `civic.interlocution.commitments`. `retention.ts` limpia diálogos y ajustes caducados. Durante la revisión del acuerdo se conserva su identidad original aunque cambie el titular del cargo. `CommitmentsPanel` y `RelationshipValue` comparten los registros y las explicaciones con las fichas y reuniones.

La agenda conserva cada aviso crítico con fecha, minuto y referencia, y `dueEventsToday` conserva los avisos que esperan reconocimiento. La simulación y Debug consultan el mismo bloqueo. Una votación o una cita que también requieran atención siguen su propio paso de resolución en la agenda. El guardado habitual incluye los registros y el orden de los avisos. [Presidencia](presidencia-y-sociedad.md#canales-e-interrupciones) · [D-179 a D-182](decisiones.md#d-179)

### Cierre de Justicia

`src/game/justice/` separa perfil, presupuestos, inventario, leyes, cierre mensual, previsión e interlocución. El cierre de Hacienda aplica Justicia después de Interior y conserva un solo libro en USD. La dotación judicial alimenta el empleo territorial en el siguiente cierre. La previsión legislativa ejecuta el cierre de Justicia sobre instantáneas aisladas, e inhibe las publicaciones. El modelo conserva agregados nacionales y el último corte regional. El perfil detallado se limita a España.

Las obras de Interior y Justicia comparten `ServiceWorks.tsx` y la evaluación de obras. `JusticeWindow.tsx` usa el marco ministerial, la asignación y el catálogo legislativo existentes. Los indicadores y `thematicLayers.ts` consultan la misma lectura. `organizationRegulation` expone la competencia vigente y el estado constitucional de las entidades consultadas. [Justicia](justicia.md)

### Casos judiciales individuales

`GameState.judicialCases` conserva los expedientes y su conocimiento. `justice/cases/model.ts` los revisa al final del mismo paso diario que usan el reloj continuo y el acelerado, después del cierre de Justicia cuando lo hay. `constitution/individualJustice.ts` comparte las consultas constitucionales y ordinarias. `actions.ts` y `custody.ts` usan el relevo de personal, la agenda y el final común `campaignEnd.ts`. El identificador de custodia de la personalidad enlaza el expediente que contiene las fechas. El cierre concilia los intervalos nominales con población, entradas y salidas agregadas, manteniendo las cuentas en Hacienda.

`JudicialCases.tsx` contiene la lista y la ventana común. Las referencias de prensa, mensajes, agenda y personalidades validan el conocimiento antes de abrirla. Los avisos bloqueantes se registran en la agenda y se reconocen una sola vez. Las multas permanecen como obligaciones personales en la resolución hasta su liquidación. [Modelo y verificación](justicia-casos.md)

### Patrimonio y contrapartidas personales

`personalFinances.ts` inicializa y guarda un saldo entero por identidad y los movimientos recientes del jugador. `finance/presidentialSalary.ts` convierte los mandatos del mes cerrado en la obligación del sueldo. `finance/personalPayments.ts` toma los pagos efectivos registrados por el libro común y cruza el cobro de multas con el saldo pendiente de cada resolución. El mismo guardado local conserva la cuenta privada, el libro, el expediente y la fecha del último cierre. El detalle de sus contrapartidas se conserva durante 24 meses de calendario. [Unidades y límites](hacienda-publica.md#sueldo-y-multas-en-el-cierre-mensual)

`origins.ts` distingue indicios autónomos y conductas verificadas del jugador. La apertura coteja estas últimas con el registro del sistema que ejecutó la acción, actualmente `meetings.ts`. `memory.ts` usa la resolución pública en el cálculo de nombramientos y la conserva en `GameState.judicialMemory` al vencer el detalle ordinario. La retención preserva el identificador y el destino del enlace mientras está vigente esa referencia. El guardado serializa el campo opcional junto al resto de la partida. [Memoria pública](justicia-casos.md#memoria-pública-y-nombramientos)

## Gestión territorial compartida

`territory/orders.ts` valida autoridad y conserva los objetivos vigentes de cada servicio. `needs.ts` trae las necesidades de los inventarios y cierres existentes; `roster.ts` distribuye altas, bajas y reasignaciones con un límite mensual común. El ámbito regional usa el mismo evaluador y los mismos frentes de construcción. `territory/budget.ts` desglosa las compras ordinarias y adicionales para el cierre de Hacienda. El pago efectivo alimenta los mecanismos de cada cartera; `decisions.ts` calcula la misma liquidación sobre una copia para el expediente común. `initiatives.ts` y `outcomes.ts` enlazan sus resultados al canal habitual con identificadores de servicio y región. [Modelo territorial](gestion-territorial.md)

## Fichas y retención estadística

La fecha de reiteración se calcula con meses gregorianos desde cada resolución y usa el mayor plazo vigente de la materia. Las reformas conservan las actas necesarias hasta que expire su plazo. El resultado parlamentario guarda el reparto y la identidad de los grupos de la votación. Para actas de partidas anteriores, el recuento procede del acta y los nombres que faltan se recuperan del catálogo de la partida. [Estabilidad y guardado](constitucion.md#historial-guardado-y-pruebas)

`CountryProfile` se monta en la consulta de Internacional. La bandera de `TopHudBar` y las de las ventanas contextuales usan ese destino mediante el identificador del país. `regions.ts` coteja el país del atlas y los controladores de cada unidad mínima. `flags.ts` resuelve archivos por identificador y `foreignLeaders.ts` consulta las jefaturas existentes y selecciona el interlocutor del escenario. La ficha española consulta las disposiciones y las jefaturas vigentes. La agenda y las referencias conservan los mismos identificadores.

`constitution.playerPersonId` identifica el contacto del jugador que consultan Presidencia y la barra de campaña. `appointments.ts` usa ese identificador para excluirlo de las citas. La carga cierra las citas propias abiertas que quedaron registradas en partidas anteriores. `WorldMap` aplica la proyección y la transformación de vista a las coordenadas de sede para colocar los marcadores empresariales.

Cada sistema consolida su cierre antes de cortar su serie. Los periodos cerrados se datan por el ejercicio que representan. La limpieza anual utiliza el reloj de juego. Los datos de alta frecuencia mantienen sus plazos propios y la carga aplica el mismo criterio a la información estadística anterior. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

## Limitaciones observadas

- **Núcleo nacional específico.** `LOCKED_PLAYABLE_NATION_ID` limita la campaña a España. El catálogo constitucional admite perfiles nacionales y el escenario conserva las circunscripciones, los acontecimientos y los procedimientos provisionales del prototipo español.
- **Control e incorporación económica.** Las 19 regiones españolas comparten identificadores con el atlas. Las unidades provinciales y las ciudades mantienen sus funciones cartográficas. La integración económica de territorios incorporados y la evolución individual de ciudades siguen pendientes.
- **Alcance legislativo y presupuestario.** Cada proyecto ordinario contiene un valor o índice de variante y una marca de enmienda. Las comprobaciones constitucionales cubren las variantes con un vínculo jurídico explícito. Quedan por definir los artículos configurables de las leyes ordinarias, las dependencias entre ellas y los procedimientos judiciales. El presupuesto ministerial proyecta costes de personal, servicios, prestaciones y obligaciones con las bases de la campaña. Los plazos de ejecución usan un ritmo común de referencia. [Medidas](../src/game/measures.ts) · [Presupuestos](../src/game/ministryData.ts) · [Aplicación](../src/game/policyExecution.ts)
- **Coordinación concentrada.** `App.tsx` reúne reloj, navegación, guardado y transiciones. `simulateCalendarDay` y `advanceCivicDay` concentran cálculos y efectos de varios sistemas. Al ampliar territorio, producción o instituciones, conviene identificar el paso dueño de cada efecto y reutilizar las etapas existentes.
- **Persistencia e históricos.** Se guarda una campaña en JSON por origen del navegador. La inmersión de territorios, empresas e infraestructuras detalladas aumentará el volumen de datos. La limpieza distingue temporal de histórico, y el historial electoral actual conserva hasta ocho convocatorias. Las partidas de prueba permiten ajustar el esquema con un coste proporcionado.
- **Resolución física.** Se simula una red nacional agregada con un mercado exterior limitado por mercancía, proveedor y acceso. El almacenamiento, las redes detalladas y la ampliación de las cadenas industriales figuran en el alcance pendiente. [Límites de la Fase 3](recursos-energia-medioambiente.md#alcance-pendiente)

## Pruebas y compilación

El repositorio usa `node:test` con `tsx` para los archivos `*.test.ts` de `src/game/`. Las pruebas cubren calendario, atlas, ministerios, elecciones, legislaturas, votaciones, varias velocidades del reloj, personas, opinión, repercusiones, retención y campañas largas. La suite económica verifica agregación territorial, restricciones laborales, continuidad al guardar y una campaña de veinte años. `npm run lint` comprueba los tipos de `src/`, `scripts/`, el servidor y la configuración de Vite sin emitir código. `npm run clean` elimina solo `dist/` mediante Node.js y `npm run build` vuelve a generar la distribución con Vite. La compilación, las dependencias y los temporales quedan fuera del control de versiones.

~~~shell
node --import tsx --test "src/game/*.test.ts" "src/game/**/*.test.ts"
npm run lint
npm run clean
npm run build
~~~

[Pruebas del reloj](../src/game/simulation.test.ts) · [Pruebas de Presidencia](../src/game/presidency.test.ts) · [Pruebas de campañas largas](../src/game/longCampaign.test.ts) · [Pruebas económicas](../src/game/economy.test.ts) · [Pruebas constitucionales](../src/game/constitution.test.ts)

### Extensión de la gestión territorial

Cada cartera especializada expone sus partidas administrativas en `MinistryPlan.serviceLines`. El registro territorial selecciona las compatibles y reutiliza presupuesto, liquidación, evaluación y atribución; no se añade una contabilidad ni un motor de refuerzos por cartera. Los adaptadores de necesidad, medida y efectos deben acompañar la implementación del servicio. [Contrato D-164](gestion-territorial.md#incorporar-una-nueva-cartera-o-servicio).

## Cobertura informativa y repercusiones directas

Justicia evalúa sentencias y cuantifica el impacto en módulos separados. La publicación y el impacto inmediato reutilizan el registro común de noticias y modificadores presidenciales: un identificador de noticia estable, referencia de expediente, fecha inicial de atenuación y caducidad; sin escaneo de noticias históricas ni motor paralelo. La fecha de publicación y el momento de la repercusión son independientes cuando ya existe un plazo político propio. Debug prepara actuaciones mediante registros de campaña que el evaluador ordinario verifica; la compilación pública sigue sin depender de sus escenarios específicos.
