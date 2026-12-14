# Arquitectura técnica

La descripción técnica corresponde a la copia local revisada el 13 de diciembre de 2026. Incluye la economía territorial, los balances físicos, las obras, las empresas, las iniciativas, los agregados internacionales y el [cierre mensual de la Fase 7](#orden-mensual-desde-la-fase-7). El [roadmap](roadmap.md) distingue lo disponible del diseño pendiente.

## Tecnologías y estructura

El juego es una aplicación web de TypeScript con React 19 y Tailwind CSS 4. Vite compila el cliente y sirve la aplicación en desarrollo. Node.js ejecuta el servidor Express 4, que usa Vite como middleware en desarrollo y sirve `dist/` en producción. La ruta `/api/health` comprueba que el servidor responde. El motor y el guardado se ejecutan en el navegador. [Dependencias y comandos](../package.json) · [Servidor](../server.ts) · [Configuración de Vite](../vite.config.ts)

El mapa usa D3 Geo y TopoJSON sobre Canvas 2D con capas SVG y controles HTML. Lucide React proporciona iconos de interfaz. El atlas conserva sus geometrías e identificadores. Las banderas nacionales y regionales se resuelven desde la biblioteca local y se solicitan al mostrarlas. [Mapa](mapa.md) · [Interfaz](interfaz.md)

| Ubicación | Responsabilidad |
| --- | --- |
| `src/main.tsx` y `src/index.css` | Montaje de React, tema y estilos comunes. |
| `src/App.tsx` | Estado de campaña en React, reloj de ejecución, navegación, coordinación de acciones, paneles y guardado. |
| `src/game/` | Tipos, catálogos, reglas de campaña, simulación y pruebas de lógica. |
| `src/components/` | Mapa, HUD, menús, fichas, ventanas y estilos específicos. |
| `src/utils/` | Persistencia local y audio. |
| `public/` y `scripts/` | Logotipos, banderas, topologías, metadatos de fuentes, regeneración del atlas provincial y comprobación de campañas prolongadas. |
| `docs/` | Visión, reglas de desarrollo, decisiones, estado y documentación especializada. |

## Estado de partida y flujo de datos

`GameState` reúne fecha, minuto del día, escenario y país jugable. Contiene `nations` para las magnitudes nacionales, `regionControllers` para el control territorial, `politics` para la cámara y las elecciones, `constitution` para disposiciones, reformas y jefaturas, `civic` para administración, opinión y personalidades, y la agenda y la crónica. `territorialEconomy` guarda las cuentas territoriales, la población, la producción y el empleo del país que tiene un perfil detallado. El atlas aporta la geometría y los catálogos geográficos. Las ventanas abiertas, el zoom, los borradores de interfaz y los filtros se gestionan como estado de presentación. [Tipos](../src/game/types.ts) · [App](../src/App.tsx)

`createInitialGameState` combina los catálogos y los perfiles económico y constitucional de España para iniciar cada campaña el 1 de enero de 2027. El guardado mantiene la fecha y el identificador de las partidas anteriores para conservar su trayectoria y su secuencia de acontecimientos. Las acciones de interfaz llaman a funciones de `src/game/` que consultan el estado y devuelven un estado actualizado. `App` publica el resultado en React y guarda los hitos de campaña. Los indicadores y vistas de detalle consultan esos datos o derivan los suyos. [Inicialización](../src/game/worldData.ts) · [Persistencia](../src/utils/storage.ts)

## Módulos del juego

| Sistema | Módulos y relación con el resto de la campaña |
| --- | --- |
| Reloj y calendario | `calendar.ts` resuelve el calendario gregoriano, los intervalos y los eventos diarios. `simulation.ts` avanza por minutos o por pasos rápidos de día, semana y mes. `App` ejecuta los intervalos y detiene el reloj según el resultado. |
| Política y elecciones | `politics.ts` reúne partidos, circunscripciones, reparto D’Hondt, intención de voto y legislaturas del prototipo. `governance.ts` tramita pactos, censura y disolución. El reloj aplica el resultado y `constitution/transitions.ts` resuelve el cargo con la designación y los mandatos vigentes. La revisión electoral tendrá una [fase propia](simulacion.md#futuro-sistema-electoral). |
| Parlamento y legislación | `measures.ts` define las medidas y `policies.ts` calcula sus efectos. `parliament.ts` comparte calendario, cola de pleno y reparto de votos. `legislation.ts` coordina las vías ordinaria y constitucional y registra el texto ordinario. `meetings.ts` conecta expedientes y compromisos de voto con las audiencias y las relaciones. |
| Constitución | `constitution/catalog.ts` define los artículos universales y `profiles.ts` las disposiciones iniciales de cada país. `rules.ts` centraliza consultas jurídicas y `validation.ts` comprueba la propuesta completa. `reforms.ts` gestiona expedientes, votaciones y efectos, con las transiciones de cargos y calendario en `transitions.ts`. `ordinaryLaw.ts` conecta las medidas existentes con los artículos pertinentes. |
| Ministerios y ejecución | `ministries.ts` y `ministrySections.ts` definen las 17 carteras y sus secciones. `ministryData.ts` proyecta el gasto y obtiene la actividad para cada ficha. `policyExecution.ts` calcula la efectividad del titular y aplica los impactos materiales pendientes. |
| Personalidades y afiliaciones | `characters.ts` y `personalities.ts` inicializan y clasifican los contactos. `affiliations.ts` mantiene afiliaciones independientes. `personnel.ts` aplica nombramientos, ceses, vacantes y relevos. `foreignLeaders.ts` vincula los cortes de `foreignLeaderData.ts` con países y cargos. |
| [Nombres e identidades](generacion-de-identidades.md) | `naming/people.ts` y `naming/companies.ts` comparten los sorteos por clave y `naming/validation.ts`. Los perfiles, vocabularios y formas jurídicas residen en `naming/data/`. Las familias empresariales se indexan por los identificadores de `economy/activities.ts`. |
| Organizaciones, inquietudes y popularidad | `organizations.ts` e `issues.ts` aportan catálogos. `opinions.ts` conecta valoración, atención y satisfacción con los factores nacionales y el comportamiento de organizaciones. `integrity.ts` aporta corrupción e incidentes. `ideology.ts` actualiza las distribuciones ideológicas que usa la política. |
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
| Ficha legislativa del IVA | `VatLawWindow` guarda el borrador en React y consulta `billOutlook` y `finance/vatConsequences.ts`. La comparación reutiliza la liquidación comercial, la base fiscal, la aprobación ordinaria y su primera repercusión en instantáneas. `LawConsequences` presenta las tendencias, y `LawVoteForecast` representa los escaños con la geometría parlamentaria existente. La presentación del texto sigue pasando por `proposeBill`. |
| Territorio y mapa | `regions.ts` carga e indexa topologías, provincias, regiones y capitales, y resuelve el control. `spainCities.ts` aporta las capitales provinciales españolas, su población de referencia y los umbrales visuales. `WorldMap`, `CityMarkers`, `RegionDetails` y `ReferenceWindow` consultan el mismo atlas. |
| Agenda, reuniones y mensajes | `appointments.ts` gestiona turnos, contrapropuestas, motivos opcionales en el modelo e invitaciones. `meetings.ts` resuelve acciones con el interlocutor. `privateMessages.ts` produce informes y consultas a partir del estado. La bandeja filtra los mensajes retirados por el jugador. |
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

## Fichas y retención estadística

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

El repositorio usa `node:test` con `tsx` para los archivos `*.test.ts` de `src/game/`. Las pruebas cubren calendario, atlas, ministerios, elecciones, legislaturas, votaciones, varias velocidades del reloj, personas, opinión, repercusiones, retención y campañas largas. La suite económica verifica agregación territorial, restricciones laborales, continuidad al guardar y una campaña de veinte años. `npm run lint` ejecuta el comprobador de tipos sin emitir código. `npm run build` ejecuta Vite.

~~~shell
node --import tsx --test "src/game/*.test.ts" "src/game/**/*.test.ts"
npm run lint
npm run build
~~~

[Pruebas del reloj](../src/game/simulation.test.ts) · [Pruebas de Presidencia](../src/game/presidency.test.ts) · [Pruebas de campañas largas](../src/game/longCampaign.test.ts) · [Pruebas económicas](../src/game/economy.test.ts) · [Pruebas constitucionales](../src/game/constitution.test.ts)
