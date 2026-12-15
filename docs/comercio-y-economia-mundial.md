# Comercio y economía mundial

La campaña del 1 de enero de 2027 mantiene a España como único país jugable. La selección de la economía detallada depende de `playerNationId`. Las otras 238 entradas del atlas tienen perfiles agregados. El motor local funciona sin conexión. [Decisiones D-106 y D-107](decisiones.md) · [Orden mensual](arquitectura.md#orden-mensual-desde-la-fase-7)

## Escenario y fuentes

| Referencia | Uso y alcance |
| --- | --- |
| [Catálogo de naciones](../src/game/worldData.ts) y [economía territorial](economia-territorial.md) | Se conservan las magnitudes de partida y las estimaciones del escenario. Las cifras de juego no constituyen una serie oficial de enero de 2027. |
| [FMI, perspectivas de octubre de 2026](https://www.imf.org/en/Publications/WEO/Issues/2026/10/13/world-economic-outlook-october-2026) | El 3,4 % mundial para 2027 es una proyección de contraste. El crecimiento simulado se calcula en cada cierre. La serie de Indicadores excluye al jugador. |
| [UN Comtrade](https://comtrade.un.org/en/trade-statistics) | Referencia para separar producto, socio, sentido, cantidad y valor de mercancías. El juego aproxima los flujos a partir de sus actividades y mercados. |
| [Enagás, informe de 2025, aprovisionamientos](https://www.enagas.es/content/dam/enagas/es/ficheros/sala-de-comunicacion/publicaciones/informe-sistema-gasista/informe-sistema-gasista-espa%C3%B1ol-2025.pdf#page=25) | Argelia aportó el 35 % del suministro gasista en 2025. Ese peso inicial orienta la oferta. La proporción final de compras depende además de costes, accesos, disponibilidad y restricciones. |
| [Red Eléctrica, intercambios en 2025](https://www.ree.es/sites/default/files/publication/2026/01/downloadable/boletin-mensual-diciembre-2025.pdf#page=19) | Referencia para las conexiones eléctricas españolas con Francia, Portugal, Marruecos y Andorra. No se simulan redes de despacho internacionales completas. |

Los pesos del resto de proveedores, especialidades sectoriales, proximidad, transporte, conversión monetaria y capacidades internacionales son **parámetros sintéticos**. Se localizan en [profiles.ts](../src/game/exchange/profiles.ts), [world.ts](../src/game/exchange/world.ts) y [pricing.ts](../src/game/exchange/pricing.ts). Los mercados pequeños reciben el perfil calculado con su población, PIB, tecnología y estabilidad. Las prioridades de proveedor constituyen una aproximación de escenario. Un nuevo país jugable exigiría revisar sus corredores, energía y procedencias antes de habilitarlo.

## Evolución mensual

`startExchange` separa la economía detallada de los agregados en `exchange.abroad`. El desarrollo inicial combina tecnología, estabilidad y PIB por habitante. Una especialización eleva el punto de partida de la capacidad sectorial. Hay seis ramas, con tecnología independiente de la industria convencional. El empleo inicial usa el 54 % de la población ajustado por desempleo.

`evolveWorld` calcula una media de crecimiento ponderada por PIB. Cada agregado conserva el 86 % de su crecimiento anterior y se aproxima a una tendencia según el ciclo internacional, recursos, estabilidad, logística, desarrollo, tecnología y exposición comercial. Incorpora perturbaciones y variación determinista por fecha, país e indicador. El ritmo anual se limita entre −12 % y 12 %. El PIB avanza por el factor `1 + crecimiento / 1200`. La inflación, el empleo, la población, la especialización, la capacidad inversora y el atractivo evolucionan por separado.

Las exportaciones netas del socio hacia el jugador se anualizan respecto del PIB del socio y se acotan al 10 % en cada sentido. La financiación desembolsada reduce los fondos de origen en el cierre siguiente. Los [acontecimientos](acontecimientos.md) afectan a la economía de origen aunque el jugador carezca de exposición. Solo se calculan relaciones bilaterales relevantes para la campaña. Entre terceros opera la tendencia agregada.

## Comercio interior y producción

[trade.ts](../src/game/exchange/trade.ts) trabaja con las ventas mensuales estimadas de cada actividad. Parte del VAB real efectivo, el deflactor y la fracción de valor añadido de la rama. Descuenta la parte ya atribuida a los visitantes. La energía y los materiales negociados en unidades físicas conservan su propio balance. El gasto en alojamiento, restauración y servicios turísticos se integra a través de [viajes](turismo.md). La administración pública queda fuera de las ventas internacionales.

[demand.ts](../src/game/exchange/demand.ts) fija una cesta de referencia a precios de apertura. Combina la oferta inicial y los pesos de catálogo. Un bien sin producción recibe una referencia basada en su peso sectorial. La demanda de los hogares depende de población, actividad, empleo y coste. La demanda intermedia sigue a los sectores consumidores. Se descuenta el gasto atendido de visitantes. La necesidad persiste cuando la oferta local es nula. El límite de compra usa demanda, poder adquisitivo, precios, conectividad y proveedores viables.

El potencial exportador responde a productividad, plantilla, acceso, ventaja tecnológica, costes, inversión y especialización. Las orientaciones iniciales de construcción, servicios, alta tecnología y otras ramas son 1,2 %, 5,5 %, 23 % y 17 %. Cada cierre recorre el 6,5 % de la distancia hacia la orientación calculada. Las ventas están limitadas por producción y mercado comprador. Un excedente no vendido reduce ingresos y la señal de pedidos del mes siguiente.

Las importaciones de componentes pueden sostener nuevas actividades de telecomunicaciones, electrónica aplicada y otras cadenas simplificadas. La cobertura de insumos y su coste se trasladan a las actividades consumidoras. Fabricar los propios componentes requiere alcanzar sus requisitos técnicos. Cada ruta tiene techos derivados del PIB del socio y, para su oferta, de la capacidad sectorial y los recursos. Se verifica la tecnología de los productores de bienes. La oferta física tiene además los límites anuales del perfil.

La demanda interior se reparte según población (57 %) y PIB real (43 %). Cada región presenta un excedente o una necesidad por actividad. Los excedentes se asignan primero a los destinos de menor coste. El coste depende de distancia y accesibilidad de mercancías por carreteras y puertos. Los servicios presenciales y visitantes se benefician del acceso de pasajeros.

Un envío produce un único apunte de salida y la recepción equivalente. El coste logístico afecta a los márgenes posteriores. El total interior suma solo las salidas. Las fichas conservan los destinos del último mes. No se mantiene una matriz histórica de todas las actividades, pares de regiones y países.

## Precios, dependencia y sustitución

El mercado compara los socios pertinentes por producto físico o los ocho mercados principales de la rama, además de compromisos admitidos. La oferta pondera especialidad, capacidad, estabilidad, relación y acceso. La demanda responde al mercado de destino, su crecimiento y las restricciones. Una crisis afecta tanto al proveedor como a sus clientes.

- El precio de referencia converge un 21 % hacia una señal de oferta, demanda, coste exterior y escasez anterior. Cada variación del índice se limita a −5,5 o +9,5 puntos sobre base 100. El coste entregado añade logística, sustitución y arancel.
- Un descenso de capacidad por debajo de 0,8 permite preparar sustitución en pasos de 0,065, hasta 0,38 y siempre condicionada por oferta efectiva. La pérdida de un proveedor físico limita las entregas del resto al caudal anterior superviviente más un margen de adaptación. Se utiliza el mayor entre el 8 % del caudal anterior y el 1,5 % del techo anual, con prorrateo por días. El cierre completo de las rutas impide comprar.
- Los precios y techos se pasan a [SupplyPool](../src/game/resources/market.ts). Se distribuye entre socios únicamente la cantidad importada o exportada que arroje el balance. Se conservan las unidades originales y los EUR por unidad. Los importes se expresan en miles de millones de USD con el cambio simulado de 1,08 USD/EUR. Para bienes complejos y servicios se usan índices y valores.
- La dependencia física es la compra exterior sobre el suministro atendido. En actividades se estima sobre la oferta disponible para el mercado interior. La concentración es la proporción del valor importado del mayor proveedor. Se cuentan como alternativas los restantes proveedores por encima del 2,5 % de cuota física o de oferta. La vista de riesgo combina concentración, dependencia, sustitución y déficit.
- El coste de los insumos reduce demanda y margen en las actividades expuestas. La variación de precios importados modifica la inflación anual hasta ±0,25 puntos por cierre. El déficit físico sigue reduciendo la producción por los mecanismos de [recursos](recursos-energia-medioambiente.md).

## Gobierno y fiscalidad provisional

En **Indicadores → Comercio** se consulta la balanza y se tramitan medidas. Exteriores y Hacienda reutilizan [policy.ts](../src/game/exchange/policy.ts). La evaluación comprueba Gobierno en ejercicio, competencias directas, producto, socio, disponibilidad, compromisos incompatibles y marco económico. Una solicitud inválida deja intacta la partida. El rechazo de una propuesta válida produce una respuesta registrada.

| Herramienta | Condiciones y efecto |
| --- | --- |
| Acuerdo comercial | Abarca el conjunto de intercambios. Exige acceso a actividad privada. Puede reducir barreras y elevar la accesibilidad de mercado. |
| Acuerdo de suministro | Requiere oferta física acreditada. Eleva su peso hasta un factor 1,28, sujeto a las entregas posibles. |
| Arancel | Mercancía concreta, cauce legislativo ordinario y tipos del 5, 10, 15 o 20 %. Eleva el coste y puede reducir ventas. El dictamen común provisional admite hasta el 15 %. |
| Embargo | Suspende el intercambio afectado, con posible deterioro de relaciones y escasez. Se considera la relación, estabilidad y existencia de restricciones. |

La política comercial común es competencia exclusiva de la UE, con alcance definido por los [artículos 3](https://eur-lex.europa.eu/legal-content/ES/ALL/?uri=CELEX%3A12016E003) y [207 del TFUE](https://eur-lex.europa.eu/eli/treaty/tfeu_2016/art_207/oj). La [adopción de sanciones](https://www.consilium.europa.eu/es/policies/sanctions-adoption-review-procedure/) tiene procedimientos específicos. El escenario utiliza un **dictamen europeo ficticio** para acuerdos generales, aranceles y embargos ante terceros. Impide imponerlos bilateralmente dentro del mercado único. Un acuerdo de suministro se trata como compromiso operativo. Estos umbrales y procedimientos pertenecen al juego.

La respuesta inicial considera relación económica, estabilidad, logística, vínculos y perturbaciones. El efecto se activa en el segundo cierre o en el tercero si hay dictamen común. La vigencia prevista es de 36 meses. Un rechazo bloquea la renegociación equivalente durante tres meses y una cancelación impide repetirla ese día. La prensa enlaza la contraparte y las referencias disponibles. Las relaciones y la opinión usan la cola común de repercusiones.

**Identidades contables.** Exportaciones menos importaciones dan el saldo. La cobertura divide exportaciones por importaciones. Los viajes internacionales integran los servicios. El PIB sigue derivando del VAB territorial y los impuestos netos del modelo de producción. Las facturas privadas, el saldo comercial y el capital extranjero no entran en el Tesoro. El arancel se separa del valor entregado y se acredita una vez. Su asignación íntegra al Tesoro es provisional hasta desarrollar la distribución entre instituciones supranacionales.

[Historial e interfaz](indicadores-y-graficos.md) · [Pruebas, rendimiento y límites](fase-7.md) · [Código y pruebas de conciliación](../src/game/exchange/exchange.test.ts)

En la cuenta mensual de cada bien a precios de referencia, producción disponible equivale a ventas interiores, exportación y excedente sin vender. Consumo e insumos equivalen a ventas interiores, importación y déficit. Las facturas nominales por socio incluyen los precios efectivos. La fracción de demanda externa es una aproximación comercial. No se simula una matriz completa de insumo-producto ni una contabilidad mundial bilateral exhaustiva. [Verificación](fase-7.1.md)

## Conservación de las series

Comercio, turismo e inversión conservan hasta 24 meses y 30 ejercicios cerrados. Los acuerdos, el acumulador actual, las últimas cuotas por socio y los proyectos abiertos siguen disponibles para simular el próximo cierre. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

## Integración con Hacienda

Las importaciones de bienes sujetas usan el arancel general extracomunitario o el bilateral aplicable. Un tipo general aprobado del 0 % equivale a suprimir el arancel y suspende ambos cobros. Los servicios, el comercio libre y el intracomunitario quedan exentos. El cierre envía una partida por producto a Hacienda. La demanda de consumo final responde al poder adquisitivo y se separa de compras intermedias y turismo. Los acuerdos se consultan en **Hacienda → Legislación → Mercados y acuerdos arancelarios**. [Hacienda](hacienda-publica.md#impuestos)
