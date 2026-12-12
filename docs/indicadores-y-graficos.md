# Indicadores y gráficos

El menú **Indicadores** permite ver qué ha cambiado, desde cuándo y a quién afecta. La primera lectura combina tarjetas, líneas y barras. El detalle se consulta en los desplegables y en las fichas enlazadas. Las fuentes son las mismas que utilizan los ministerios. La pantalla no genera proyecciones ni observaciones de demostración. [Decisión D-112](decisiones.md) · [Interfaz](interfaz.md)

## Lectura de las diez secciones

| Sección | Evolución | Consulta del último cierre o dato disponible |
| --- | --- | --- |
| [Comercio](comercio-y-economia-mundial.md) | Exportaciones, importaciones, saldo y crecimiento del resto del mundo ponderado por PIB | Bienes y servicios, cobertura, envíos interiores, aranceles, compradores, proveedores, sectores, productos, precios, exposición y acuerdos |
| [Turismo](turismo.md) | Viajes de residentes, llegadas internacionales y gasto de ambos grupos en destino | Noches, estancia, plazas, ocupación, regiones por visitas, gasto y saturación, procedencias y destinos exteriores |
| [Inversión](inversion-extranjera.md) | Ejecución por financiación pública, privada nacional y exterior, entradas y repatriaciones | Origen de fondos, actividad, sector y región, proyectos, empleo y enlaces a empresas |
| Economía | PIB real y nominal anualizado, crecimiento real, inflación y peso de cada una de las seis ramas en el VAB real | Composición del VAB y cifras de la economía territorial |
| Demografía | Población y movimientos migratorios | Menores, personas en edad laboral y mayores |
| Empleo | Paro y ocupación | Puestos por sector y personas ocupadas por cualificación |
| Desarrollo | Índice nacional | Comparación de índices regionales |
| Corrupción | Índice de percepción | Ficha y antecedentes disponibles |
| Opinión pública | Popularidad y media de satisfacción de los temas sociales | Asuntos, valoraciones y evolución política disponibles. La popularidad mide la valoración actual del Gobierno |
| Obras públicas | Gasto ejecutado, proyectos en curso y finalizados | Listado nacional y enlaces a los proyectos |

La clasificación distingue agricultura, industria convencional, alta tecnología, comercio y servicios, energía y construcción. El peso de cada sector es su VAB real dividido por la suma de los VAB reales. El PIB incluye además los impuestos netos del modelo. La cobertura comercial es el cociente entre ventas y compras al exterior. Si no hay importaciones se indica expresamente. Cada variación compara dos cierres consecutivos antes de redondear.

## Fechas, magnitudes y agregación

El cierre del **1 de febrero de 2027** recoge los flujos de enero. El primero de enero de cada año recoge los de diciembre y cierra el ejercicio anterior. Las tarjetas y clasificaciones siguen mostrando el último mes aunque se cambie el periodo del gráfico. La primera observación permite leer un valor. Las líneas aparecen a partir de dos puntos.

- **Último año** muestra hasta doce cierres mensuales. Tras el duodécimo aparece el histórico mensual disponible, limitado a 24 observaciones para las nuevas series.
- **Últimos cinco años** y **Últimos diez años** requieren cinco y diez ejercicios registrados. **Toda la partida** utiliza los años cerrados a partir del primero. El ejercicio en curso se consulta en la vista mensual.
- Se suman los flujos del ejercicio, incluidos viajes, noches, gasto, comercio, aranceles, migración e inversión. El empleo, las tasas, el PIB anualizado, la popularidad, la satisfacción, los índices y la cartera de obras conservan el valor de cierre. El saldo se calcula con los flujos del mismo periodo.
- Las tarjetas en **M USD** expresan millones de dólares. Las líneas monetarias están en miles de millones de USD. En productos físicos se conservan cantidades y precios en EUR por unidad. Los índices sin unidad indican la base o escala. Las cantidades en pantalla se redondean después del cálculo.
- La financiación nacional suma la parte pública y la privada de origen nacional. La aportación exterior se reconoce al aplicarse a la inversión. El importe recibido ya está incluido en la ejecución. El presupuesto de una implantación y las repatriaciones se consultan aparte.

## Rutas y decisiones

En **Indicadores → Comercio** se puede seleccionar un sector, acotar por producto, consultar cada socio y presentar o cancelar medidas con sus condiciones. Los riesgos combinan déficit, concentración y dependencia. La sustitución activa también eleva la alerta. La clasificación de riesgo es orientativa. El panel de turismo ordena visitas, gasto, ocupación y saturación por separado. En inversión, el interés privado permanece identificado como tal. La apertura se distingue del anuncio y del gasto ya desembolsado.

| Cartera en la pestaña Mercados | Datos y acciones compartidos |
| --- | --- |
| Economía | Comercio, turismo e inversión |
| Exteriores | Acuerdos, abastecimiento y restricciones |
| Hacienda | Aranceles, ingresos, inversión pública y gasto empresarial del Tesoro |
| Industria, Agricultura y Ciencia | Intercambios, proveedores e inversión del sector correspondiente |
| Transporte | Accesibilidad y flujos interiores |

La ficha regional identifica la especialización principal, los envíos y destinos, recepción, acceso, turismo, implantación de empresas e inversión. La de un país extranjero muestra niveles agregados, crecimiento, capacidad, comercio bilateral, acuerdos y acontecimientos. Se puede llegar a esas fichas desde las comparaciones enlazadas y las noticias. Una iniciativa explica el riesgo detectado con los datos que la originaron. Los ajustes políticos se consultan en los canales de [repercusiones](acontecimientos.md). La consulta de un gráfico carece de efectos sobre el reloj, las cuentas o la opinión.

## Implementación y límites

[IndicatorCharts.tsx](../src/components/IndicatorCharts.tsx) comparte tarjetas, barras, evolución y selector. Las líneas SVG utilizan etiquetas, distintos trazos y colores, una marca de lectura al mover el puntero y una tabla desplegable **Consultar valores** accesible con teclado. La escala se ajusta al rango visible y señala el cero si hay valores positivos y negativos. Las barras expresan magnitud relativa al máximo de su grupo y ofrecen los valores en texto. Se pueden desplegar las filas restantes.

[ExchangePanels.tsx](../src/components/ExchangePanels.tsx) y [TradePanel.tsx](../src/components/TradePanel.tsx) consultan el estado guardado. [history.ts](../src/game/exchange/history.ts) mantiene los cierres de mercado, opinión, corrupción y obras. La [economía territorial](economia-territorial.md) conserva las series de producción, desarrollo, demografía y empleo. Los gráficos no mantienen otra copia persistente ni requieren servicios en línea o dependencias nuevas.

Las partidas antiguas que admiten carga comienzan a registrar las series nuevas al siguiente cierre. Un primer año incompleto solo acumula los meses observados. Las distribuciones regionales y los socios muestran el detalle disponible en el último mes. Para una pirámide por sexo y edad se necesitarían cohortes más detalladas. Quedan pendientes el historial completo por socio, la intención de voto y la revisión artística general. [Resultados, pruebas de navegador y rendimiento](fase-7.md)
