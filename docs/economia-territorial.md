# Economía territorial, demografía y empleo

La Fase 2 simula la economía española en las 17 comunidades autónomas, Ceuta y Melilla. Cada gran región tiene población, mercado laboral y actividades productivas propias. El PIB, la población y el desempleo nacionales se derivan de esos territorios. La campaña del 1 de enero de 2027 adopta esta calibración a partir de referencias fechadas. La Fase 3 incorpora límites físicos de suministro y la operación de instalaciones. [Escenario único](simulacion.md#escenario-único) · [Modelo físico](recursos-energia-medioambiente.md)

## Arquitectura

| Módulo de [`src/game/economy/`](../src/game/economy/) | Responsabilidad |
| --- | --- |
| `spain.ts` | Series de referencia, conciliación y perfil productivo de España por identificador del atlas. |
| `activities.ts` y `types.ts` | Catálogo de actividades, sectores, requisitos y estado serializable. |
| `demography.ts` y `labor.ts` | Cohortes, movimientos de personas, formación y asignación del trabajo. |
| `production.ts` | Demanda, capacidad, productividad, empleo requerido y apertura o cese de actividad. |
| `opening.ts` | Calibra las condiciones de partida de las campañas nuevas con el plan ordinario de comercio, empleo y recursos. |
| `model.ts` y `accounts.ts` | Paso diario, cálculo mensual, agregación nacional, históricos y validación. |
| `reporting.ts` y `queries.ts` | Noticias respaldadas por los cortes de la partida y consultas compartidas por la interfaz. |

`createTerritorialEconomy` recibe el perfil del país y el coeficiente de impuestos netos sobre los productos. `worldData.ts` activa el perfil español cuando es el país jugable. `GameState.territorialEconomy` guarda la economía regional y los datos necesarios para continuarla. `Nation` recibe el PIB nominal anualizado, el crecimiento real interanual o anualizado y la población en millones para el HUD, los presupuestos y las demás consultas existentes. El resto del mundo conserva sus magnitudes nacionales. Cambiar el controlador de una unidad del atlas afecta al control cartográfico y deja la integración económica para su propia fase. [Inicialización](../src/game/worldData.ts) · [Control territorial](mapa.md)

## Datos de partida y conciliación

| Procedencia | Fecha y unidad | Uso |
| --- | --- | --- |
| INE, Censo Anual de Población | 1 de enero de 2026, personas | Totales nacionales de 49.618.622 habitantes, 6.768.886 menores de 16 años y 10.438.474 personas de 65 años o más. [Censo](https://www.ine.es/dyngs/Prensa/es/Censo22026.htm) |
| INE, *España en cifras* y Estadística Continua de Población | 1 de enero de 2025 y 1 de octubre de 2026, personas | Poblaciones regionales iniciales para estimar la distribución censal de 2026. La ECP aporta la escala nacional contemporánea a la EPA del tercer trimestre. [Población por territorio](https://www.ine.es/prodyser/espa_cifras/EEC_2026_PUBLICACION_COMPLETA.pdf#page=54) · [ECP del 3T de 2026](https://www.ine.es/dyngs/Prensa/ECP3T26.htm) |
| INE, Encuesta de Población Activa | 3T de 2026, personas | Población de 16 años o más, ocupados y parados por territorio. Los recuentos en miles se convierten a personas. [EPA del 3T de 2026](https://www.ine.es/dyngs/Prensa/EPA3T26.htm) · [Tablas 6 y 8](https://www.ine.es/prensa/anexo_tablas/es/EPA3T26.zip) |
| INE, Movimiento Natural de la Población | 2025 definitivo, personas por año | Nacimientos y defunciones por residencia, tablas 11 y 14. [Resultados](https://www.ine.es/dyngs/Prensa/MNP2025.htm) · [Tablas](https://www.ine.es/prensa/anexo_tablas/es/MNP2025.xlsx) |
| INE, Estadística de Migraciones y Cambios de Residencia | 2025, personas por año | Saldos regionales interno y exterior. El total de 705.816 salidas y 1.318.586 entradas exteriores sirve de referencia a los flujos. [EMCR](https://www.ine.es/dyngs/Prensa/EMCR2025.htm) |
| INE, Contabilidad Regional y Nacional de España | Avance 2025, millones de EUR a precios corrientes | Peso de cada región en el PIB e impuestos netos nacionales sobre productos. [CRE](https://www.ine.es/dyngs/Prensa/avCRE2025.htm) · [CNA](https://www.ine.es/dyngs/Prensa/CNA2025.htm) |
| Eurostat, `nama_10r_3gva` | 2024, millones de EUR a precios corrientes, NUTS 2 | VAB total y ramas NACE A, B–E, C, F, J y M–N para estimar la composición productiva. [Serie regional](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gva/default/table?lang=es) |

Las series publicadas figuran en `REFERENCES`, junto con el código NUTS 2 de cada territorio. La transformación de esas series está en el mismo módulo y usa repartos enteros que conservan las sumas. [Perfil español](../src/game/economy/spain.ts)

1. **Población estimada por región.** A las cifras regionales de enero de 2025 se añaden el saldo natural y los saldos migratorios de 2025. Se reescala la distribución para sumar el total censal de enero de 2026. La EPA y la mortalidad regional ayudan a estimar cómo se reparte cada grupo de edad, conciliando con los tres totales censales nacionales. Son estimaciones regionales para el juego.
2. **Empleo derivado.** Se escala el número de activos y ocupados de la EPA según el cociente entre la población estimada de 16 años o más y la observada en esa encuesta. Los trabajadores se distribuyen entre actividades en función del VAB y los coeficientes laborales. La mezcla de cualificaciones por actividad y la de los desempleados iniciales son parámetros del juego.
3. **Flujos migratorios estimados.** Las salidas exteriores publicadas para España se prorratean por población regional. Las entradas territoriales resultan de sumar esas salidas al saldo exterior publicado. El saldo interno observado ayuda a estimar las poblaciones iniciales. Los movimientos internos durante la campaña responden al atractivo de cada región.
4. **Reconciliación monetaria.** Las 19 regiones suman 1.688.498 millones EUR en el avance CRE 2025. La partida distribuye su PIB inicial de 1.750 mil millones USD según esos pesos regionales, prorrateando la parte extrarregional. Así se conserva la escala monetaria del juego. El reparto por participaciones evita introducir un tipo de cambio implícito. Los impuestos sobre productos, netos de subvenciones, se estiman con `158.331 / (1.690.012 − 158.331)`, aproximadamente el 10,34 % del VAB.
5. **Composición sectorial derivada.** Agricultura y construcción conservan el peso de sus ramas. Energía toma el 72 % de `B–E menos C`. Alta tecnología toma el 5,5 % de la manufactura, el 54 % de información y comunicaciones y el 6 % de actividades profesionales y administrativas. Industria y servicios toman sus respectivos residuos. Las seis participaciones suman el VAB regional mediante asignaciones exclusivas. Los coeficientes, la selección de actividades concretas y el potencial local constituyen calibración provisional.

En las campañas nuevas, las actividades ordinarias parten de los ocupados del perfil y de las vacantes que permiten absorber la rotación mensual vigente. La estimación distribuye por cualificación exigida el equivalente a unas 2,53 plazas abiertas por cada cien puestos cubiertos. Parte de la salida mensual del 1,2 % de los trabajadores y de la cobertura del 48 % de las plazas abiertas cuando hay candidatos. Las instalaciones físicas mantienen sus requisitos de plantilla.

El plan del mes de apertura estima el efecto de comercio, costes, transporte y temporada sobre la demanda. Al conciliar la oferta con el VAB de cada sector y región, cambia el reparto entre sus actividades, mientras se conservan los totales del perfil. La intensidad laboral parte de los puestos y del volumen que se utiliza al abrir la campaña. Se distinguen los pedidos del mes y su referencia subyacente, sobre la que se vuelven a aplicar en cada cierre las condiciones de mercado y las decisiones del jugador. La cesta de comercio y la previsión física se calculan sobre la apertura conciliada. Los registros mensuales de la campaña empiezan al transcurrir el primer mes. La carga de una partida conserva sus series y su apertura. [Cierre de la auditoría D-225](revisiones/README.md#cierre-auditoria-d225)

## Catálogo y producción

La [cartera de Economía](economia.md) utiliza este catálogo para decidir por sector o actividad existente. Los programas selectivos financian capacidad y modernización en el cierre de empresas. La producción y el empleo siguen sujetos a demanda, cualificaciones, suministros y capacidad. Las cifras de campaña de las empresas destacadas, incluida la inversión extranjera en operación, ya están incorporadas al sector.

La Fase 6 imputa a las empresas destacadas una parte del empleo y el VAB de la actividad. Las cifras nacionales se calculan sobre las celdas territoriales de origen. Se incluyeron ramas representativas en el reparto interno de los sectores iniciales de Andalucía, Cataluña y Madrid para cubrir el catálogo empresarial. Los totales de partida de empleo y VAB se conservan. [Empresas](empresas.md#tejido-empresarial-y-cuentas-territoriales)

| Sector del juego | Actividades | Ejemplos de especialización |
| --- | ---: | --- |
| Agricultura, ganadería y pesca | 21 | Olivar andaluz, ganadería lechera y pesca gallegas, secano castellano y cítricos valencianos. Incluye la explotación forestal. |
| Industria convencional | 27 | Metalurgia y maquinaria vascas, automoción navarra, cerámica valenciana, industria química catalana y construcción naval gallega. |
| Alta tecnología | 16 | Servicios digitales e investigación en Madrid y Cataluña. Los requisitos de cualificación son más altos en investigación, diseño y desarrollo. |
| Comercio y servicios | 27 | Turismo en Baleares y Canarias, finanzas en Madrid y actividades sanitarias, educativas y administrativas en todo el país. |
| Energía | 14 | Actividades económicas de generación, combustibles y redes. |
| Construcción | 7 | Edificación residencial, redes y obras civiles como actividades que emplean personas y aportan VAB. |

Cada actividad pertenece a un sector y registra el ministerio relacionado, los requisitos de empleo y tecnología y su etiqueta de potencial cuando procede. El reparto inicial usa el peso sectorial, la escala del mercado y el potencial. Los coeficientes del catálogo pueden calibrarse en `activities.ts`. Por ejemplo, fruta no cítrica y cítricos tienen asignaciones distintas. La cría de vacuno para carne y el ganado lechero se separan. Los alojamientos, la intermediación turística y la restauración aportan cada uno su propio VAB. El comercio electrónico corresponde al canal especializado, los equipos de telecomunicaciones a fabricación y las redes a servicios. La fabricación aeroespacial convencional y las actividades satelitales avanzadas se clasifican por su actividad principal. El catálogo distingue robotización de equipos de automatización industrial convencional. [Catálogo](../src/game/economy/activities.ts)

- **Valor añadido real de una actividad** = `mínimo(capacidad, demanda) × productividad × proporción de empleo cubierto`. Los puestos básicos, medios y altos ponderan respectivamente 1, 1,15 y 1,35 en esa proporción. La capacidad a productividad actual se obtiene multiplicando la capacidad del estado por la productividad.
- **Producción bruta estimada** = `VAB real / proporción de valor añadido del sector`. Incluye una estimación de consumos intermedios. El PIB utiliza solo VAB e impuestos sobre productos, por lo que las ventas intermedias no se suman de nuevo.
- **Ajuste mensual.** La demanda combina tendencia, población, potencial, ayudas, costes y perturbaciones. La capacidad se acerca un 13 % a su objetivo en cada corte, con límites mensuales y menor inversión si faltan trabajadores. La tecnología, la investigación y la escasez influyen sobre la productividad. Los puestos resultan de la utilización prevista, la intensidad laboral y factores de jornada y productividad.
- **Cambios de estructura.** Cada cuatro meses, como máximo una actividad nueva por región supera los umbrales de demanda, tecnología, potencial y trabajadores disponibles. Las actividades con bajo VAB y menos del 31 % de dotación durante 18 cortes consecutivos pueden cesar. El modelo puede aumentar la producción o reducir sus distintas ramas a ritmos diferentes.

Las magnitudes monetarias usan miles de millones USD por año. La productividad se expresa como índice con base de referencia 100. El uso de capacidad divide el VAB real efectivo por la capacidad a productividad actual. El PIB regional real resulta de `Σ VAB real × (1 + coeficiente de impuestos netos)`. El PIB nominal aplica el índice de precios común al resultado real. El PIB por habitante convierte miles de millones a USD y divide por habitantes. El crecimiento compara el PIB real con el de doce meses antes, usando el periodo desde el inicio anualizado hasta disponer de esa comparación. El desarrollo de 0 a 100 converge gradualmente según tecnología, PIB real por habitante, producción por ocupado, desempleo, cualificación y diversidad sectorial. El índice nacional de desarrollo se pondera por población. [Producción](../src/game/economy/production.ts) · [Cuentas](../src/game/economy/accounts.ts)

La ayuda de crecimiento indica cuánto cambió el PIB en el periodo observado y cuándo ese cambio se expresa a ritmo anual. El valor de apertura es una referencia del escenario. El primer ejercicio completo compara el cierre con esa referencia. Desde el siguiente cierre se pueden comparar balances del mismo mes. [Auditoría D-225](revisiones/README.md#cierre-auditoria-d225)

Las actividades convencionales conservan capacidad, demanda, productividad y ocupación como límites. El factor de abastecimiento de la Fase 3 reduce el resultado efectivo y condiciona el ajuste posterior de demanda y empleo. En las actividades con instalaciones, el VAB deriva de la producción física valorada con el coeficiente inicial. Sus empleos se asignan con el mismo emparejamiento regional. Las plantas y explotaciones se reparten los trabajadores del agregado según sus necesidades de cualificación, modernización y estado.

### Ficha de actividad y desarrollo

**Producción y comercio → Actividades económicas** lista las 112 definiciones existentes y permite buscar, filtrar por sector y ordenar por valor añadido, empleo o nombre. La ficha común consulta por identificador el valor añadido real a ritmo anual, los puestos cubiertos y la distribución territorial. Si hay producción, su participación territorial se mide por valor añadido. Para una actividad que mantiene empleo con producción nula, la distribución usa personas ocupadas. Las actividades sin presencia nacional muestran la situación y, cuando existe, el mercado que satisface la demanda.

El uso de la capacidad divide el valor añadido por la capacidad a la productividad vigente. La proporción de puestos cubiertos cuenta personas frente a puestos. En actividades con datos de abastecimiento, la ficha pondera el resultado que permiten los suministros por el valor añadido que habría permitido la misma capacidad, demanda y plantilla con los insumos atendidos. Las instalaciones físicas consultan su balance operativo. La variación por actividad es la media de los cambios regionales ponderada por valor añadido actual. La consulta de evolución conserva ese alcance mensual. Las series de los sectores completos se leen en Estado de la nación.

Los insumos del diagrama proceden de las reglas de requerimientos físicos, los componentes de la demanda comercial y las instalaciones. Las salidas usan los grupos de bienes y servicios del mercado, la producción física o los servicios vinculados al gasto turístico, según corresponda. La ficha enlaza empresas y regiones por los mismos identificadores del resto de la simulación. Las empresas destacadas ya están incluidas en la actividad. [D-224](decisiones.md#d-224)

**Desarrollo** ofrece el nivel efectivo y, en una consulta contextual, el nivel objetivo. Para cada región, el objetivo combina 12 puntos de base, el nivel tecnológico multiplicado por 0,28, un punto por cada 2.500 USD de PIB real por habitante hasta 27 y un punto por cada 12.000 USD de PIB real por ocupado hasta 9. El empleo aporta hasta 10 puntos según su cuota de la población activa y la cualificación alta de la población activa aporta hasta 18. El aporte por diversidad es ocho veces uno menos la suma de las cuotas sectoriales de valor añadido al cuadrado. Su máximo es 6,67 puntos con los seis sectores equilibrados. Se limita el objetivo de cada región a la escala de 0 a 100 y se recorre el 2,2 % de la distancia hacia él cada mes.

El país pondera por población cada región, tanto en el nivel efectivo como en su objetivo y contribuciones. La consulta explica el aporte al resultado de cada región y muestra la comparación cuando hay un balance anterior consecutivo. Cada nuevo balance guarda la tecnología usada antes de los cambios posteriores. Los balances heredados que carecen de esa referencia conservan el nivel efectivo y el siguiente cierre habilita el desglose. [Cálculo compartido](../src/game/economy/development.ts)

## Población y trabajo

Desde la Fase 7.1 las llegadas exteriores parten del tamaño inicial de cada región. Influyen el atractivo relativo, la evolución del empleo y la diferencia entre vacantes y aspirantes respecto de la población activa. La emigración utiliza residentes actuales y las transferencias interiores restan en origen lo que suman en destino. La salida de participantes por fallecimiento o emigración distingue edades y la jubilación se calcula sobre la cohorte que alcanza el umbral. La formación traslada personas entre niveles sin alterar el total. La tasa de paro resulta de ocupados y activos en cada corte. [Comparación longitudinal](fase-7.1.md)

Las cohortes son menores de 16 años, personas de 16 a 64, y personas de 65 o más. Nacimientos y defunciones se calibran con el Movimiento Natural de 2025. El paso de edad aplica transiciones mensuales de cohorte. La inmigración exterior tiene una composición por edades propia. La emigración, las defunciones y la jubilación retiran participantes del conjunto activo. La inmigración y las cohortes que alcanzan la edad laboral incorporan participantes. La tendencia de la participación y la jubilación también dependen de la atracción económica y de la medida vigente que se haya ejecutado.

La política migratoria efectiva y la libertad de circulación modulan las entradas y salidas exteriores. Interior utiliza los movimientos contabilizados para calcular el estado administrativo, el asilo y la nacionalidad. Las regularizaciones y las nacionalizaciones redistribuyen residentes ya contabilizados. Una emergencia territorial incorpora sus víctimas al mismo corte demográfico. [Interior](interior.md#seguridad-migración-y-capacidad-efectiva)

La movilidad interna responde al paro, el PIB real por habitante, las vacantes y el desarrollo en comparación con el país. Cada traslado aplica el mismo número de personas y participantes por cualificación en el origen y en el destino. Un movimiento interno conserva la población española y la composición laboral de quienes se desplazan. La formación cambia la cualificación de los trabajadores existentes. Por ejemplo, las tasas base de promoción anual aproximadas son 2 % de básica a media y 1,6 % de media a alta, antes del efecto educativo. El modelo contempla también pérdida de cualificación. [Demografía](../src/game/economy/demography.ts)

- **Población en edad laboral** incluye residentes de 16 años o más, con participación reducida de la cohorte de 65 o más. **Activos** son los ocupados y los desempleados disponibles. **Inactivos** resultan de restar los activos a la población de 16 años o más.
- **Ocupados** son quienes cubren un puesto. **Puestos** suman ocupados y vacantes. **Tasa de actividad** divide activos por población de 16 años o más. **Tasa de paro** divide desempleados por activos.
- El motor distingue puestos por cualificación requerida y trabajadores por cualificación real. Una persona puede ocupar puestos del mismo nivel o inferiores. Se conservan las asignaciones viables y se liberan excesos antes de contratar. Las vacantes especializadas se cubren primero según la presión de demanda y la productividad de la actividad. El paso puede ofertar cerca del 48 % de las plazas abiertas de una categoría. Los trabajadores que se separan de un puesto por rotación, alrededor del 1,2 % de la plantilla por corte, permanecen en la población activa y pueden encontrar puesto en el corte siguiente.
- La escasez de cualificación contrasta plazas abiertas y personas disponibles con la preparación suficiente dentro de cada región. Se atribuye a los sectores en proporción a sus vacantes de ese nivel. Trabajo e Indicadores agregan las necesidades territoriales de forma que la disponibilidad de otra región no oculte una escasez local. [Asignación laboral](../src/game/economy/labor.ts) · [Consultas](../src/game/economy/queries.ts)

## Gobierno, acontecimientos e interfaz

La aprobación conserva las reglas parlamentarias existentes. `advancePolicyExecution` aplica el cambio material por tramos. Cada día progresa según la efectividad del titular ministerial y la base de 28 días de ejecución. La magnitud aplicada parte de la diferencia respecto al valor base dividida por la unidad de efecto de cada medida. El corte mensual incorpora el cambio alcanzado.

| Medidas de la partida | Efecto territorial |
| --- | --- |
| Subvenciones agrarias y ayudas industriales | Demanda, capacidad y condiciones de apertura en su sector. |
| Investigación pública | Productividad, especialmente en alta tecnología, oportunidad de apertura tecnológica y un efecto menor sobre cualificación. |
| Becas y tasas universitarias | Ritmo de adquisición de cualificación. |
| Salario mínimo y cotización patronal | Costes laborales en función de la composición del empleo. |
| Jornada laboral | Horas disponibles por trabajador para una demanda y capacidad dadas. |
| Edad de jubilación | Salidas de la actividad y participación laboral. |
| Prestación por desempleo | Impulso a la demanda. |

Las medidas conectadas canalizan el cambio de crecimiento por la vía productiva. La ejecución conserva los efectos fiscales y las otras métricas del catálogo. Las medidas con un efecto genérico de crecimiento y las huelgas y noticias existentes se aplican como impulsos de demanda nacionales o sectoriales. Cada mes queda el 60 % del impulso anterior. La inflación se acumula por día con `(1 + tasa anual / 100) ^ (días / 365,2425)`. Los cambios de inflación asociados a sucesos pierden un 40 % de su efecto pendiente al mes. El cambio de precios acumulado se incorpora al PIB nominal del corte. Los cambios de inflación de las políticas siguen su ejecución habitual. [Ejecución](../src/game/policyExecution.ts) · [Simulación](../src/game/simulation.ts)

Las inquietudes de empleo y economía leen la tasa de desempleo y el crecimiento de las cuentas. Los cortes pueden producir noticias por cambios de paro, escasez, actividad industrial, deterioro o aparición de tecnología. Se selecciona un titular por corte y se espacian durante 90 días las noticias del mismo tema y territorio. Las reacciones que lo requieren se tramitan mediante repercusiones ya existentes. El jefe de gabinete puede informar del hallazgo por la bandeja privada. [Noticias económicas](../src/game/economy/reporting.ts) · [Inquietudes](../src/game/issues.ts)

**Territorio → Regiones** ofrece las pestañas General, Economía, Empleo y Evolución. La ficha del mapa muestra las cifras principales y enlaza al detalle. **Indicadores** reutiliza los cortes para Economía, Demografía, Empleo y Desarrollo. Los ministerios de Agricultura, Industria, Ciencia, Economía, Trabajo y Educación consultan el mismo estado. El catálogo se agrupa por sectores desplegables y se puede buscar por actividad. [Interfaz](interfaz.md) · [Paneles](../src/components/EconomyPanels.tsx)

### Demanda exterior, turismo y capital

El escenario detallado utiliza el mismo valor añadido para las cuentas empresariales, la especialización y el PIB. Los [intercambios](comercio-y-economia-mundial.md) atribuyen ventas y costes a esa producción. La demanda de base se conserva separada de las variaciones transitorias de visitantes y precios. La facturación turística se concilia con las ventas disponibles. Las pernoctaciones afectan al consumo, sin agregar residentes al padrón. La [inversión](comercio-y-economia-mundial.md#seccion-inversion-extranjera) ejecutada alimenta la producción posterior.

### Recaudación y demanda

El factor de impuestos netos sobre los productos mantiene la valoración a precios de referencia. El [libro de Hacienda](hacienda-publica.md) calcula cobros nominales por separado. El cambio de tipos indirectos introduce una presión transitoria en precios. Las compras interiores y turísticas responden a costes y renta disponible. La fiscalidad laboral interviene en la movilidad exterior. Las capacidades efectivas de Educación y Ciencia influyen gradualmente en formación e investigación. La ficha de cada región identifica servicios atribuidos, obras y compromisos.

## Reloj, histórico y guardado

Los cierres comparables alimentan la valoración política de la gestión sostenida. El motor contrasta ocupados y activos, calcula la evolución trimestral del PIB real y usa el cociente entre PIB nominal y real para comparar el índice de precios observado. La señal de capacidad de compra usa el salario neto real por ocupado de Hacienda cuando están disponibles ambos cortes. [Valoración de la gestión](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida)

Las series de economía, población, empleo y desarrollo comparten una ventana de 24 meses y 30 ejercicios cerrados. El corte inicial de cada región mantiene su función de referencia. Los flujos demográficos se suman y la población y el empleo conservan la posición al cierre. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

La inversión empresarial financiada usa el reparto de insumos y cuadrillas de la campaña. Sus ampliaciones y mejoras de productividad se incorporan al cierre territorial siguiente con los límites de demanda, tecnología y personal. Los balances empresariales conservan sus propios cortes mensuales y anuales.

El cambio de día registra los impulsos, el progreso de las leyes y los precios. El primer día de cada mes aplica demografía, cualificación, movilidad, producción y agregación. El reloj continuo y los avances rápidos llegan al mismo paso diario. El motor guarda la última fecha procesada y usa el calendario simulado para aplicar una vez cada corte.

Se conserva el estado inicial, un máximo de 24 cortes mensuales recientes y un corte cada 1 de enero. El histórico contiene agregados por país, región y sector. Los cortes demográficos anuales nuevos acumulan los flujos de los meses del ejercicio. La vista marca cuántos meses incluye cada corte. Los niveles corrientes de capacidad, empleo y abastecimiento se guardan en la partida junto con los balances físicos y sus históricos compactos. Las partidas de prueba anteriores conservan su fecha y cuentas disponibles. Las estructuras económicas incoherentes se rechazan con un aviso en consola. [Paso económico](../src/game/economy/model.ts) · [Guardado](../src/utils/storage.ts)

## Verificación y alcance pendiente

Las [pruebas de economía](../src/game/economy.test.ts) concilian los agregados, validan el empleo y los traslados, ejercitan el ciclo de una ley aprobada, comparan velocidades del reloj y guardado y ejecutan campañas de 3 y 20 años con semilla fija. Los resultados son trayectorias simuladas. El ahorro de información histórica evita conservar todas las actividades de cada región en cada mes.

| Indicador | Inicio, enero de 2027 | Campaña de 20 años, enero de 2047 |
| --- | ---: | ---: |
| Población | 49.618.622 | 61.578.915 |
| PIB real, miles de millones USD | 1.750,00 | 2.587,24 |
| PIB nominal, miles de millones USD | 1.750,00 | 5.527,56 |
| Ocupados | 22.905.427 | 30.372.175 |
| Paro | 10,18 % | 1,20 % |

Con los balances físicos de Fase 3, el guardado de esa campaña ocupa 2.398.253 bytes en JSON UTF-8. En la comparación a tres años, el PIB real fue de 1.920,61 mil millones USD en la campaña base y 1.938,86 con dos reformas aprobadas, becas y ayudas industriales. La población activa de cualificación alta pasó de 6.119.198 en la campaña base a 6.631.528 en la campaña con reformas. Los resultados se obtienen ejecutando `node --import tsx --test src/game/economy.test.ts`.

La simulación utiliza un deflactor común y una representación agregada de envejecimiento, formación, demanda, inversión y rotación. Los coeficientes se pueden recalibrar cuando se amplíen las fuentes. Los balances físicos tienen cobertura parcial y el mercado agregado usa precios de referencia. El motor comparte las cuentas de [empresas](empresas.md), [comercio bilateral](comercio-y-economia-mundial.md) e [infraestructuras](construccion-infraestructuras.md). El [roadmap](roadmap.md) recoge la formación detallada de precios, los presupuestos, la incorporación económica territorial y la evolución de ciudades. Las medidas futuras de inmigración pueden reutilizar los flujos existentes.

### Obra pública y conectividad

Las obras agregadas pueden asignarse por necesidad automáticamente o concentrarse en una región indicada por el Gobierno. Comparten la oferta territorial de trabajadores, materiales y financiación. Los refuerzos graduales de servicios se reflejan en cobertura, actividad y costes a través de los modelos existentes, sin crear producción o empleo por decreto. [Gestión territorial](mapa.md#seccion-gestion-territorial)

Las obras ordinarias de Transporte entregadas modifican el inventario regional. Su escala y el servicio efectivo cambian el acceso de pasajeros, el acceso de carga y la demanda de combustible. El comercio, el turismo y los balances físicos consumen esas mismas señales. [Transporte](transporte.md#resultados-iniciativa-y-límites)

La actividad constructiva usa cuadrillas del empleo existente, separadas por cualificación y compartidas entre proyectos. Los kilómetros recorridos por una obra reparten sus necesidades regionales. El gasto y la demanda que llegan a las actividades corresponden al trabajo ejecutado y a los insumos físicos consumidos.

La conectividad usa pares de nodos operativos, alternativas convencionales y tiempos de viaje ponderados por capacidad y conservación. Los datos municipales atribuyen una parte de la población y del PIB regional a los nodos para estimar demanda. Los efectos de carga y pasajeros modulan las actividades ya existentes a partir de la diferencia respecto a la red inicial. Dos caminos que sirven el mismo par tienen un beneficio marginal limitado por la alternativa disponible. Transporte usa esta evaluación para recomendar conexiones con utilidad territorial. [Construcción](construccion-infraestructuras.md) · [Iniciativas](iniciativa-y-demandas.md)
