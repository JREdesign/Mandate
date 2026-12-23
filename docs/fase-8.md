# Fase 8 · Hacienda pública, fiscalidad, gasto y deuda

**13 de diciembre de 2026 · Implementación local sobre la Fase 7.1** · `b3c75ae8bb885c11742c234b41914b364f7aa540` · España, enero de 2027.

[Guía de Hacienda y fuentes de calibración](hacienda-publica.md) · [Mediciones completas en CSV](fase-8-resultados.csv) · [Reproducción](../scripts/check-finance.mjs) · [Decisiones](decisiones.md).

## 1. Arquitectura de Hacienda

El módulo [finance](../src/game/finance/) conserva en `GameState.finance` el periodo abierto, cierres, deuda, pagos pendientes, capacidad y señales. Usa el país de `playerNationId`. Los datos españoles residen en el perfil del escenario. Las reglas de contabilidad, previsiones, calendario y crédito se comparten. La separación permite que un ministerio comunique una operación y que todos los paneles consulten su resultado.

El reloj pasa por `advanceEconomyAndConstruction`. Las transacciones extraordinarias se registran en su fecha. Tras los cálculos del mercado, la producción, los frentes y las empresas, `closeFinance` liquida las demás partidas una sola vez. Un segundo cierre de la misma fecha no altera el estado. No se han añadido dependencias ni consultas a servicios externos en campaña.

## 2. Integración contable

La revisión de las escrituras de tesorería concentró las operaciones jugables en [post](../src/game/finance/ledger.ts). La generación del mundo establece la posición inicial. Se retiró el ajuste provisional de caja por políticas. El libro emplea miles de millones de USD corrientes. [La matriz de movimientos](hacienda-publica.md#libro-y-calendario) explica el signo y la contrapartida.

| Sistema que origina la operación | Importe que recibe Hacienda |
| --- | --- |
| Comercio | Cuota del arancel ya contenida en las compras sujetas de cada producto. |
| Empresas | Sociedades neto, exenciones informativas, dividendos, intereses y recuperación del principal prestado. |
| Intervenciones | Compras, ventas, nacionalizaciones, privatizaciones, capital, crédito y rescates. Un préstamo crea un activo para el Estado. |
| Programas | Reserva al aprobar, ejecución por lo entregado y reintegro por el remanente, también en ayudas a implantaciones extranjeras. |
| Obras | Compromiso, avance público por frente y liberación al cancelar. La construcción empresarial con caja propia se separa. |
| Presidencia y servicios | Costes puntuales, como el informe de investigación, y obligaciones ordinarias por cartera. |
| Tesoro | Emisiones, amortizaciones, operaciones de sustitución, asistencia, intereses y obligaciones vencidas. |

## 3. Impuestos

Se mantienen nueve figuras activas de partida y dos disponibles para crear, tabaco y alcohol. El [catálogo de once figuras](hacienda-publica.md#impuestos) detalla importes, bases, límites y aproximaciones. El editor permite escribir el valor y usar incrementos con unidad. Se muestra el marginal superior del IRPF y la estimación del tipo medio.

La tramitación usa el mismo texto que el Parlamento. El alta, la reforma y la supresión conservan identidad, propuesta, resultado e historial. Se rechazan duplicidades pendientes y se conservan las consecuencias de una derrota y las restricciones del Gobierno y la oposición. El criterio original de esta fase permitía un impuesto vigente al 0 %. La decisión D-139 equipara desde la revisión de Hacienda el tipo cero con la supresión, que abarca el cobro de los aranceles bilaterales. [Regla vigente](hacienda-publica.md#impuestos)

## 4. Gasto ministerial

Las 17 carteras comparten el cálculo del plan, desglose, costes mensuales y anuales, compromisos y ejecución. El tramo ajustable del 60 al 150 % modifica solo una parte del coste de servicios. El pago de pensiones, prestaciones, nóminas y otros derechos responde a sus leyes y bases demográficas. El resultado constituye el presupuesto. Se mantiene la decisión de prescindir de una votación anual específica.

La ejecución depende de trabajadores, suministros, competencia y obligaciones pendientes. El índice de capacidad se acerca gradualmente al resultado financiado. Educación, investigación y dirección de obras lo utilizan en sus cálculos. Las carteras sin un modelo propio muestran sus recursos y carencias, sin adjudicarles resultados sectoriales inventados.

## 5. Tesorería

La caja abre con 245. En el primer año de referencia de la semilla 42 se cierra con 37,104. La diferencia de 207,896 combina el déficit de 32,021 y una reducción de principal de 175,875, con redondeos a tres decimales. El usuario puede revisar cobros, pagos, emisiones y principal en Resumen. Una reserva ya descontada reduce la disponibilidad y solo afecta al gasto cuando se ejecuta. La cancelación devuelve el importe recuperable.

## 6. Déficit y superávit

El resultado por devengo incluye intereses y obligaciones impagadas. Las transacciones financieras y el pago de atrasos se presentan aparte. Una prueba combina gasto de 5, préstamo de 12, refinanciación de 8 y amortización de 4. La tesorería termina en 248, el principal aumenta en 8 y el saldo fiscal permanece en −5.

La barra indica el número de meses cerrados disponibles, hasta doce. El denominador de saldo y deuda es el PIB nominal anualizado. La previsión anual usa ingresos recientes y las obligaciones ordinarias del plan vigente. Los gráficos históricos muestran los cierres reales de la partida.

## 7. Deuda

La posición heredada asciende a 1.758,75 sobre 1.750 de PIB. Se agrupa en dos carteras con pagos escalonados, sin abono de dinero al abrir la partida. Se conservan principal, calendario, tipo, historial, acreedor y estado. Hay amortización anticipada, refinanciación y dos formas de asistencia diferenciadas. La [regla de crédito](hacienda-publica.md#crédito-y-crisis) limita la oferta según confianza, ingresos y carga acumulada.

Se puede desactivar la financiación automática y cambiar su límite mensual. Los atrasos y vencimientos pendientes se muestran por separado del déficit. Al liquidarlos se reduce la caja sin repetir el gasto. Los impagos prolongados pueden restringir la oferta, encarecer la deuda, interrumpir actuaciones y deteriorar la capacidad del Estado.

## 8. Acreedores

La categoría única **Acreedores** contiene representantes de dos grupos privados, un fondo supranacional y un Estado extranjero. Las dos carteras iniciales pertenecen a los grupos privados. La titularidad de la obligación subsiste aunque se retire la persona. Las ofertas del fondo y del Estado son instrumentos ficticios y limitados. El fondo puede ofrecer una ayuda sin devolución para atrasos persistentes. Se conserva la distinción entre institución, identidad personal y cuenta pública.

La revisión de Financiación conecta las operaciones extraordinarias con la agenda y las reuniones de estos representantes. La configuración de crédito automático queda en una ventana propia. [Procedimiento vigente](hacienda-publica.md#consulta-y-negociación)

## 9. Financiación territorial

Se registra el destino de las actuaciones que lo tienen, incluidas las ayudas empresariales, y la ejecución por frente de cada obra. Demografía y necesidades ponderan la distribución de enseñanza y sanidad. Los costes generales permanecen a escala nacional. La ficha regional permite consultar el último gasto atribuido, la parte de obras y los compromisos en curso. El mismo gasto aparece en el total ministerial una única vez.

## 10. Interfaz

En la interfaz de la Fase 8, los tres accesos desde la barra abrían una cartera de cinco pestañas. La revisión posterior reúne las mismas consultas y actuaciones en **Resumen**, **Legislación** y **Financiación**. [Navegación vigente](interfaz.md#hacienda-y-navegación-financiera).

**Indicadores → Finanzas públicas** permite comparar ingresos, gastos, saldo, deuda, caja, intereses y presión fiscal con los periodos compartidos. El desglose de las 17 carteras procede de los mismos cierres. Los controles que comprometen fondos comprueban la autoridad también en el motor.

## 11. Consecuencias económicas

Los tributos afectan a bases y canales concretos. Los salarios cubiertos, el consumo servido, los beneficios, el turismo, las importaciones, el uso final de derivados y las emisiones producen distintas trayectorias. La presión sobre los precios se actualiza al cambiar el tipo. Los costes laborales, la rentabilidad, la inversión, las ventas y la movilidad se transmiten al resto del modelo. El valor añadido mantiene su definición previa. La recaudación por sí sola no produce PIB.

En una prueba preliminar de cierres mensuales, indexar insuficientemente los costes reales permitió acumular 4.549,53 de caja frente a un PIB nominal de 8.677,48 en treinta años. Se revisó la relación de salarios, servicios y prestaciones con productividad y población. Se comprobó después con campañas diarias completas. Son recorridos distintos, por lo que esa observación sirve como diagnóstico y no como estimación aislada del efecto de los coeficientes.

## 12. Repercusiones políticas

Las leyes mantienen debate, resolución y consecuencias públicas. La financiación de carteras, la deuda y las cancelaciones remiten noticias y reacciones con referencias. Las actuaciones ya cubiertas por obras y empresas conservan sus propios anuncios. Las señales de cierre priorizan los problemas detectados y evitan noticias por cada recibo.

Se distinguen la posición ideológica, los intereses organizativos, las relaciones y la situación de la economía. La penalización por impagos varía con su cuantía, persistencia, desempleo, inflación y responsabilidad. La continuidad en oposición sigue disponible. El [diseño de vulnerabilidad personal](mandate-brainstorming-poder-territorio-identidad.md#18-vulnerabilidad-protección-presidencial-y-final-de-partida) queda fuera de la simulación actual.

## 13. Iniciativas

El registro común incorpora señales sobre déficit, cobertura de vencimientos, crédito, revisión de impuestos y oportunidades de amortizar. Las demás carteras pueden pedir recursos. Los acreedores pueden reclamar o proponer negociar. Los sindicatos, la patronal, los consumidores y los partidos pueden presentar demandas divergentes. Se conserva quién formuló la propuesta y se vuelve a consultar su situación. Una recomendación abre el acceso a Hacienda y deja la decisión en manos del jugador.

## 14. Campañas comparativas

### Diseño

Se ejecutaron dos series reproducibles, cada una con las semillas 42 y 731. El primer grupo compara diez condiciones iniciales de la misma campaña hasta los años uno y cinco. El segundo mantiene la referencia y llega a 10, 20 y 30 años, además de recoger los años uno y cinco. Son **22 recorridos, 1.920 cierres mensuales y 50 puntos de control** en una pasada. Se repitieron los recorridos y se compararon los campos comunes por semilla, escenario y horizonte. Coincidieron las magnitudes simuladas y los bytes registrados a la precisión de salida. Los tiempos dependen de la carga del equipo.

El guion usa el reloj diario y resuelve las votaciones pendientes. Para aislar los tipos, prepara directamente el texto inicial de IVA o sociedades en los casos de ensayo. El flujo legislativo se comprueba por separado. Los escenarios no se añaden al selector de partidas.

- La referencia conserva los parámetros españoles. Las variantes de IVA emplean 10 % y 30 %. Las de sociedades, 40 % y 12 %.
- Las variantes de financiación ajustan el tramo de gestión de todas las carteras al 145 % o al 60 % al inicio.
- En crédito elevado se solicita una emisión exterior de 35 cada mes durante 18 meses, sujeta a oferta. En obras se propone cada dos meses una instalación fotovoltaica de 200 MW en Andalucía. Son solicitudes sujetas a autoridad, aceptación y ejecución.
- La crisis retira la caja inicial mediante una adquisición financiera de control y desactiva el crédito automático. No se pide asistencia en esta comparación. Una prueba independiente comprueba la recuperación.

### Resultados fiscales medios

Cada fila es la media de ambas semillas en el ejercicio indicado. Los importes están en **miles de millones de USD**, el PIB real a precios de referencia y el resto en unidades monetarias corrientes. El PIB es el anualizado al cierre. Ingresos, tributos, gasto, saldo e intereses son flujos del año, y caja y principal son posiciones a fecha de cierre. Los tributos ya están incluidos en los ingresos. El redondeo puede generar diferencias de una décima.

| Escenario | Año | PIB real | PIB nominal | Ingresos | Tributos | Gasto | Saldo | Caja | Deuda/PIB % | Intereses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Base | 1 | 1785,8 | 1854,6 | 797,3 | 676,9 | 828,8 | -31,6 | 37,5 | 85,4 | 40,5 |
| Base | 5 | 2015,9 | 2430,8 | 1029,7 | 876,9 | 1030,0 | -0,3 | 19,4 | 65,4 | 39,1 |
| IVA 10 % | 1 | 1797,2 | 1858,8 | 709,6 | 585,6 | 826,5 | -116,9 | 14,9 | 88,5 | 40,6 |
| IVA 10 % | 5 | 2014,6 | 2420,4 | 914,1 | 757,8 | 1048,7 | -134,5 | 19,4 | 88,2 | 60,2 |
| IVA 30 % | 1 | 1769,9 | 1844,0 | 862,9 | 745,6 | 831,0 | 31,9 | 101,0 | 85,8 | 40,5 |
| IVA 30 % | 5 | 1973,1 | 2385,9 | 1100,5 | 953,1 | 1021,8 | 78,7 | 19,1 | 51,5 | 30,7 |
| Sociedades 40 % | 1 | 1781,6 | 1850,5 | 825,9 | 706,2 | 829,0 | -3,1 | 66,0 | 85,5 | 40,5 |
| Sociedades 40 % | 5 | 1982,3 | 2391,1 | 1061,7 | 911,5 | 1026,1 | 35,6 | 19,1 | 59,5 | 35,2 |
| Sociedades 12 % | 1 | 1781,8 | 1850,4 | 771,3 | 650,4 | 828,9 | -57,6 | 14,8 | 85,7 | 40,5 |
| Sociedades 12 % | 5 | 1991,6 | 2401,1 | 980,1 | 828,1 | 1036,8 | -56,8 | 19,2 | 74,6 | 47,7 |
| Gestión 145 % | 1 | 1785,9 | 1854,6 | 797,3 | 676,9 | 847,1 | -49,8 | 19,3 | 85,3 | 40,5 |
| Gestión 145 % | 5 | 2016,7 | 2431,6 | 1029,9 | 877,0 | 1051,5 | -21,6 | 19,5 | 69,5 | 42,4 |
| Gestión 60 % | 1 | 1784,9 | 1853,6 | 797,0 | 676,7 | 784,6 | 12,5 | 81,6 | 85,4 | 40,5 |
| Gestión 60 % | 5 | 2010,7 | 2424,4 | 1028,0 | 875,5 | 966,4 | 61,6 | 19,4 | 54,6 | 32,0 |
| Crédito elevado | 1 | 1785,8 | 1854,6 | 797,3 | 676,9 | 837,1 | -39,8 | 449,3 | 108,0 | 48,7 |
| Crédito elevado | 5 | 2016,4 | 2431,4 | 1030,0 | 877,2 | 1038,2 | -8,1 | 19,5 | 67,9 | 47,2 |
| Obras sostenidas | 1 | 1776,4 | 1844,8 | 795,4 | 675,2 | 828,1 | -32,8 | 36,4 | 85,8 | 40,5 |
| Obras sostenidas | 5 | 2004,2 | 2415,9 | 1023,0 | 871,3 | 1023,8 | -0,8 | 19,3 | 66,1 | 39,6 |
| Crisis de caja | 1 | 1774,5 | 1842,8 | 789,6 | 671,5 | 830,3 | -40,6 | 0,0 | 94,5 | 41,9 |
| Crisis de caja | 5 | 1933,4 | 2330,1 | 967,2 | 830,0 | 1024,3 | -57,1 | 0,0 | 74,7 | 41,8 |

### Actividad y sociedad al quinto año

El consumo es el de hogares servido, sin gasto turístico. Precios usa base 100 al inicio. Empleo se expresa en millones de personas y el margen es el beneficio sobre los ingresos de las empresas. La inversión suma los flujos privado, público y exterior del informe económico. Obras se muestra como lectura separada del mismo informe. El turismo recoge gasto realizado. Popularidad y estabilidad se expresan en puntos sobre cien.

| Escenario | Consumo | Precios | Empleo M | Margen % | Inversión | Obras | Turismo | Popularidad | Estabilidad |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Base | 1762,6 | 120,6 | 24,69 | 6,91 | 43,4 | 0,32 | 248,9 | 50,1 | 69,0 |
| IVA 10 % | 1812,1 | 120,2 | 24,67 | 6,91 | 37,0 | 0,32 | 250,6 | 47,7 | 57,3 |
| IVA 30 % | 1706,5 | 121,0 | 24,14 | 6,93 | 16,0 | 0,33 | 232,4 | 39,8 | 21,9 |
| Sociedades 40 % | 1751,4 | 120,7 | 24,29 | 5,68 | 24,6 | 0,12 | 241,3 | 44,0 | 42,5 |
| Sociedades 12 % | 1752,6 | 120,6 | 24,36 | 8,00 | 22,8 | 0,19 | 236,9 | 42,1 | 27,9 |
| Gestión 145 % | 1763,7 | 120,6 | 24,69 | 6,91 | 43,4 | 0,32 | 248,7 | 50,1 | 69,0 |
| Gestión 60 % | 1761,2 | 120,6 | 24,68 | 6,90 | 43,3 | 0,32 | 248,4 | 50,0 | 69,0 |
| Crédito elevado | 1763,0 | 120,6 | 24,69 | 6,91 | 43,2 | 0,32 | 248,8 | 50,1 | 68,5 |
| Obras sostenidas | 1752,9 | 120,6 | 24,52 | 6,88 | 43,3 | 1,31 | 247,0 | 50,3 | 69,0 |
| Crisis de caja | 1571,8 | 120,6 | 23,87 | 6,92 | 10,8 | 0,33 | 226,3 | 36,3 | 11,4 |

### Lectura de las diferencias

1. **IVA.** El 10 % eleva el consumo frente a la base pero reduce en unos 119,1 los tributos del quinto año. La mayor actividad de consumo no llega a compensar la rebaja. El 30 % genera superávit y, a la vez, menor gasto turístico, empleo y consumo. Con IVA al 10 % el PIB real del quinto año supera ligeramente la referencia en la semilla 42 y queda por debajo en la 731.
2. **Sociedades.** El tipo del 12 % deja mayor margen empresarial y el del 40 % mejora el saldo público. La inversión queda por debajo de la referencia en ambos recorridos. Al pasar los años también difieren demanda, empleo, estabilidad y condiciones exteriores. Un margen mayor no garantiza que haya mercado o que se complete una inversión.
3. **Gestión.** Elevar al 145 % el tramo ajustable aumenta el gasto medio del quinto año en unos 21,5. El recorte lo reduce en unos 63,6. La respuesta es asimétrica porque el refuerzo encuentra límites de ejecución y porque cambian los intereses. El efecto observado en popularidad es pequeño. Es importante revisarlo al incorporar servicios con resultados propios.
4. **Crédito.** El primer año del escenario de deuda termina con una caja de 449,3 y un déficit de 39,8. La financiación aporta liquidez y deja intereses futuros. En el quinto año el coste medio de intereses sigue por encima de la referencia.
5. **Construcción.** La ejecución media de obras del quinto ejercicio pasa de 0,32 a 1,31. Los proyectos necesitan recursos y tiempo. Que se ejecute más obra no implica por sí mismo mayor producción agregada en ese horizonte.
6. **Crisis.** La caja queda a cero. Los atrasos y el principal vencido suman 1.106,639 y 1.094,449 al quinto año. La estabilidad media cae a 11,4 y la popularidad a 36,3. La ratio deuda/PIB por sí sola oculta la gravedad de la falta de pagos. La prueba de recuperación proporciona un préstamo extraordinario de 40 tras el primer cierre sin caja y comprueba que el siguiente liquida los atrasos sin cargarlos por segunda vez.

### Trayectorias de referencia

La columna de impagos recoge el mayor saldo de obligaciones vencidas en cualquier cierre hasta la fecha. IPC indica la tasa de inflación del juego al corte. Años 1, 5, 10, 20 y 30 corresponden a los ejercicios terminados en diciembre de 2027, 2031, 2036, 2046 y 2056.

| Semilla | Año | PIB real | PIB nominal | IPC % | Tributos | Gasto | Saldo | Caja | Deuda | Deuda/PIB % | Impagos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | 1 | 1785,3 | 1852,9 | 3,66 | 676,6 | 829,0 | -32,0 | 37,1 | 1582,9 | 85,43 | 0 |
| 42 | 5 | 2019,4 | 2430,6 | 3,71 | 876,8 | 1028,6 | 1,0 | 19,4 | 1588,0 | 65,34 | 0 |
| 42 | 10 | 2208,7 | 3213,5 | 4,00 | 1153,5 | 1342,2 | 11,5 | 25,7 | 1559,9 | 48,54 | 0 |
| 42 | 20 | 2447,8 | 5242,2 | 3,85 | 1892,5 | 2231,0 | -9,1 | 41,9 | 1547,8 | 29,53 | 0 |
| 42 | 30 | 2839,6 | 9025,2 | 3,83 | 3065,6 | 3642,2 | -39,3 | 72,2 | 1849,3 | 20,49 | 0 |
| 731 | 1 | 1786,3 | 1856,2 | 3,91 | 677,1 | 828,7 | -31,2 | 38,0 | 1582,9 | 85,28 | 0 |
| 731 | 5 | 2012,4 | 2430,9 | 3,73 | 877,0 | 1031,5 | -1,6 | 19,4 | 1589,2 | 65,37 | 0 |
| 731 | 10 | 2225,1 | 3242,3 | 3,87 | 1152,5 | 1347,8 | 4,3 | 25,9 | 1584,3 | 48,86 | 0 |
| 731 | 20 | 2416,6 | 5125,1 | 3,87 | 1852,4 | 2228,9 | -54,7 | 41,0 | 1793,0 | 34,98 | 0 |
| 731 | 30 | 2777,2 | 8645,3 | 3,86 | 2940,5 | 3583,3 | -127,9 | 69,2 | 2773,6 | 32,08 | 0 |

En 2027 la media de ingresos representa aproximadamente el 43,0 % del PIB nominal de cierre, el gasto el 44,7 %, los tributos el 36,5 % y el saldo el −1,7 %. Son resultados simulados. Las [referencias de calibración](hacienda-publica.md#unidades-y-referencias) distinguen observaciones y previsiones externas.

En el año 30 el índice de precios alcanza 317,8 y 311,3 sobre base 100. El crecimiento nominal reduce la ratio de deuda aunque el principal repunte. La semilla 731 termina con una deuda de 2.773,6 y paga 76,5 de intereses, mientras la 42 mantiene 1.849,3 y paga 33,6. Ninguna referencia registró caja negativa, principal negativo ni atrasos. El crecimiento nominal, la caída relativa de la deuda y la distancia entre ambas trayectorias requieren seguimiento en muestras más amplias. Dos semillas no bastan para inferir un equilibrio general.

### Reproducción en PowerShell

```powershell
node --import tsx scripts/check-finance.mjs 42 731
$env:MANDATE_SCENARIOS = 'base'
$env:MANDATE_YEARS = '30'
node --import tsx scripts/check-finance.mjs 42 731
Remove-Item Env:MANDATE_SCENARIOS, Env:MANDATE_YEARS
```

El [CSV](fase-8-resultados.csv) conserva los dos recorridos, con `run=sc` para la comparación y `run=long` para la duración. Las cuatro repeticiones de referencia de años uno y cinco permiten contrastar las dos series. Usa coma como separador y punto decimal.

| Columnas | Lectura |
| --- | --- |
| seed, scenario, years | Semilla, condición y año de partida. |
| real, nominal, income, taxes, expense | PIB a precios constantes y corrientes, ingresos, tributos y gasto. |
| consumption, prices, ipc, jobs | Consumo final servido, índice con base 1, inflación en % y millones de ocupados. |
| profit, margin, investment, works, tourism | Beneficio empresarial agregado, margen en %, inversión, obras y gasto turístico. |
| cash, balance, debt, ratio, interest | Caja, saldo, principal, deuda en % del PIB e intereses devengados. |
| late, maxLate, confidence, popularity, stability | Atrasos más principal vencido, máximo registrado e índices de confianza, popularidad y estabilidad. |
| bytes, saveMs, loadMs, seconds | Tamaño almacenado, tiempos puntuales de escritura y lectura en milisegundos y duración acumulada del recorrido en segundos. |

## 15. Pruebas

**196 pruebas superadas, sin fallos, omisiones ni cancelaciones** en la última ejecución completa de Node (140,67 s). Diez casos pertenecen al [nuevo módulo de pruebas](../src/game/finance/finance.test.ts). También se adaptaron pruebas previas para verificar el efecto de las operaciones junto a los flujos ordinarios.

```powershell
node --import tsx --test --test-concurrency=3 (rg --files src -g '*.test.ts')
npm.cmd run lint
npm.cmd run build -- --outDir tmp/fase8-build
```

| Comprobación | Resultado |
| --- | --- |
| Contabilidad | Cuadran fuentes, 17 carteras, partidas, principal, cobros y pagos. Se verifican el arranque sin emisión, la ausencia de duplicados en el cierre, los intereses, los años consolidados y la separación de previsiones. |
| Empresas | Sociedades, dividendos, subvención parcial, cancelación, préstamo y recuperación. Se comprueban compra, venta, nacionalización y privatización. Un intento de venta sin demanda financiable conserva el estado. |
| Comercio | El arancel se comprueba sobre compras efectivas por socio. El contraste usa el tipo incluido en el valor importado, por ejemplo 3/103 o 10/110. Se comprueban el tipo de referencia cero, el acuerdo bilateral y su cancelación. |
| Obras | La ejecución del frente suma una vez en la cartera y la región. Cancelar libera el pendiente y conserva el gasto previo. |
| Tesoro | Déficit financiado, amortización, refinanciación, límite automático, impagos, recuperación con préstamo y ayuda excepcional sin deuda. La retirada del representante mantiene el principal. |
| Leyes | Creación, modificación, tipo cero activo, supresión sin recaudación posterior, reinstauración, historial, restricciones de la oposición, rechazo, aprobación y vía directa cuando está habilitada. |
| Calendario y guardado | Se comparan 90 días con el avance mensual acelerado y recargas intermedias. Coinciden comercio, empresas, el libro completo de Hacienda y la tesorería. Se comprueba también la continuación posterior a una reforma guardada. |
| Actores | Se comprueban noticias, repercusiones, emisor acreedor y entrada en el registro común de iniciativas. |
| Tipos y compilación | `tsc --noEmit` y Vite completados. La compilación tardó 14,71 s. Vite avisó del tamaño de paquetes por encima de 500 kB y de la compatibilidad futura de `__dirname` con su cargador nativo. |

El guion adicional de campañas comprobó en cada cierre la continuidad de caja, la identidad de cobros y pagos, la variación de principal por emisiones y amortizaciones, las sumas por fuente y ministerio, la ratio sobre PIB y los saldos no negativos. En cada muestra se verificaron valores finitos, identidad anual de caja, fecha de carga e igualdad del libro serializable.

### Recorrido en navegador

Se usó una partida de prueba de España con el PSOE en un origen local separado. Se inspeccionó la barra en anchos de 1.024, 1.280, 1.366, 1.440, 1.536 y 1.920 píxeles con marco de 768 de alto. Se comprobó el acceso desde tesorería y saldo, el primer cierre acelerado, la conciliación y los anillos de ingresos y gastos con desglose de Educación.

Se consultó el representante en Deuda, se solicitaron 1.000 M USD y se amortizó el mismo principal, recuperando la caja de partida de la operación. Se probó la entrada manual de IVA al 19 %, el incremento y la vista previa de supresión. Se propuso crear el tributo sobre tabaco al 15 %. El 10 de febrero de 2027 se aprobó con 173 votos a favor, 157 en contra y 20 abstenciones. Se consultaron las noticias, Finanzas públicas y el gasto de Andalucía. Tras guardar y recargar se conservaron fecha, caja e impuesto aprobado.

Durante una recarga, la automatización del marco registró un error de `MutationObserver` al intentar consultar un nodo. Se volvió a seleccionar el marco y se completó el recorrido. No se confirmó la supresión en esa partida ni se recorrieron manualmente todos los avisos, crisis, renegociaciones o rutas constitucionales. Para esos casos se utilizaron las pruebas de motor. Las comprobaciones de anchura preceden al ajuste final de la etiqueta de saldo.

## 16. Rendimiento

Las mediciones emplean Node en el equipo de desarrollo, sin renderizado, con otras comprobaciones concurrentes. Son tiempos de una ejecución completa con validaciones, sin garantía de tiempos de fotograma o promedios de laboratorio.

| Semilla | Año | Segundos acumulados | Bytes | Guardar ms | Cargar ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 42 | 1 | 3,25 | 969.195 | 181,3 | 203,0 |
| 42 | 5 | 15,32 | 1.457.599 | 185,2 | 190,4 |
| 42 | 10 | 34,25 | 1.725.543 | 232,0 | 241,0 |
| 42 | 20 | 79,47 | 2.322.103 | 284,9 | 288,4 |
| 42 | 30 | 127,35 | 2.792.579 | 338,2 | 363,7 |
| 731 | 1 | 2,66 | 969.691 | 145,0 | 146,5 |
| 731 | 5 | 13,70 | 1.446.991 | 203,7 | 208,8 |
| 731 | 10 | 31,82 | 1.715.179 | 235,8 | 228,2 |
| 731 | 20 | 72,80 | 2.306.391 | 276,1 | 309,6 |
| 731 | 30 | 118,14 | 2.795.371 | 418,5 | 457,6 |

La [Fase 7.1](fase-7.1.md) registró 73,38 y 69,92 s a veinte años, y 120,60 y 115,38 s a treinta. En la nueva medición se obtuvieron 79,47 y 72,80 s a veinte y 127,35 y 118,14 s a treinta. Los recorridos y los controles difieren, por lo que la comparación es orientativa.

## 17. Guardados

Los cincuenta controles de escritura y lectura emplearon las funciones reales de campaña con almacenamiento aislado en memoria. El tamaño en bytes corresponde a la cadena almacenada. A veinte años el aumento frente a la Fase 7.1 fue aproximadamente del 9,3 % y del 8,8 %. A treinta años los dos guardados de referencia quedaron por debajo de 2,8 MB decimales. Puede percibirse una pausa al guardar o cargar.

Las pruebas previas de economía a veinte años y de recursos a treinta años mantienen sus límites originales de 2.500.000 y 3.000.000 bytes. En la última ejecución registraron 2.322.103 y 2.995.322 bytes. La prueba de recursos conserva poco margen. La agrupación de deuda inicial y los 24 cierres mensuales evitan retener pagos ordinarios indefinidamente. Los años, hitos e identidades financieras sí crecen con la partida. Se conservó la carga de campañas de prueba sin reconstruir retrospectivamente sus presupuestos.

## 18. Documentación

[Hacienda pública](hacienda-publica.md) reúne la referencia de juego, reglas, fuentes externas, hipótesis y límites. Las guías permanentes enlazan el sistema y las decisiones D-122 a D-126. D-043 sigue abierta para el detalle monetario. El cuaderno de diseño incorpora la vulnerabilidad presidencial como propuesta futura. Se mantiene el documento de poder, corrupción y patrimonio y la separación de las cuentas personales.

### Archivos de la fase

#### Nuevos (20)

- **scripts/** · [check-finance.mjs](../scripts/check-finance.mjs)
- **src/components/** · [DebtPanel.tsx](../src/components/DebtPanel.tsx) · [PublicFinance.tsx](../src/components/PublicFinance.tsx) · [finance.css](../src/components/finance.css)
- **src/game/finance/** · [catalog.ts](../src/game/finance/catalog.ts) · [debt.ts](../src/game/finance/debt.ts) · [finance.test.ts](../src/game/finance/finance.test.ts) · [ledger.ts](../src/game/finance/ledger.ts) · [maturities.ts](../src/game/finance/maturities.ts) · [model.ts](../src/game/finance/model.ts) · [news.ts](../src/game/finance/news.ts) · [reports.ts](../src/game/finance/reports.ts) · [signals.ts](../src/game/finance/signals.ts) · [spain.ts](../src/game/finance/spain.ts) · [spending.ts](../src/game/finance/spending.ts) · [taxes.ts](../src/game/finance/taxes.ts) · [types.ts](../src/game/finance/types.ts)
- **docs/** · [hacienda-publica.md](../docs/hacienda-publica.md) · [fase-8.md](../docs/fase-8.md) · [fase-8-resultados.csv](../docs/fase-8-resultados.csv)

#### Actualizados (55)

- **Raíz** · [AGENTS.md](../AGENTS.md) · [README.md](../README.md)
- **docs/** · [arquitectura.md](../docs/arquitectura.md) · [comercio-y-economia-mundial.md](../docs/comercio-y-economia-mundial.md) · [constitucion.md](../docs/constitucion.md) · [construccion-infraestructuras.md](../docs/construccion-infraestructuras.md) · [decisiones.md](../docs/decisiones.md) · [economia-territorial.md](../docs/economia-territorial.md) · [empresas.md](../docs/empresas.md) · [indicadores-y-graficos.md](interfaz.md#seccion-indicadores-y-graficos) · [iniciativa-y-demandas.md](../docs/iniciativa-y-demandas.md) · [interfaz.md](../docs/interfaz.md) · [mandate-brainstorming-poder-territorio-identidad.md](../docs/mandate-brainstorming-poder-territorio-identidad.md) · [principios-diseno.md](../docs/principios-diseno.md) · [roadmap.md](../docs/roadmap.md) · [simulacion.md](../docs/simulacion.md) · [vision.md](../docs/vision.md)
- **src/** · [App.tsx](../src/App.tsx)
- **src/components/** · [CivicWorkspace.tsx](../src/components/CivicWorkspace.tsx) · [ExchangePanels.tsx](../src/components/ExchangePanels.tsx) · [IndicatorCharts.tsx](../src/components/IndicatorCharts.tsx) · [MinistryDock.tsx](../src/components/MinistryDock.tsx) · [MinistryPortfolioWindow.tsx](../src/components/MinistryPortfolioWindow.tsx) · [ReferenceWindow.tsx](../src/components/ReferenceWindow.tsx) · [TopHudBar.tsx](../src/components/TopHudBar.tsx)
- **src/game/** · [construction.test.ts](../src/game/construction.test.ts) · [construction.ts](../src/game/construction.ts) · [constructionWork.ts](../src/game/constructionWork.ts) · [economy.test.ts](../src/game/economy.test.ts) · [initiativeTypes.ts](../src/game/initiativeTypes.ts) · [initiatives.ts](../src/game/initiatives.ts) · [legislation.test.ts](../src/game/legislation.test.ts) · [legislation.ts](../src/game/legislation.ts) · [measures.ts](../src/game/measures.ts) · [meetings.ts](../src/game/meetings.ts) · [ministries.test.ts](../src/game/ministries.test.ts) · [ministryData.ts](../src/game/ministryData.ts) · [ministrySections.ts](../src/game/ministrySections.ts) · [navigation.ts](../src/game/navigation.ts) · [personalities.ts](../src/game/personalities.ts) · [policies.ts](../src/game/policies.ts) · [presidency.test.ts](../src/game/presidency.test.ts) · [types.ts](../src/game/types.ts) · [worldData.ts](../src/game/worldData.ts)
- **src/game/economy/** · [model.ts](../src/game/economy/model.ts) · [types.ts](../src/game/economy/types.ts)
- **src/game/enterprises/** · [interventions.ts](../src/game/enterprises/interventions.ts) · [model.ts](../src/game/enterprises/model.ts) · [types.ts](../src/game/enterprises/types.ts)
- **src/game/exchange/** · [exchange.test.ts](../src/game/exchange/exchange.test.ts) · [policy.ts](../src/game/exchange/policy.ts) · [pricing.ts](../src/game/exchange/pricing.ts) · [tourism.ts](../src/game/exchange/tourism.ts) · [trade.ts](../src/game/exchange/trade.ts)
- **src/utils/** · [storage.ts](../src/utils/storage.ts)

## 19. Limitaciones

- El agregado nacional aproxima varias administraciones mediante 17 carteras. Los pesos, los parámetros de los servicios, las bases efectivas, las rentas y el calendario de deuda son estimaciones modificables. No equivalen a las cuentas oficiales de 2027.
- La liquidación de impuestos e intereses es mensual, sin prorrateo diario. El IRPF usa grupos y las cotizaciones una masa con tope. Grandes patrimonios, tabaco y alcohol usan aproximaciones parciales. El cambio euro/dólar permanece fijo.
- Los préstamos usan tipos simples y condiciones resumidas. El reparto de los tenedores iniciales, la asistencia y la prelación de pagos son decisiones de diseño. Se agrupan atrasos ordinarios y pagos antiguos. No hay subastas ni reestructuración judicial.
- La previsión excluye los futuros desembolsos extraordinarios. Los compromisos se presentan aparte. La financiación territorial solo cubre destinos identificables y servicios con criterio explícito.
- Hay dos semillas de comparación. Se han probado treinta años de referencia y cinco para las variantes, sin ensayos a cincuenta años ni mediciones de cuota en navegadores para partidas largas. Las dos referencias tienen inflación persistente y una caída marcada del peso relativo de la deuda. La estabilidad también presenta diferencias grandes en algunos ensayos.
- La aportación de más recursos a servicios aún sin modelo afecta a las cuentas y la capacidad, sin una simulación completa de sus resultados. Los avisos autónomos dependen de la existencia del actor, la evolución y los plazos del registro común.

## 20. Pendientes y siguientes fases

1. Contrastar más semillas y cambios legislativos en mitad de campaña. Vigilar el crecimiento nominal, las reservas de caja, el interés efectivo, la sensibilidad de la estabilidad y la recuperación tras varios años de impagos.
2. Medir peso por módulo y tiempos en navegadores con partidas prolongadas antes de ampliar el historial. Revisar la lectura de vencimientos e hitos antiguos si proliferan emisiones pequeñas.
3. Al desarrollar cada servicio, sustituir sus aproximaciones por necesidades, personal, resultados e indicadores sectoriales verificables. Ampliar bases fiscales y distribución territorial solo cuando haya datos de la partida.
4. Mantener para diseño posterior banca, política monetaria, organización internacional y regional detallada, patrimonio, corrupción, Justicia, seguridad presidencial y finales. No se introduce una votación anual del presupuesto. El [roadmap](roadmap.md) conserva abierto el orden posterior.
