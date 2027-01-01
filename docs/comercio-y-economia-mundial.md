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

[trade.ts](../src/game/exchange/trade.ts) trabaja con las ventas mensuales estimadas de cada actividad. Parte del VAB real efectivo, el deflactor y la fracción de valor añadido de la rama. Descuenta la parte ya atribuida a los visitantes. La energía y los materiales negociados en unidades físicas conservan su propio balance. El gasto en alojamiento, restauración y servicios turísticos se integra a través de [viajes](#seccion-turismo). La administración pública queda fuera de las ventas internacionales.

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

[Historial e interfaz](interfaz.md#seccion-indicadores-y-graficos) · [Pruebas, rendimiento y límites](fase-7.md) · [Código y pruebas de conciliación](../src/game/exchange/exchange.test.ts)

En la cuenta mensual de cada bien a precios de referencia, producción disponible equivale a ventas interiores, exportación y excedente sin vender. Consumo e insumos equivalen a ventas interiores, importación y déficit. Las facturas nominales por socio incluyen los precios efectivos. La fracción de demanda externa es una aproximación comercial. No se simula una matriz completa de insumo-producto ni una contabilidad mundial bilateral exhaustiva. [Verificación](fase-7.1.md)

## Conservación de las series

Comercio, turismo e inversión conservan hasta 24 meses y 30 ejercicios cerrados. Los acuerdos, el acumulador actual, las últimas cuotas por socio y los proyectos abiertos siguen disponibles para simular el próximo cierre. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

## Integración con Hacienda

Las importaciones de bienes sujetas usan el arancel general extracomunitario o el bilateral aplicable. Un tipo general aprobado del 0 % equivale a suprimir el arancel y suspende ambos cobros. Los servicios, el comercio libre y el intracomunitario quedan exentos. El cierre envía una partida por producto a Hacienda. La demanda de consumo final responde al poder adquisitivo y se separa de compras intermedias y turismo. Los acuerdos se consultan en **Hacienda → Legislación → Mercados y acuerdos arancelarios**. [Hacienda](hacienda-publica.md#impuestos)

El balance que se registra el día 1 liquida las operaciones del mes anterior. Para cotizar y distribuir el comercio se usan los aranceles, embargos y acuerdos bilaterales vigentes al terminar ese mes. Los contratos precisos conservan su calendario de entregas. Sus restricciones de acceso y aranceles se calculan con las reglas del mismo mercado que las compras ordinarias. [Auditoría D-225](revisiones/README.md#resolucion-auditoria-d225)

---

<a name="seccion-inversion-extranjera"></a>
<a name="seccion-inversion-extranjera-inversión-extranjera-y-empresas-destacadas"></a>
# Inversión extranjera y empresas destacadas

D-226 añade el régimen de inversión extranjera y servicios para preparar implantaciones. La inversión conserva la evaluación de mercados, financiación, control territorial, suministros y rentabilidad. Los programas selectivos pueden cambiar las condiciones de una actividad por su ejecución real y su fiscalidad. La promoción comercial facilita el acceso efectivo de los negocios al mercado exterior dentro de la demanda disponible. [Economía](economia.md)

El motor de [empresas](empresas.md) conserva la misma entidad desde una oportunidad concreta hasta la apertura, el cambio de propiedad o el cierre. La simulación extranjera agregada aporta capacidad financiera y productiva. Solo se crea una identidad individual al detectar una oportunidad. [Decisiones D-109 y D-110](decisiones.md)

<a name="seccion-inversion-extranjera-relevancia-y-titularidad"></a>
## Relevancia y titularidad

[shares.ts](../src/game/enterprises/shares.ts) calcula el espacio disponible por actividad. Para representar una nueva firma se requieren al menos 900 puestos en la actividad nacional. El límite provisional es el menor entre el techo de la rama (de dos a diez según la escala nacional) y uno más la parte entera de la suma de estos componentes.

- El mínimo entre VAB y capacidad, dividido por 12 en unidades del modelo.
- El empleo de la rama dividido por 300.000.
- Una plaza adicional si tiene interés estratégico o es de alta tecnología.

La escala combina el PIB real y el empleo relativos a referencias sintéticas de 1.750 miles de millones y 23 millones de personas, con pesos del 62 y 38 %. Su raíz cuadrada aporta el 82 % del índice de tamaño. El resto depende de la raíz del número de firmas relativo a 2,65 millones. La capacidad de individualización crece de 12 hasta 180, con 68 como referencia de calibración. Las firmas en estudio reservan plaza. Las cerradas conservan historia. La promoción nacional exige racha de crecimiento, escala, cuota, demanda, financiación, rentabilidad y una separación de seis meses entre nuevas altas activas. La simulación puede dejar una rama sin firma destacada.

Cuando quedan pocas plazas, la revisión para destacar una empresa nacional se espacia. Tras la espera mínima, la probabilidad mensual de revisar candidatas es la fracción de plazas libres multiplicada por el intervalo de promoción en meses, como máximo el 100 %. Se usa la semilla y la fecha. Una firma ordinaria puede seguir creciendo dentro de su región durante la espera. Las implantaciones mantienen sus propios requisitos y compiten por esas mismas plazas. Si el techo baja, se mantienen las identidades existentes y se aplazan las altas. Los umbrales se ajustan en [rules.ts](../src/game/enterprises/rules.ts), [shares.ts](../src/game/enterprises/shares.ts) y [lifecycle.ts](../src/game/enterprises/lifecycle.ts).

Para cada pareja de región y actividad se suman todas las cuotas individuales. El tejido ordinario conserva el resto. Al promover una firma se transfiere su cuota relativa al remanente en activos, deuda, caja, facturación, resultado e inversión. Los puestos individuales se redondean hacia abajo y los sobrantes permanecen en la celda. La suma de los empleos coincide con la plantilla de la actividad. Al ampliar la capacidad, cada titular conserva su numerador anterior y la nueva capacidad se asigna a su promotor. El denominador aumenta para todos. El cierre devuelve los saldos residuales una vez.

<a name="seccion-inversion-extranjera-secuencia-de-implantación"></a>
## Secuencia de implantación

| Estado | Qué lo determina | Qué se registra |
| --- | --- | --- |
| Interés | Oportunidad rentable, capacidad de origen, tecnología, seguridad jurídica, acceso comercial y control territorial | Identificador estable, marca, sede prevista, presupuesto y representante. El estudio es privado. |
| Decisión | Viabilidad continuada, demanda e insumos. Normalmente dos meses de evaluación, uno si hay liquidez de apoyo | Anuncio enlazado y expectativas, sin capacidad operativa. |
| Ejecución | Fondos de origen, ayuda entregada, cuadrillas, eficiencia y materiales | Desembolsos, activos en curso y capacidad financiada aún sin producir. |
| Apertura | Fin de ejecución y siguiente cierre productivo | Cuota regional, plantilla efectiva, dirección residente y posible marcador de sede. |
| Operativa | Ventas y costes reales de la actividad | Impuestos, dividendos, inversión, rentabilidad, crisis y cambios de relevancia. |
| Desistimiento o traslado | Deterioro persistente, dificultad de financiación o pérdida de viabilidad | Salida del proyecto previo o retirada de capacidad existente. Se conservan identidades y activos residuales. |

[foreign.ts](../src/game/enterprises/foreign.ts) evalúa oportunidades mediante semilla, fecha y condiciones. La probabilidad base de examinar una entrada es 6,7 % al mes, modificada por estabilidad, acuerdos, embargos y oportunidades internacionales. La escala permite entre uno y cuatro estudios o proyectos simultáneos, con un intervalo de dos a cinco meses. El solapamiento exige otra actividad y otra región. Se contrasta el empleo previsto con la disponibilidad de perfiles. Una evaluación puede terminar sin candidaturas viables. El perfil de origen debe tener capacidad sectorial, recursos financieros, relación y tecnología suficientes. La inversión ordinaria cubre actividades sin instalaciones físicas individualizadas. La construcción de minas o centrales mantiene su procedimiento sectorial.

El [generador de identidades](personalidades.md#seccion-generacion-de-identidades) recibe la procedencia ya elegida. Marca, razón social disponible, país de origen, propiedad efectiva y sede se conservan por separado. El representante tiene nacionalidad y residencia explícitas. El cargo y el historial de relevos siguen el mecanismo común. La ficha es accesible desde Inversión y Sociedad. En el mapa únicamente aparecen las sedes de firmas destacadas en actividad, con el maletín blanco sobre morado.

<a name="seccion-inversion-extranjera-ejecución-y-conciliación"></a>
## Ejecución y conciliación

El presupuesto se limita inicialmente a 0,95 miles de millones de USD a precios de inicio por implantación. El importe nominal sigue el deflactor. [investment.ts](../src/game/enterprises/investment.ts) solicita como máximo un octavo al mes. El motor de construcción reserva trabajo por cualificación y calcula cobertura de las órdenes materiales. La capacidad financiada se acumula según gasto, peso de expansión, deflactor y coste de expansión. Al abrir puede haber una pequeña ganancia de productividad que depende de la especialización, la diferencia tecnológica con el origen, la escala y la cobertura laboral. No se desbloquean tecnologías.

La subvención previa se somete al evaluador ordinario, su cartera, marco constitucional y Tesoro. Está limitada al 20 % del presupuesto. Se aplica como financiación pública de la ejecución. El resto se desembolsa desde el agregado extranjero. Las entradas reducen sus fondos en el cierre siguiente. El proyecto no genera ingresos públicos por su importe ni se suma al PIB. La fase operativa abona impuestos del sistema empresarial y puede repatriar el 14 % del beneficio positivo correspondiente a la participación privada, limitado por la caja.

El libro [history.ts](../src/game/exchange/history.ts) clasifica el gasto en público, privado nacional y extranjero. El total nacional agrupa las dos primeras categorías. La financiación exterior recibida se invierte al recibirla. El presupuesto, los desembolsos recibidos y la ejecución describen etapas del mismo proyecto. La reinversión local posterior se atribuye según la participación pública y privada. En incentivos con contrapartida se divide el gasto. Las obras aportan su variación de gasto ejecutado, con transporte en construcción. Las ayudas fiscales, participaciones y préstamos tienen sus propios asientos.

<a name="seccion-inversion-extranjera-actores-y-desenlaces"></a>
## Actores y desenlaces

Una dirección puede pedir una reunión y plantear una subvención o garantías de continuidad. La agenda conserva la visibilidad elegida. El rechazo privado modifica la relación personal. Los anuncios, ayudas y aperturas públicas utilizan noticias enlazadas y repercusiones diferidas. Las expectativas laborales pueden coexistir con críticas de competidores a una ayuda selectiva.

Los materiales de las inversiones empresariales simultáneas se liquidan en proporción a sus solicitudes, conservando el destino de cada entrega. Las partidas finales de proyectos comprometidos se agrupan antes de las demás inversiones y después de las obras aprobadas. La eficiencia limita lo ejecutable en un mes. Se compara ese máximo con el saldo pendiente, lo que permite pagar la última partida sin aplicar una reducción geométrica al saldo.

La estabilidad del país receptor por debajo de 35 o una crisis de origen de intensidad al menos 0,7 pueden impedir obtener financiación. Una filial ya abierta puede continuar si el beneficio mensual anualizado alcanza el 4 % del activo y su caja cubre al menos una doceava parte de la deuda. Estos umbrales de juego aproximan su capacidad de autofinanciarse. Siguen vigentes las restricciones jurídicas, comerciales, territoriales y tecnológicas.

Cuatro cierres bloqueados o más de 36 meses sin completar la inversión permiten desistir. La obra inconclusa pasa al tejido residual sin generar capacidad gratuita. Tras la apertura, seis cierres desfavorables pueden provocar un aviso de traslado. Requiere control privado y ausencia de créditos vivos o instalaciones individuales. El cierre siguiente retira el 65 % de la capacidad correspondiente, ajusta demanda y empleo y conserva la capacidad de otros titulares. El resto de los activos se reintegra y la caja privada puede salir del país.

El sistema carece de fusiones, insolvencia completa, contratos financieros y propiedad individual de todas las instalaciones. Las cuentas publicadas son estimaciones de juego. [Histórico y consulta](interfaz.md#seccion-indicadores-y-graficos) · [Pruebas de promoción, entrada y salida](../src/game/exchange/exchange.test.ts) · [Campañas y límites](fase-7.1.md)

---

<a name="seccion-turismo"></a>
<a name="seccion-turismo-turismo"></a>
# Turismo

El sistema simula viajes con estancia en cada región. Las llegadas cuentan visitas. Una persona que viaja dos veces genera dos visitas. Las pernoctaciones cuentan las noches de todos los visitantes. El padrón de residentes y la población activa conservan su propia dinámica.

<a name="seccion-turismo-punto-de-partida-y-estimaciones"></a>
## Punto de partida y estimaciones

Las referencias de contraste para España proceden del INE. [FRONTUR, diciembre de 2025](https://www.ine.es/dyngs/Prensa/es/FRONTUR1225.htm) publicó 96.770.515 llegadas internacionales y [EGATUR](https://ine.es/dyngs/Prensa/es/EGATUR1225.htm) situó el gasto anual de visitantes internacionales en 134.712 millones de euros, en ambos casos con datos provisionales. La [encuesta de residentes](https://ine.es/dyngs/Prensa/ETR4T25.pdf#page=5) registró 175,7 millones de viajes en 2025 sumando destinos nacionales y exteriores.

Las cifras del juego son estimaciones mensuales sintéticas. Se distinguen viajes internos, llegadas internacionales y gasto de residentes en el exterior. La partida registra el último como importe y destino, sin simular a cada viajero. Las cantidades de gasto se expresan en USD. Una comparación con las referencias del INE debe igualar periodo, divisa y cobertura.

<a name="seccion-turismo-cierre-mensual"></a>
## Cierre mensual

[profiles.ts](../src/game/exchange/profiles.ts) contiene los pesos regionales de costa, patrimonio, ciudad, medio rural, montaña, negocios y plazas por unidad de capacidad. [tourism.ts](../src/game/exchange/tourism.ts) calcula el mes transcurrido, incluidos febrero y los años bisiestos.

El arranque de una campaña consulta el mismo plan de enero para conciliar pedidos, alojamiento, restauración, comercio y transporte con la temporada de apertura. La estimación alimenta las condiciones iniciales de producción y la previsión de consumo físico. Las visitas, pernoctaciones, ventas y cobros se registran al transcurrir el mes. La cesta comercial toma el valor añadido de la apertura conciliada. [Calibración de apertura](revisiones/README.md#cierre-auditoria-d225)

1. El mercado potencial depende de la población, la actividad, los precios y las condiciones de los países de procedencia. La referencia española usa 3,13 viajes internos por habitante y año y un factor internacional de 1,67 antes de aplicar pesos, atractivo y límites. Las crisis y restricciones alteran las procedencias.
2. El atractivo depende de desarrollo, accesibilidad de viajeros, estabilidad, personal, inflación, presión ambiental, saturación previa y hechos culturales. Se incorpora el 19 % de la distancia al objetivo en cada cierre. El reparto combina atractivo y plazas elevadas a 0,78. La costa mediterránea concentra más actividad en verano, Canarias mantiene demanda invernal y los perfiles de montaña, negocios, cultura y ciudad tienen otras curvas.
3. Las plazas disponibles parten de la capacidad de alojamiento y su cobertura laboral. Donde falta esa rama se usa una aproximación del 35 % de la capacidad de restauración. Se limita la estancia conjunta de residentes y extranjeros a las plazas por los días del mes. Ocupación = noches / plazas-noche. Estancia media = noches / visitas.
4. Los precios diarios de partida son 89 y 181 USD por noche para residentes y visitantes internacionales. Se aplican deflactor y perfil de destino. El reparto inicial destina el 32,5 % al alojamiento, el 23 % a restauración, el 9,5 % a servicios turísticos, el 11,5 % al comercio minorista y el resto al transporte y el ocio. Los pesos se normalizan entre las actividades presentes.
5. Cada importe queda limitado al 87 % de las ventas estimadas de la rama del cierre anterior y se vuelve a contrastar con sus ventas efectivas. Los cambios estacionales modifican la demanda de trabajo y de producción conservando la tendencia de base. La expansión permanente depende del motor de [inversión](#seccion-inversion-extranjera).
6. Cada noche añade consumos temporales de 0,0025 MWh y 0,09 m³ de agua al balance de hogares. Las empresas mantienen sus propios insumos. El gasto en destino de los extranjeros figura una vez como exportación de servicios. El gasto exterior de residentes es una importación. El PIB deriva del VAB de las actividades que prestan el servicio.

<a name="seccion-turismo-presión-local-y-decisiones"></a>
## Presión local y decisiones

La saturación se acota entre 0 y 100. Combina ocupación por encima del 78 %, visitantes diarios respecto a la población adulta, demanda sin atender y accesibilidad de pasajeros. Reduce el atractivo posterior. Dos observaciones de presión suficiente pueden activar una iniciativa de Economía. Una saturación más intensa puede llegar a la prensa y afectar de forma opuesta a empresas y consumidores. Hay un plazo de recuperación de ocho meses para una nueva repercusión del mismo tipo.

Las infraestructuras de pasajeros, el estado del entorno y las medidas dirigidas a actividades existentes pueden modificar el resultado. Un hallazgo arqueológico eleva el potencial del destino y la afluencia se adapta progresivamente. No se gestionan hoteles individuales. La presión sobre vivienda, los excursionistas sin noche y la identificación de personas únicas quedan fuera de esta versión.

**Indicadores → Turismo** permite comparar viajes, gasto, procedencia, ocupación y saturación de forma independiente. La ficha de la región muestra también estacionalidad, noches y estancia. Se conserva el último detalle por territorio y los flujos nacionales mensuales y anuales. [Gráficos](interfaz.md#seccion-indicadores-y-graficos) · [Pruebas y campañas](fase-7.1.md)

En la liquidación comercial se apartan las ventas cubiertas por el gasto turístico antes de ofrecer el resto de la producción. El seguimiento de la presión territorial puede actualizar el consejo de Economía aunque no se envíe otro mensaje. La propuesta original queda en el [expediente](iniciativa-y-demandas.md#actualización-de-las-recomendaciones).

## Producción y comercio

**Estado de la nación → Economía → Producción y comercio** reúne los flujos del último cierre mensual, las dependencias principales, las exportaciones y el acceso al catálogo. Exteriores y Negociaciones pueden abrir la misma consulta enfocada en el producto. Las fichas conservan los filtros del catálogo y enlazan con los proveedores y compradores identificados. El futuro Ministerio de Economía podrá reutilizar la consulta y el catálogo. [D-222](decisiones.md#d-222)

El saldo suma bienes y servicios del cierre de comercio. Los recursos usan el balance físico del mes y, al comenzar una partida, identifican la proyección inicial como tal. Los bienes y servicios agregados muestran su producción comercializable y su demanda en millones de USD a precios de referencia. El valor observado de sus mercados se expresa en USD del periodo. La dependencia es la cuota importada de la demanda atendida. La demanda sin cubrir y la oferta sin utilizar tienen sus propias cifras. Una ruta comercial efectiva sigue dependiendo de la oferta, la demanda y el acceso.

Los precios por unidad corresponden a los recursos con cotización física. Las fichas distinguen la referencia del mercado del coste medio de importar, que recoge los portes y aranceles aplicados. Una ruta física con cantidad y valor permite consultar su coste o ingreso medio registrado. Los agregados sin cantidad física muestran valores monetarios. La capacidad de negociación se orienta con el volumen de referencia que ya usa el catálogo de contratos. El primer cierre habilita los intercambios observados y los balances comerciales agregados.

Los catálogos muestran desde el inicio todas sus agrupaciones disponibles. El índice de precios usa la referencia inicial del escenario como base 100. Por ejemplo, un índice de 72 indica un precio un 28 % inferior a esa referencia. Las comparaciones mensuales de las pantallas económicas usan dos cierres consecutivos. Los precios por unidad física conservan su moneda y unidad. [D-223](decisiones.md#d-223)

En **Producción nacional**, la ordenación por mayor o menor producción usa los precios de referencia de la campaña dentro de los grupos de recursos, bienes y servicios. Para los recursos con referencia comercial, multiplica la cantidad producida por el precio de partida del mercado y aplica la conversión monetaria del escenario. Los bienes y servicios ya usan su valor comercializable a precios de referencia. Los recursos sin valoración fiable se comparan solo dentro de su unidad física. También se puede elegir el orden alfabético. La ficha conserva las cantidades en su unidad original. [D-224](decisiones.md#d-224)

Los productos enlazan las actividades registradas que los producen o que participan en el servicio agregado. Por ejemplo, la ficha de electricidad reúne las tecnologías de generación y la de viajes refleja el reparto de la demanda turística. El valor del mercado agregado corresponde al conjunto, y la ficha de cada actividad consulta únicamente sus propias cuentas. [Ficha común](economia-territorial.md#ficha-de-actividad-y-desarrollo)

## Contratos de comercio exterior

Los contratos precisos se negocian en la reunión con el gobernante y se registran en el mismo libro que las medidas comerciales. La reserva por ruta se concilia con compras y ventas físicas o monetarias al cierre. El mercado ordinario cubre el volumen restante. El valor liquidado por las empresas se registra como comercio y los aranceles aplicables se contabilizan en Hacienda. El expediente identifica el origen de una entrega incompleta. [Contratos, ejecución y seguimiento](asuntos-exteriores.md#contratos-ejecución-y-seguimiento)
