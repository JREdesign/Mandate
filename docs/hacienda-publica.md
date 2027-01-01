# Hacienda pública

**Fase 8 · 13 de diciembre de 2026.** España, inicio único el 1 de enero de 2027. [Decisiones D-122 a D-126](decisiones.md) · [Informe de implementación y campañas](fase-8.md) · [Interfaz](interfaz.md).

## Cómo leer las cuentas

En la barra superior, **Tesorería** indica lo que se puede pagar hoy. **Saldo/PIB** suma el resultado de hasta doce cierres de campaña y lo divide entre el PIB nominal anualizado. Hasta el primer cierre indica el saldo del ejercicio heredado sobre su PIB, si está disponible. **Deuda/PIB** compara el principal pendiente con el PIB nominal actual. Las tres cifras abren Hacienda. El PIB real mide producción a precios de referencia y el nominal incorpora los precios de la partida.

Si el Estado ingresa 80, gasta 85 y pide prestados 12, el déficit es 5 y la caja aumenta 7. Devolver 4 de principal deja la caja 3 por encima del inicio y el déficit sigue en 5. Los intereses se reconocen como gasto al devengarse. Puede haber dinero en caja y déficit a la vez.

- **Resumen** coloca la valoración del ministro y los asuntos de atención por delante de los gráficos. La recaudación se compara con el mismo mes del año anterior. Antes del primer cierre, se comparan los dos últimos ejercicios heredados completos. La evolución reúne hasta seis o doce cierres mensuales o cinco ejercicios. Los anillos permanecen visibles y comparan ingresos y gastos del mismo periodo cerrado. Antes del primer cierre del año se usa el último ejercicio disponible. **Informe financiero completo** queda al pie con Cuentas y previsión, Ingresos y recaudación, Desglose de gastos e Historial.
- **Legislación** reúne los impuestos vigentes, los disponibles para instaurar y las demás leyes de Hacienda. Pulsar el nombre abre el expediente, que reúne el estado inicial, el vigente, las resoluciones y la recaudación de cada impuesto. Los acuerdos arancelarios por país y producto siguen su procedimiento comercial.
- **Financiación** reúne la deuda del Estado, sus acreedores y el crédito automático del Tesoro. Los representantes abren su ficha personal y la agenda. Los fondos provisionales de gestión se consultan y ajustan en el Presupuesto de cada cartera que ya dispone de ese control.
- **Indicadores → Finanzas públicas** comparte los datos y las series. La ficha de cada región separa gasto localizado, obras y compromisos.

### Consulta del informe

**Movimientos de caja** concilia el saldo al empezar el mes con lo cobrado, lo pagado y el dinero disponible a la fecha de consulta. **Cuentas y previsión** distingue el resultado presupuestario del periodo, los compromisos de obra, el principal vencido y los intereses pagados o devengados. Al comparar periodos, una referencia heredada puede conservar el resultado anual sin el detalle de movimientos de una campaña.

En **Financiación**, **Movimientos de deuda registrados** consulta los últimos cobros y pagos pertinentes conservados en el libro. Cada apunte con préstamo asociado abre ese contrato, con su principal, el plazo, los vencimientos y el historial de pagos. La cotización de la reunión muestra qué recibe o entrega el Tesoro, el efecto inmediato en la caja y la deuda, y los intereses estimados con las condiciones ofrecidas. Al consultar la ficha de la persona que representa a la entidad, se conserva la cotización en preparación.

La previsión de cierre compara ingresos y gastos en una escala común y presenta aparte el déficit o superávit estimado. Los tooltips separan lo registrado hasta hoy del tramo previsto. Para los ingresos se usa la media de hasta doce cierres de campaña. Para el gasto se usa el plan ordinario vigente con los intereses al ritmo actual. La estimación multiplica esos ritmos por el número de meses sin cierre, incluido el mes abierto. Las operaciones registradas de este mes ya cuentan en el primer tramo. Las operaciones extraordinarias se incorporan al registrarse. Hasta el primer cierre se puede prever el gasto y quedan pendientes los ingresos y el saldo. La consulta puede apartarse del resultado efectivo y no genera apuntes.

Los desgloses muestran el reparto del periodo por fuente o por ministerio. Al pulsar una porción o su leyenda se destacan ambas. Los gráficos temporales de ingresos y gastos comparten escala y consultan los mismos cierres. Pulsar un mes actualiza el anillo y el selector de periodo. Pasar el cursor muestra el importe y su procedencia sin cambiar la selección. Los ejercicios antiguos pueden conservar el total y su reparto cuando sus meses ya han salido de la ventana estadística.

Historial presenta hasta veinte hitos recientes de los expedientes legislativos y la crónica disponible, incluidas operaciones del Tesoro y episodios de tensión financiera. Los expedientes y el libro conservan su propio historial. Los cálculos y la conciliación usan el detalle interno del libro.

## Unidades y referencias

El libro usa **miles de millones de USD corrientes**. Una unidad equivale a 1.000 M USD. Los conceptos definidos en euros se multiplican por el cambio fijo de escenario de [Comercio](../src/game/exchange/profiles.ts), 1,08 USD/EUR. Para una tarifa en euros por tonelada se multiplica también por las toneladas del mes y se divide entre 10⁹. Los porcentajes sobre el PIB no necesitan conversión. El juego funciona con datos locales.

### Observaciones y previsiones externas

| Referencia | Uso en la calibración |
| --- | --- |
| [Comisión Europea, tablas fiscales de otoño de 2026, España, tabla 9.3](https://economy-finance.ec.europa.eu/document/download/4ede7294-2ec4-480b-86d6-66929aa55626_en?filename=SWD_2026_1050_1_EN_Fiscal-tables_v1.pdf#page=38) | En 2025, ingresos del 42,9 % del PIB, gastos del 45,3 %, remuneración del 10,7 %, prestaciones sociales del 16,9 % e intereses del 2,4 %. La **previsión** para 2027 sitúa ingresos en el 43,3 %, gastos en el 45,5 %, intereses en el 2,6 % y saldo en el −2,2 %. Sirve para contrastar órdenes de magnitud. |
| [Eurostat, notificación de octubre de 2026](https://ec.europa.eu/eurostat/en/web/products-euro-indicators/w/2-21102026-ap) | Deuda de España al cierre de 2025 del 100,5 % del PIB. Se adopta como referencia de arranque. |
| [OCDE, Revenue Statistics 2025, España](https://www.oecd.org/content/dam/oecd/en/publications/reports/2025/12/revenue-statistics-2025-country-notes_3708be73/spain_dae66bcb/c21a0655-en.pdf#page=2) | Presión fiscal de referencia del 36,7 % del PIB en 2024. En la partida se suman los tributos y las cotizaciones registrados. |
| [IGAE, gasto de las administraciones por funciones 2020–2024](https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/ContabilidadNacional/Publicaciones/Documents/AAPP_A/Funcional%202020-2024.pdf#page=6) | Orienta el peso de las funciones. Las funciones públicas y las 17 carteras de Mandate tienen perímetros diferentes. La distribución por ministerio es propia. |
| [Seguridad Social, pensiones de diciembre de 2025](https://www.inclusion.gob.es/documents/20121/0/20251226%2BNP%2BPENSIONES%2Bdiciembre%2B2025.pdf/7a878e5b-629a-9406-28e0-832f8704cfce?t=1766735793220#page=3) y [SEPE, prestaciones de diciembre de 2025](https://sepe.es/SiteSepe/contenidos/que_es_el_sepe/estadisticas/datos_avance/datos/datos_2026/AV_SISPE_2601.pdf#page=56) | Nómina contributiva de 13.750,1 M EUR y gasto en prestaciones de desempleo de 2.107,35 M EUR. Son referencias mensuales. El modelo simplifica pagas extraordinarias y coberturas. |
| [AEAT, IVA](https://sede.agenciatributaria.gob.es/Sede/iva/calculo-iva-repercutido-clientes/tipos-impositivos-iva.html) y [AEAT, sociedades](https://sede.agenciatributaria.gob.es/Sede/impuesto-sobre-sociedades/que-base-imponible-se-determina-sociedades/tipo-impositivo.html) | Referencias generales del 21 % y 25 %. Los regímenes particulares se agregan. |
| [AEAT, escala estatal del IRPF 2025](https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2025/8-cumplimentacion-irpf/8_4-cuota-integra/8_4_3-gravamen-base-liquidable-general/8_4_3_1-cuota-integra-estatal.html) y [Seguridad Social, cotización](https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/10721/10957/583/578?changeLanguage=es) | El tramo estatal superior del 24,5 % se combina en la realidad con escalas autonómicas. Las contingencias comunes del 23,60 % empresarial y 4,70 % laboral son parte de la cotización. Los tipos agregados del juego son estimaciones. |

### Convenciones de campaña

La economía inicial aporta un PIB de 1.750 y una caja de 245. La deuda resultante es 1.758,75. La caja inicial y el reparto por acreedor son hipótesis. Las previsiones externas no se imponen como resultado de la simulación. Los coeficientes del [perfil español](../src/game/finance/spain.ts), los [perfiles ministeriales](../src/game/ministrySections.ts), las [leyes](../src/game/measures.ts) y las reglas de oferta de crédito son configurables en el código. Ninguna cifra simulada de 2027 en adelante constituye una observación oficial.

La apertura económica conciliada conserva estas referencias de PIB, caja y deuda. Hacienda las incorpora como saldos iniciales. La ejecución de obras y los flujos de empleo, comercio e impuestos llegan a la contabilidad por el cierre ordinario del mes. [Comprobación de la apertura](revisiones/README.md#cierre-auditoria-d225)

## Histórico financiero de apertura

Las campañas españolas nuevas consultan cinco ejercicios de 2022 a 2026 y doce cierres mensuales de 2026 como **referencia heredada**. Las partidas anteriores conservan los cierres que ya tenían. El perfil usa el PIB nominal y las proporciones de ingreso, saldo y deuda de 2022 a 2025 de [Eurostat, notificación de octubre de 2026](https://ec.europa.eu/eurostat/en/web/products-euro-indicators/w/2-21102026-ap). El PIB e intereses de referencia proceden de la [notificación española, tabla 1](https://ec.europa.eu/eurostat/documents/1015035/24347494/ES-2026-10.pdf/11726c12-c206-9479-8b0f-b418eb0ceeb3?t=1792503674872#page=2).

Para 2026 se usan ingresos del 43,4 % del PIB y déficit del 2,6 % de las [previsiones de otoño de la Comisión Europea, tabla 9.3](https://economy-finance.ec.europa.eu/document/download/4ede7294-2ec4-480b-86d6-66929aa55626_en?filename=SWD_2026_1050_1_EN_Fiscal-tables_v1.pdf#page=38). Las magnitudes monetarias se ajustan por la proporción entre el PIB de apertura de Mandate y el PIB de 2026 de la notificación española. El cierre de diciembre conserva los 1.750 de PIB, 1.758,75 de deuda y 245 de caja que recibe la campaña. El ratio de deuda del 100,5 % es la referencia de escenario. La [proyección externa para 2026](https://economy-finance.ec.europa.eu/economic-surveillance-eu-member-states/country-pages-including-country-reports/spain/economic-forecast-spain_en) lo sitúa en el 99,2 %.

Las proporciones tributarias están redondeadas y adaptadas al perímetro jugable. La [estructura tributaria de la OCDE](https://www.oecd.org/en/publications/revenue-statistics-2026_fa604a27-en/spain_afc986ee-en.html) orienta el peso de renta, cotizaciones, IVA y sociedades. La [serie de Eurostat de impuestos y cotizaciones](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tax_revenue_statistics) orienta el total. La asignación a las diecisiete carteras adapta las funciones de la [IGAE](https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/ContabilidadNacional/Publicaciones/Paginas/iacogof.aspx). Los intereses forman parte del gasto de Hacienda. El remanente de ingresos se agrupa en tasas, rentas y otros ingresos. Los pesos y la estacionalidad de ingresos y gastos se declaran en el [perfil histórico español](../src/game/finance/spainHistory.ts).

Los doce meses concilian con el ejercicio 2026 por importe y categoría. La deuda y el PIB mensuales se interpolan entre los dos cierres anuales. La caja anterior a diciembre y los movimientos que explican el cambio de deuda quedan sin estimar. El perfil estadístico se consulta aparte del libro y del motor de crédito. Los cierres posteriores al inicio proceden del libro de campaña. La consulta limita la serie combinada a 24 meses y 30 ejercicios.

## Libro y calendario

[El libro](../src/game/finance/ledger.ts) es el punto de escritura de la tesorería jugable. La operación aporta clase, partida, importe positivo y, cuando corresponda, cartera, entidad, región y referencia original. El asiento añade identificador, unidad, fecha, origen, destino, estado y variación de caja. La cobertura se valida para el conjunto de la operación. La referencia de una ayuda, un proyecto o una deuda enlaza sus distintas etapas.

| Hecho | Caja | Saldo fiscal | Seguimiento |
| --- | --- | --- | --- |
| Tributo, dividendo, interés cobrado, ayuda recibida a fondo perdido | Sube | Sube | Fuente del ingreso |
| Compra pública, obra ejecutada y pagada o interés corriente pagado | Baja | Baja | Ministerio, partida y región si procede |
| Devengo pendiente de pago | Igual | Baja | Obligación que se arrastra |
| Pago de un atraso ya devengado | Baja | Igual | Se reduce lo pendiente |
| Emisión o asistencia reembolsable | Sube | Igual | Sube el principal |
| Amortización | Baja | Igual | Baja el principal |
| Compra de capital o préstamo a empresa | Baja | Igual | Activo financiero |
| Venta o recuperación de principal | Sube | Igual | Realización del activo |
| Compromiso o liberación de obra | Igual | Igual | Cambia lo aún por ejecutar |
| Reserva de programa empresarial | Baja | Igual | Fondos apartados de la caja disponible |
| Ejecución con fondos ya reservados | Igual | Baja | Disminuye la reserva |
| Reintegro de reserva sin usar | Sube | Igual | Se libera el remanente |
| Exención | Igual | Ya incluida en el impuesto neto | Apunte informativo |

Las operaciones puntuales se registran en su fecha. El primer día del mes siguiente se liquidan los flujos ordinarios del periodo terminado, tras comercio, producción, obras y empresas. El asiento lleva la fecha de liquidación y el periodo se identifica por el primer día del mes que se cierra. En enero se consolida el año anterior. Se suman flujos y se conservan apertura inicial y saldos finales. La caja concilia por **apertura + cobros − pagos** y el resultado por **ingresos − gastos**.

El mes abierto conserva sus movimientos. Se conserva detalle reciente de dos meses por fecha, hasta 24 cierres mensuales, 30 ejercicios cerrados y un archivo de hitos. Las obligaciones mantienen su identidad y acumulados. Conservan hasta doce pagos detallados dentro de la ventana. Las emisiones automáticas y amortizaciones ordinarias nuevas se consultan en los agregados y el historial de cada obligación. Las operaciones extraordinarias marcadas pasan al archivo de hitos. [Conservación de históricos](fase-8.1.md#conservación-de-históricos). Se agrupan atrasos ordinarios por cartera, partida y región. Una partida de prueba anterior sin libro empieza en el mes de carga desde su caja y deuda disponibles, sin inventar historial.

## Impuestos

Las exoneraciones y recargos de Economía usan la misma base y el mismo tipo general de sociedades. El impuesto se liquida una vez por actividad y territorio en el cierre empresarial. La aportación de autónomos sustituye el tramo que les corresponde dentro de la base de las cotizaciones ordinarias. Hacienda conserva la autoridad legislativa y las vistas de Hacienda y Economía leen la misma recaudación. [D-226](economia.md#alcance-y-vigencia-fiscal)

El catálogo comparte el identificador de cada impuesto con las leyes ordinarias. Aprobar un **tipo cero** o **Suprimir** lleva el impuesto a **Tributos disponibles para instaurar** y detiene su recaudación. Una aprobación con tipo positivo lo devuelve a **Tributos vigentes**. Las dos vías de supresión usan el mismo texto a efectos del motor, conservan identidad, recaudación histórica y repercusiones, y abren el mismo plazo para reiterar la propuesta. El borrador y la propuesta pendiente dejan vigente el tipo anterior hasta la aprobación. [Catálogo](../src/game/finance/catalog.ts) · [Estabilidad legislativa](constitucion.md#estabilidad-legislativa)

Se aplican la autoridad, la competencia y la vía legislativa vigente, con votación o decisión directa del Ejecutivo cuando corresponda. La liquidación mensual toma el texto que está en vigor al cierre. Un cambio conserva los cierres previos y los importes recaudados en ellos. Con el arancel suprimido cesa el cobro general y también el bilateral. [Constitución](constitucion.md#hacienda-y-competencias) · [Aranceles](comercio-y-economia-mundial.md#integración-con-hacienda)

La [ficha del IVA](interfaz.md#ficha-legislativa-del-iva) compara el ingreso mensual al tipo vigente y al propuesto con la misma base que usa el cierre. Multiplica esa diferencia por doce y la presenta en millones USD. La proyección mantiene constantes el consumo servido y el turismo. Antes del primer cierre, una liquidación comercial sobre la situación de apertura estima esa base sin registrar movimientos en la campaña. La recaudación efectiva evoluciona con esas bases y se registra al liquidar los meses.

La previsión de aprobación compara las señales fiscales de poder adquisitivo y presión sobre precios. La señal de consumo compara dos liquidaciones comerciales a capacidad actual. La valoración política compara la primera repercusión social y las consultas de relación y opinión en instantáneas de la situación presente. La intención de voto, cuando aporta una señal relevante, procede del canal diario de opinión y se expresa como indicio. Los cambios efectivos siguen el calendario y las resoluciones de la campaña.

| Figura | Inicio | Base y límites del modelo |
| --- | --- | --- |
| IVA | 21 % | 54 % de la suma de consumo final de hogares atendido y gasto turístico realizado, con cobertura efectiva para exenciones y tipos reducidos. Se excluyen consumos intermedios. |
| IRPF | 45 % marginal superior | Tres grupos de cualificación, salarios mensuales de 2.100, 2.900 y 4.000 USD actualizados por precios y productividad. Retenciones medias de partida del 10,5 %, 17 % y 24,5 %. El cambio marginal incide en el 22 % de la masa del grupo alto y el tipo propuesto limita los efectivos. |
| Trabajo y empresa | 6,5 % y 30 % | Misma masa salarial cubierta al 91 % con tope mensual de 3.650 USD indexado por trabajador. Se separan la renta disponible y el coste patronal. |
| Sociedades | 25 % | Beneficios positivos de empresas destacadas y tejido residual, después de incentivos y exenciones. [Empresas](empresas.md) liquida una vez y envía el neto, la exención informativa y los dividendos por separado. |
| Carburantes | 300 EUR/t | Uso final de derivados del balance de materiales. |
| Carbono | 30 EUR/t | 65 % de las emisiones del mes. Competencia de Medio Ambiente. |
| Grandes patrimonios | 1 % anual | 26 % del valor neto positivo del capital empresarial privado, dividido entre doce. Aproximación parcial que excluye las cuentas personales. |
| Tabaco y alcohol | Sin instaurar | 1,2 % y 1,8 % del consumo final de hogares como bases estimadas. No hay balances físicos propios de ambos productos. |
| Arancel | 3 % | Economía usa las importaciones sujetas de [Comercio](comercio-y-economia-mundial.md). Se excluyen servicios, construcción, socios exentos y libre comercio. Un acuerdo bilateral puede sustituir la referencia mientras la figura siga activa. |

Las tasas, rentas y otros ingresos se aproximan por el 7,1 % del consumo servido y el turismo. Quedan fuera de la presión fiscal. El control de incentivos empresariales modifica el gravamen efectivo en Empresas. El IVA y los especiales influyen en precios, demanda y turismo. Los cambios salariales afectan a consumo, movilidad y contratación. Los costes y márgenes alteran progresivamente la inversión y el empleo. El cálculo de PIB conserva la convención de valor añadido de [Economía](economia-territorial.md). La recaudación no se suma de nuevo a la producción.

El libro atribuye a Transporte los peajes públicos y los impuestos sobre matriculación y circulación. Sus importes de apertura se reclasifican desde la agrupación de tasas y otros ingresos. El peaje cuenta como ingreso de servicio. Los dos impuestos de vehículos integran la presión fiscal y mantienen el mismo identificador desde Hacienda y Transporte. [Bases y perfil](transporte.md#presupuestos-y-libro-de-hacienda)

## Gasto y territorio

Economía registra el gasto administrativo y las obras en las partidas comunes. Los programas con plazo reservan su límite al autorizarse. Los programas abiertos reservan para el mes que se liquida y devuelven el sobrante. La ejecución sobre la reserva reconoce el gasto sin un segundo débito de caja y se atribuye a la región que recibe la inversión. El gasto ordinario de servicios sigue el reparto y los pagos locales de D-163. [Presupuestos y programas](economia.md)

Las 17 carteras conservan su orden. El presupuesto resulta de la suma de las leyes, el [plan de servicios](../src/game/finance/spending.ts), la ejecución, las actuaciones y los intereses. No hay votación presupuestaria anual. En las carteras que conservan el tramo general, la autoridad ejecutiva puede ajustar ese componente entre 60 y 150 %. Cambiar una obligación legal, como la pensión mínima, requiere el procedimiento de su ley.

La escala de fondos de gestión muestra el porcentaje dentro de ese tramo y permite comparar el nivel vigente con el importe propuesto. [Controles comunes](interfaz.md#controles-comunes-de-presupuestos-y-legislación)

Transporte distribuye su tramo de gestión entre doce áreas. Conserva aparte los gastos fijos y las obligaciones legales y liquida las partidas ejecutables en el mismo libro. Los pagos corrientes identificados por partida proporcionan la capacidad efectiva de los servicios. Las obras mantienen compromisos y desembolsos propios. [Presupuestos de Transporte](transporte.md#presupuestos-y-libro-de-hacienda)

Interior distribuye su tramo de gestión entre dieciocho áreas y sustituye la fracción policial del gasto de personal previo. El mismo libro registra la nómina, la conservación, la compra y el mantenimiento de cámaras. Interior consulta los pagos ejecutados y los atrasos al calcular la prestación efectiva. [Presupuestos de Interior](interior.md#gobernar-desde-interior)

Los valores siguientes son reglas de simulación para sustituir cuando exista más detalle. El índice salarial multiplica los precios por la productividad real por ocupado relativa al inicio elevada a 0,78. Así se comparte parte del aumento de productividad en vez de congelar el poder adquisitivo de los servicios durante décadas.

- **Personal.** Referencia mensual de 15,6 para 4,16 millones de empleos públicos. Se actualiza con el empleo público, los salarios y la ley de retribuciones. Se distribuye por pesos relativos de cartera.
- **Servicios.** Referencia mensual de 25,9. Se normalizan los pesos de los perfiles ministeriales, con ajustes para separar los pagos directos de Asuntos Sociales, Hacienda y Trabajo. Influyen población, estructura de edades, precios y parte de la mejora salarial real. Administración representa el 13 %, mantenimiento el 14 %, servicios regulados el 38 % y gestión ajustable el 35 %. Se añade mantenimiento de transporte construido y activo al 2,5 % anual del coste elegible.
- **Pensiones.** Cobertura estimada del 98 % de la población mayor, referencia de 1.510 EUR al mes, ajustes por edad de jubilación y pensión mínima, precios y participación parcial en mejoras salariales. Otras prestaciones parten de 3,35 al mes, indexadas por población, precios y parte del salario real.
- **Desempleo.** El paro procede de activos menos ocupados. Se aplican cobertura estimada del 73 %, 1.070 EUR mensuales de referencia, índice salarial y nivel legal de la prestación.
- **Capacidad.** El servicio que puede ejecutarse depende del titular, trabajadores y suministro de derivados. El índice efectivo incorpora cada mes el 12 % de la diferencia respecto al objetivo, descontando obligaciones pendientes. Afecta a educación, investigación y gestión de obras. Las demás carteras mantienen partidas, ejecución y avisos mientras esperan sus modelos específicos.
- **Proyectos.** Una obra de 4.000 M USD con 1.200 M ejecutados mantiene un compromiso de 2.800 M. Si se cancela se libera ese compromiso y siguen contabilizados los 1.200 M. La planificación reserva margen ante atrasos y el último déficit. El desembolso real depende de los frentes, personal, materiales y caja. Una obra de empresa con financiación propia sigue en sus cuentas. [Construcción](construccion-infraestructuras.md).
- **Territorio.** Las obras se asignan por avance de los frentes y los programas por destino conocido. La sanidad pondera doble a las personas mayores. Educación utiliza menores más el 10 % de adultos. El resto de los gastos generales conserva alcance nacional. Las cifras de región son subconjuntos del total y no se vuelven a sumar. No hay presupuestos autonómicos.

Las diez partidas de Justicia se imputan al libro común según ejecución. La apertura separa la nómina de jueces de Personal y la custodia del gasto protegido. Las obras conservan sus compromisos y las ampliaciones entregadas generan obligaciones de operación y conservación en el cierre siguiente. [Presupuestos y obras de Justicia](justicia.md#presupuestos-y-obras)

Los refuerzos territoriales desglosan el reparto de las compras ordinarias futuras o añaden compras pagadas con caja sobrante. El asiento de Hacienda guarda región y referencia sin duplicar la partida. Los impagos ordinarios conservan su cauce; una compra adicional sin liquidez no genera deuda ni atraso. [Financiación territorial](mapa.md#seccion-gestion-territorial-cómo-lo-paga-hacienda)

## Crédito y crisis

Las condiciones son ficticias. Cada deuda pertenece a una entidad. La categoría única **Personalidades → Acreedores** permite encontrar a sus representantes. Al retirarse o cambiar la persona, el principal se conserva. La deuda heredada se divide a partes iguales entre dos carteras privadas, nacional al 2,2 % y exterior al 2,6 %. Esta distribución diversifica los vencimientos y aproxima un coste medio del 2,4 %. No pretende reconstruir la titularidad española. Las fechas iniciales son convenciones de cartera. Cada una tiene 30 cuotas cuatrimestrales con vencimientos alternos, desde los meses dos y cuatro hasta el mes 120. Los anticipos cubren primero las cuotas más próximas.

### Consulta y negociación

La cabecera muestra el principal restante, el tipo medio ponderado por principal, la confianza, el siguiente pago ordinario y los atrasos cuando existen. El calendario de pagos separa el principal programado de los intereses. Proyecta los contratos vigentes suponiendo que las cuotas se atienden. Las obligaciones atrasadas se consultan aparte. Los acreedores sin saldo siguen accesibles para consultar sus condiciones en una cita.

En una cita activa con el titular del puesto de representación, **Financiación** permite estudiar y confirmar actuaciones. La banca nacional y exterior ofrece préstamos ordinarios y refinanciación. Se puede devolver parte de una obligación o liquidarla con su acreedor. El Fondo y el Tesoro francés negocian asistencia bajo sus condiciones específicas. Los importes se expresan en millones de USD y se dividen entre 1.000 al pasar al libro. La confirmación comprueba cita, interlocutor, autoridad, condiciones y cobertura con el estado vigente. Una oferta que ha cambiado se presenta de nuevo antes de formalizarla. La operación queda en el registro de interacciones y usa las noticias y repercusiones del Tesoro.

Los intereses se calculan cada mes sobre el principal sujeto a liquidación, al tipo anual dividido entre doce. El coste mostrado de un nuevo préstamo supone mantenerlo hasta el vencimiento. Una devolución parcial reduce el principal. La liquidación abona el principal y los intereses atrasados del contrato. Los intereses ya reconocidos se pagan como atrasos y la caja se concilia con ambos movimientos. Refinanciar emite y devuelve el mismo principal y mantiene exigibles los intereses vencidos.

La oferta ordinaria combina ingresos anualizados, endeudamiento, confianza y lo ya emitido en el mes. La confianza empieza en 78 sobre 100 y se ajusta al cierre. El motor pondera al 82 % el nivel anterior y al 18 % un objetivo acotado entre 0 y 100, a partir de intereses, deuda, saldo, crecimiento, estabilidad e impagos. El tooltip usa la evaluación guardada del último cierre cuando está disponible. [Evaluación y condiciones](../src/game/finance/credit.ts)

El tipo parte de 1,6 puntos, suma 0,06 por punto de confianza perdido y el diferencial de la entidad. En reunión, la relación con el acreedor ajusta el tipo de las nuevas condiciones hasta ±0,20 puntos porcentuales, con un mínimo total del 0,9 % anual. A 50 sobre 100 el ajuste es cero. El límite, el plazo y la elegibilidad siguen las condiciones económicas e institucionales. El plazo ordinario puede ser de 36, 60 o 96 meses. La falta de margen puede dejar al Tesoro sin oferta. [Cotización y ejecución](../src/game/finance/debt.ts) · [Relación por entidad](presidencia-y-sociedad.md#una-valoración-por-entidad)

La financiación automática está activa de inicio y se limita cada mes al 3 % del PIB nominal anualizado. Su ventana de configuración permite desactivarla o elegir entre 0 y 5 % del PIB por mes. Solo cubre necesidades de pago y una reserva de hasta el menor valor entre un cuarto de los pagos previstos y el 0,8 % del PIB, dentro de la oferta. Usa las condiciones económicas sin ajuste personal. Los importes dispuestos quedan como deuda con su propio vencimiento. Los préstamos nuevos empiezan a devengar en el cierre que corresponda a su saldo. La emisión automática del propio cierre empieza a generar intereses en el siguiente. Las cuotas e intereses se atienden en el cierre ordinario si hay caja, con independencia de esta configuración.

**Si falta caja**, se atienden primero nóminas, pensiones, otras prestaciones y desempleo. Después se liquidan los atrasos ordinarios, intereses pendientes y actuales, principal vencido y el resto de partidas. Las obligaciones impagadas se reconocen una sola vez. Un vencimiento atrasado sigue dentro del principal. El contador de tensión aumenta mientras haya atrasos o vencimientos pendientes y se restablece al quedar al corriente.

**Asistencia.** El fondo europeo ficticio y el Tesoro francés pueden ofrecer préstamos simulados a 144 meses hasta el 3,5 % y 1,5 % del PIB, respectivamente. Se requiere tensión de caja, impagos o baja confianza. Una confianza inferior a 8 cierra la opción bilateral. Tras tres cierres con impagos, el fondo puede conceder una ayuda sin devolución por el menor importe entre los atrasos y el 0,15 % del PIB. Se permite una asistencia cada doce meses, incluida esta ayuda. Una recuperación exige cubrir las obligaciones futuras además de resolver las vencidas.

## Reacciones e iniciativa

Los cambios relevantes de asignación pueden anunciarse al decidirlos. Si el Gobierno revisa la partida antes de cerrar las cuentas, la Crónica relaciona la rectificación con el anuncio y la herramienta de gestión. La repercusión del ajuste se evalúa sobre el cambio mantenido al cierre. Restablecer el nivel anterior deja constancia de la rectificación y cancela el efecto de aquel ajuste. La evolución efectiva del servicio se sigue en sus balances. [Auditoría D-225](revisiones/README.md#resolucion-auditoria-d225)

La valoración de la gestión sostenida usa el saldo, la deuda viva, los intereses y los atrasos en los cierres del libro. Las cifras relacionadas comparten una sola señal fiscal de deterioro. El cierre conserva, cuando hay base, el salario medio neto mensual por ocupado en USD a precios de referencia. Se calcula con la nómina estimada por el motor menos el IRPF y la cotización del trabajador asentados, ajustados por el índice de precios y el número de ocupados. Es una lectura del poder adquisitivo laboral y se conserva con los cortes mensuales. [Valoración de la gestión](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida)

El procedimiento legislativo, [las iniciativas](iniciativa-y-demandas.md) y el calendario de repercusiones conservan autores y referencias. El anuncio de una reforma, su resolución y los resultados de la economía son hechos distintos. Las operaciones financieras relevantes y las cancelaciones generan noticias. El cierre prioriza un aviso y limita la reiteración de la misma señal. La regularización se anuncia al salir de un episodio con impagos. La presión financiera y las preferencias de los actores pueden producir reacciones opuestas.

Hacienda puede señalar déficit sostenido, revisión de IVA, liquidez, refinanciación o amortizaciones. Los ministerios pueden pedir recursos. Acreedores, representantes de empresas, sindicatos, consumidores y partidos plantean reclamaciones distintas. Los avisos conducen a Hacienda para consultar las condiciones vigentes. El deterioro por impagos depende de importe, duración, desempleo e inflación y modula la responsabilidad según quién gobierne. Mantener un déficit por sí solo no activa la penalización por impagos.

Una evaluación compartida alimenta la valoración general, los asuntos de atención y la ventana de **Consejo rápido**. Prioriza atrasos y cobertura de vencimientos, déficit continuado, caída del consumo, crecimiento del gasto, condiciones de crédito y evolución de la recaudación. El déficit heredado usa dos ejercicios cerrados. Durante la campaña se contrastan tres meses consecutivos y, cuando hay base suficiente, la previsión ordinaria vigente. El consumo servido a precios de referencia se recoge en el cierre de Hacienda de la misma base que usa el IVA. Para su tendencia se compara el mismo mes del año previo cuando existe y el mes inmediatamente anterior cuando falta esa referencia. Las variaciones pequeñas de recaudación, consumo o gasto quedan fuera del consejo.

Cada asunto incluye un hecho, su posible efecto y una recomendación. Aparecen hasta cuatro según la situación. La sugerencia de emisión o amortización requiere una cotización válida y un representante con quien tratarla. Los enlaces llevan al acreedor, al calendario o al desglose de gasto según el asunto. Las condiciones financieras se comprueban en la reunión.

## Sueldo y multas en el cierre mensual

El escenario español abre con **95.000 USD anuales** de remuneración presidencial. Hacienda separa del agregado de personal el sueldo de apertura, indexado como el resto de esa nómina, e incorpora el devengo legal como una línea propia. Así una reforma de remuneración modifica el gasto correspondiente sin desplazarlo dentro del resto de salarios públicos. [Perfil de apertura](../src/game/finance/spain.ts)

El cierre del día 1 cruza los mandatos y las actas de remuneración vigentes del mes anterior. Computa los días desde el inicio del ejercicio del cargo o de la vigencia del acta, incluidos esos días. Un cese, relevo o vencimiento cierra el tramo del anterior titular, y el sucesor comienza desde su propia fecha de inicio. Un periodo sin titular no devenga sueldo.

Para cada tramo se restan los acumulados de sus dos límites, redondeados a USD completos. El acumulado se calcula como sueldo anual por `(meses previos + días transcurridos / días del mes) / 12`. Se usa aritmética entera para el redondeo, incluidos años bisiestos e importes grandes. Doce meses completos al mismo sueldo suman exactamente el importe anual. El cambio de 95.000 a 96.000 USD el 8 de enero devenga 1.788 USD por los primeros siete días y 6.194 por los veinticuatro restantes. Hacienda registra 7.982 USD de enero, en una sola obligación por mes y titular.

El sueldo tiene prioridad de personal. La obligación y los atrasos conservan el mes y la identidad del titular. Cada pago efectivo crea la contrapartida privada con el mismo identificador, fecha e importe del libro. Los atrasos quedan en Hacienda hasta poder pagarlos. Las multas completas que puede cubrir la liquidez personal se cobran después de dichos abonos, como ingreso no tributario de Justicia con la referencia del expediente. Las obligaciones en competencia siguen pendientes si el saldo no cubre el total. La cuenta personal usa USD enteros y Hacienda conserva miles de millones USD. El corte mensual guarda ambos estados e impide repetir el cierre. [Liquidación penal y límites](justicia.md#seccion-justicia-casos-liquidación-de-multas)

## Remuneración presidencial

D-158 se aplica en **Hacienda → Legislación → Retribuciones públicas → Remuneración presidencial**. Finanzas de la ficha personal abre ese mismo expediente. Admite importes desde cero hasta el límite técnico de enteros seguros de JavaScript. Los botones cambian 1.000 USD y la edición directa admite cualquier USD entero. Presenta la variación absoluta y relativa, el equivalente mensual y la diferencia de gasto anual para doce meses de ejercicio. Desde cero la variación relativa queda sin dato.

La ley requiere una potestad parlamentaria vinculante. Conserva mayoría simple, plazos de estabilidad, acta y cobertura comunes. El importe entra en vigor el día de la aprobación. Una derrota usa las escalas ordinarias y el sueldo solo se abona al ejecutar el pago. El expediente distingue una reacción puntual de la insatisfacción que pueda mantenerse mientras la cuantía esté vigente.

### Calibración aprobada de D-158

- **Subida.** Hasta −15 puntos de disposición parlamentaria y −10 de satisfacción de Fiscalidad al aprobarse. La intensidad suma el 50 % de la subida relativa al mayor entre sueldo previo y salario medio, el 30 % de la subida en unidades de cuatro salarios medios y el 20 % del exceso relativo de la cuantía final. El exceso crece de cero a uno entre cinco y diez salarios medios. El mayor estrés observado entre contracción real, desempleo e insatisfacción con servicios incrementa la intensidad hasta un 35 %, dentro de los topes.
- **Reducción.** Hasta +5 de disposición y +3 de satisfacción. Ambas respuestas solo reconocen la parte del recorte que cae por debajo del menor sueldo vigente durante los 24 meses anteriores. La intensidad pondera esa diferencia al 70 % respecto al mayor entre el mínimo reciente y el salario medio y al 30 % respecto a cuatro salarios medios. Una remuneración todavía excesiva reduce el beneficio. El mínimo se consulta en las actas e incluye el sueldo que ya estaba vigente al inicio de la ventana.
- **Efecto sostenido.** La referencia es el salario bruto medio anual de la propia simulación, obtenido de la masa salarial mensual de Hacienda y el número de trabajadores. Hasta cinco veces la media, el objetivo de satisfacción de Fiscalidad no cambia por el sueldo. Entre cinco y diez veces, baja linealmente hasta −6 puntos. A partir de diez mantiene −6. El tooltip muestra ambos importes anuales, la proporción y el modificador. Con un sueldo menor o un salario medio mayor, el objetivo se recupera y la satisfacción converge gradualmente por el mecanismo ordinario.

El efecto puntual de aprobar la ley se registra una sola vez en la cola de repercusiones. El factor sostenido modifica el objetivo del asunto y se consulta en la explicación de Fiscalidad. Ambos conservan la separación entre satisfacción y popularidad. Aprobar un sueldo por el procedimiento legal no añade corrupción real ni una penalización directa de popularidad. [Cálculo](../src/game/finance/remunerationOpinion.ts) · [Pruebas](../src/game/finance/remuneration.test.ts)

[Patrimonio personal](patrimonio-y-negociacion.md) · [Decisiones](decisiones.md) · [Interfaz](interfaz.md)

## Ampliación y límites

Para incorporar una figura hay que definir la ley y su base, identificar el sistema que la liquida, añadir la vía de consulta y probar alta, modificación, baja y conciliación. Una nueva actuación debe aportar su referencia y separar compromiso, caja y resultado. Los valores ficticios son sustituibles y no hay servicios externos en campaña.

Los identificadores y contrapartidas del sueldo y las multas servirán para futuras sanciones, recuperaciones, desvíos y costes públicos vinculados a corrupción. [La cuenta personal](poder-corrupcion-y-patrimonio.md) se mantiene separada de la caja estatal. El sistema bancario, la política monetaria detallada y la administración regional completa conservan sus propios encargos.

### Refuerzos territoriales y previsión

D-164: las compras ordinarias de servicios regionalizables se atribuyen con la misma regla exista o no refuerzo. Las previsiones de Hacienda y las carteras incorporan las compras adicionales que admitiría la capacidad actual durante los cierres pendientes según vigencia, sin duplicar la redistribución ni garantizar caja. Consultar [conciliación territorial](mapa.md#seccion-gestion-territorial-conciliación-de-consultas-y-previsiones-d-164). Los cortes anteriores no se reescriben.

## Financiación del servicio exterior

La nómina, las asignaciones de gestión, el funcionamiento de sedes y las obras en el extranjero se registran en el libro de Hacienda. El servicio usa los pagos del periodo para calcular su capacidad. El comercio de empresas derivado de un contrato internacional liquida sus importes en el mercado. En las cuentas públicas se registran los aranceles y las obligaciones que corresponden al Estado. [Presupuestos de Exteriores](asuntos-exteriores.md#presupuestos-instalaciones-y-capacidad-operativa)

El Resumen de Exteriores usa el ejercicio en curso de Hacienda. El total de gasto incluye las obras en el extranjero. **Gasto pagado al registrarse** suma los importes abonados al contabilizar cada partida, incluidas las obras. Hacienda contabiliza por separado los pagos de atrasos. Los ingresos corresponden a la atribución ministerial de Hacienda. Los compromisos y las obligaciones por pagar se consultan por separado. La estimación ordinaria aplica las asignaciones y la nómina vigentes durante un año. Si falta el detalle de pagos de un balance antiguo se conserva el gasto registrado y el dato de pagos queda sin desglose. [D-225](decisiones.md#d-225)
