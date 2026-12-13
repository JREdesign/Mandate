# Recursos, energía y medio ambiente

Desde la Fase 4, las instalaciones nuevas y las de partida comparten el cálculo físico mensual. El informe de esta página conserva el corte y los resultados de la Fase 3. [Construcción](construccion-infraestructuras.md)

La Fase 3 incorpora balances físicos en las 19 regiones españolas de la campaña del **1 de enero de 2027**. Las instalaciones usan las actividades, la población activa y los precios comparables de la [economía territorial](economia-territorial.md). El país detallado obtiene su producción física de esas regiones. Los países extranjeros mantienen sus indicadores agregados y el suministro exterior funciona como un mercado de referencia con límites de cantidad.

## Entidades y unidades

| Entidad | Contenido y función |
| --- | --- |
| Recurso | 30 recursos naturales y tres flujos energéticos adicionales. Cada entrada tiene categoría, unidad, aplicaciones, actividades relacionadas y parámetros. |
| Dotación | La superficie agrícola se expresa en ha. Madera y pesca tienen existencias, flujos aprovechables y regeneración. La disponibilidad de agua se expresa en m³. |
| Potencial natural | Cinco índices relativos para solar, viento, hidráulica, geotermia y biomasa. Modulan la producción de las tecnologías correspondientes. |
| Yacimiento | Recurso, región, provincia cuando procede, localización, contexto geológico y reserva explotable estimada, verificada o desconocida. Las existencias explotables finitas disminuyen con la extracción. |
| Instalación | Identificador estable, actividad económica, capacidad, estado, ubicación cuando procede, modernización y conservación. Incluye instalaciones identificadas y grupos regionales que cubren la capacidad restante. |
| Balance | Oferta, demanda, consumo abastecido, importación, exportación, déficit, excedente sin salida y valor comercial. Cada balance conserva la unidad de su recurso. |

El catálogo cubre petróleo, gas, carbón, uranio, minerales industriales y estratégicos, metales preciosos, caliza, yeso, fosfatos, potasa, sal y áridos. Los tres flujos adicionales son derivados de petróleo y residuos aprovechables de origen biogénico y no biogénico. Los recursos sin cadena física activa mantienen una ficha de catálogo. Los indicadores y pruebas se refieren a los flujos que el modelo realmente calcula.

La capacidad eléctrica usa MW y la generación MWh. Una central tiene como límite físico su potencia neta multiplicada por las horas del periodo. Las capacidades extractivas y de refino se expresan por año y se prorratean. El gas se expresa en MWh según un equivalente de poder calorífico inferior. Los demás combustibles se convierten de toneladas a MWh antes de sumar su energía. Las emisiones directas y las biogénicas se registran en toneladas de CO₂. Los costes comerciales se expresan en euros de referencia y el VAB sigue usando miles de millones USD reales anualizados.

## Inventario español y fuentes

El perfil contiene **39 instalaciones localizadas**, **169 registros de capacidad agregada** y **52 yacimientos o agrupaciones de reservas**, de los cuales 11 se sitúan en el mapa. Durante la actualización se resta la potencia identificada del total de cada región y tecnología. Los complejos con varios grupos pueden usar un solo marcador. Los grupos agregados representan el resto de la capacidad, sin coordenadas ficticias.

| Región | Instalaciones localizadas |
| --- | --- |
| Andalucía | 9 · dos ciclos combinados, una termosolar, dos minas, una cantera, una explotación gasística y dos refinerías. |
| Islas Baleares | 1 · central de carbón. |
| Canarias | 1 · central de fuel, con la potencia del bloque de vapor. |
| Castilla y León | 2 · una hidroeléctrica y una mina. |
| Castilla-La Mancha | 4 · una nuclear, una eólica, una fotovoltaica y una refinería. |
| Cataluña | 4 · dos nucleares, una mina y una refinería. |
| Comunidad Valenciana | 3 · una nuclear, un ciclo combinado y una refinería. |
| Extremadura | 5 · una nuclear, una hidroeléctrica, dos fotovoltaicas y una de biomasa. |
| Galicia | 1 · refinería. |
| Comunidad de Madrid | 1 · cantera. |
| Región de Murcia | 2 · un ciclo combinado y una refinería. |
| Navarra | 3 · un ciclo combinado, una eólica y una planta de biomasa. |
| País Vasco | 1 · refinería. |
| La Rioja | 2 · extracción de gas y recuperación de condensado en el mismo complejo. |
| Aragón, Asturias, Cantabria, Ceuta y Melilla | Capacidad regional agregada. |

| Referencia | Dato original y transformación |
| --- | --- |
| Red Eléctrica, 31 de diciembre de 2025 | Potencia autonómica en MW por tecnología. Se conserva el corte por CCAA redondeado al MW. La potencia hidroeólica se suma a la eólica. [Potencia instalada](https://www.sistemaelectrico-ree.es/es/informe-del-sistema-electrico/potencia-instalada) |
| Red Eléctrica, octubre de 2026 | Hoja `Dat_01`, columnas L–M, del XLSX de Producción. El total peninsular de generación es 139.486 MW, separado del almacenamiento. Incluye 46.862,8 MW fotovoltaicos, 33.024,0 MW eólicos y 7.117,3 MW nucleares. Se reescala el reparto peninsular por tecnología con esos totales redondeados. Las regiones no peninsulares conservan su corte de 2025. En el modelo resultan 145.349 MW nacionales de generación. [Boletín de octubre](https://www.ree.es/es/datos/publicaciones/boletines-mensuales/boletin-mensual-octubre-2026) |
| CSN, MITECO y Protección Civil | Cinco emplazamientos nucleares y siete reactores en explotación. Se ajusta su potencia al criterio neto de REE y se reparte el total catalán entre Ascó y Vandellós II. Las centrales clausuradas quedan fuera del parque activo. [CSN](https://sede.csn.gob.es/es/web/portal-csn/centrales-nucleares-de-espana) · [MITECO](https://www.miteco.gob.es/es/energia/nuclear/centrales/espana.html) · [Localización de Protección Civil](https://www.proteccioncivil.es/coordinacion/gestion-de-riesgos/tecnologicos/riesgo-nuclear) |
| Titulares y registro PRTR | La mayor parte de los emplazamientos energéticos se apoya en el operador y PRTR. Los puntos aproximados identifican el municipio o la zona publicada. Aldeadávila I usa 821 MW, calculados a partir de los 1.242 MW del conjunto menos los 421 MW de turbinación del segundo salto. En Núñez de Balboa se usan los 391 MW de conexión y en otras FV se estima la potencia neta donde el operador publica MWp. [Iberdrola](https://www.iberdrola.com/documents/20125/41740/Iberdrola_factbook_2025.pdf) · [Bombeo](https://www.iberdrola.com/about-us/power/energy-storage/pumped-storage-hydropower) · [Núñez de Balboa](https://www.iberdrola.com/about-us/power/solar-photovoltaic-energy/nunez-de-balboa-photovoltaic-plant) · [ACCIONA](https://www.acciona.com/es/soluciones/energia/areas-actividad/biomasa.html) · [PRTR Granadilla](https://prtr-es.miteco.gob.es/Informes/fichacomplejo.aspx?Id_Complejo=1793) |
| Carbón y tecnologías térmicas | Los grupos 3 y 4 de Alcúdia se modelan con utilización limitada. El resto del carbón peninsular registrado se representa como capacidad agregada en reserva parcial por la transición de emplazamientos y los cierres. Los combustibles de los sistemas no peninsulares y los gases siderúrgicos del vapor peninsular usan equivalentes energéticos simplificados. [Operación limitada de Alcúdia](https://www.endesa.com/es/prensa/sala-de-prensa/noticias/transicion-energetica/endesa-proceso-desmantelamiento-centrales-carbon-islas-descarbonicacion) · [MITECO, transición térmica](https://www.miteco.gob.es/es/prensa/ultimas-noticias/2025/abril/las-zonas-de-transicion-justa-afectadas-por-cierres-de-centrales.html) |
| CORES, septiembre de 2026 | Viura aportó 392 GWh de gas y aproximadamente 1 kt de condensado equivalente en doce meses. El Romeral aportó 13 GWh. El refino registró 63.228 kt de crudo y otras materias procesadas y 79.200 kt/año de capacidad de referencia. Se usan techos redondeados para pozos y un reparto estimado de la capacidad entre las ocho refinerías. [Gas](https://www.cores.es/sites/default/files/archivos/publicaciones/boletin-est-hidrocarburos-346-septiembre-2026.pdf#page=42) · [Crudo y refino](https://www.cores.es/sites/default/files/archivos/publicaciones/boletin-est-hidrocarburos-346-septiembre-2026.pdf#page=25) · [Instalaciones del inventario de MITECO](https://www.miteco.gob.es/content/dam/miteco/es/calidad-y-evaluacion-ambiental/temas/sistema-espanol-de-inventario-sei-/inventario-gases-efecto-invernadero/es-nid-edicion-2026.pdf#page=133) |
| Minas y canteras | ESMIN 2024 y PRTR identifican materiales y explotaciones. Los 48.158 t de cobre pagable de Riotinto en 2025, el volumen declarado de 4,08 Mt de Los Yesares y la capacidad orientativa de potasa de ICL sirven de anclaje. Se modela contenido equivalente comercializable, no mineral bruto. Los áridos y la caliza regionales son agrupaciones disjuntas por destino modelado. Las cifras de reservas activas son existencias de juego redondeadas. Valdeflórez y Retortillo son referencias geológicas sin reserva cuantificada ni explotación inicial. [ESMIN](https://www.miteco.gob.es/es/energia/mineria-explosivos/estadistica.html) · [Riotinto](https://atalayamining.com/operations/riotinto-district/riotinto-15-mtpa-plant/) · [Barruecopardo](https://prtr-es.miteco.gob.es/Informes/fichacomplejo.aspx?Id_Complejo=10547) · [Los Yesares](https://eu.prtr-es.miteco.gob.es/informes/fichacomplejo.aspx?Id_Complejo=6585) · [Cabanasses](https://www.icliberia.com/about-icl-iberia/instalaciones-y-procesos/) · [Valdeflórez](https://doe.juntaex.es/otrosFormatos/html.php?anio=2024&doe=1210o&xml=2024040087) · [Retortillo](https://www.csn.es/gl/retortillo) |

Los años de apertura se muestran donde se usa una referencia. Las plantillas, el estado de conservación, la modernización, la demanda física por actividad, los precios, los límites del mercado exterior y las dotaciones hídricas, agrarias, forestales y pesqueras son parámetros de simulación. El corte del escenario mezcla referencias de distinta fecha y no pretende reconstruir la situación oficial de enero de 2027.

## Orden mensual e integración

Las empresas derivan el uso y la producción física de sus actividades existentes. Los proyectos industriales y las inversiones ordinarias comparten el reparto de insumos de obra. Las empresas pueden financiar actuaciones sobre instalaciones vinculadas y sus fichas enlazan al inventario físico. [Empresas](empresas.md#inversión-financiación-e-instrumentos)

1. El paso territorial actualiza demografía y demanda, define puestos y asigna trabajadores con las tres cualificaciones del mercado laboral regional. Las instalaciones reciben una partición de las matrices de esa misma actividad. Una persona queda asignada a un solo puesto.
2. Se prevén las necesidades de electricidad, combustibles, agua y materiales desde la población y el VAB antes de las limitaciones materiales. La capacidad, la conservación, la meteorología determinista, la tecnología y el personal delimitan el potencial de las instalaciones.
3. La extracción se ajusta al potencial, a las reservas, al agua, a la previsión de compra y a la energía disponible. Los recursos regenerables se recargan hasta su límite y se descuentan las capturas o aprovechamientos. El refino transforma crudo en derivados con rendimiento inferior a la unidad.
4. Se cubren los usos domésticos y se reserva una primera parte del gas de las actividades antes de despachar generación flexible. La generación se reparte entre instalaciones de acuerdo con su potencial, su combustible y la demanda, con un primer tramo de producción habitual. Si la electricidad disponible resulta insuficiente para el consumo propio de minas y refinerías, se repite el cálculo con capacidad operativa reducida. Un último cálculo puede suspender esos procesos. Solo se conserva el último resultado, incluida la extracción.
5. El mercado interior reparte el suministro eléctrico y los materiales restantes. Cada importación tiene un techo prorrateado. Los excedentes se exportan hasta el límite de demanda exterior. El déficit es demanda sin cubrir. Las regiones comparten la electricidad a través de una representación nacional agregada.
6. La producción de instalaciones se convierte en el VAB de su actividad existente usando una valoración calibrada contra la partida inicial. En las demás actividades, el factor de abastecimiento limita el VAB y modifica la contratación y los costes de periodos posteriores. Los usos tienen distintas exposiciones, de modo que la falta de gas para calefacción y para procesos industriales tiene efectos de distinta magnitud. La factura comercial se informa por separado del saldo público.

Para cada flujo se cumple `producción + importación = consumo abastecido + exportación + excedente sin salida` y `demanda = consumo abastecido + déficit`. Los usos asignados incluyen consumo de operación, calor y servicios auxiliares aunque la falta de otro insumo reduzca la producción económica. El saldo regional compara generación y consumo e incluye intercambios con el resto de la red representada.

### Dependencia energética y emisiones

La dependencia eléctrica es la importación eléctrica sobre el consumo abastecido. La dependencia energética usa el aporte exterior dividido por el aporte interno y exterior en MWh equivalentes. El cálculo incluye la procedencia del uranio y del crudo que entra en el refino, incluso cuando una parte de los derivados se exporta. La electricidad térmica y los derivados nacionales son salidas de transformación y no se vuelven a sumar como energía primaria. El consumo final se informa aparte. Esta convención de seguridad de suministro es diferente de la definición estadística de importaciones netas sobre energía bruta disponible de Eurostat. [Definición estadística](https://ec.europa.eu/eurostat/web/interactive-publications/energy-2026)

Las emisiones directas se atribuyen al lugar y a la actividad que usan combustible o generan emisiones de proceso. El CO₂ del uso eléctrico se puede consultar por atribución informativa del mix nacional y queda fuera de una segunda suma del total directo. La biomasa y los residuos biogénicos registran sus emisiones por separado. El inventario simulado cubre las actividades y usos modelados y no equivale al inventario oficial de gases de efecto invernadero.

La presión ambiental regional es un índice simulado de 0 a 100 que combina cargas de generación, extracción, procesos y combustión. El índice responde gradualmente a la carga por habitante. La hidrología representa disponibilidad agregada y estacional. El agua tiene un límite local para la actividad modelada. El impacto ambiental modifica la atracción territorial y alimenta las inquietudes existentes junto con el abastecimiento y la dependencia. Los cambios relevantes pueden aparecer en crónica, repercusiones y mensajes privados. Los avisos de escasez usan umbrales de persistencia y un intervalo de 120 días por asunto.

### Modernización

Los cinco niveles son **1 Obsoleta**, **2 Antigua**, **3 Convencional**, **4 Modernizada** y **5 Avanzada**. Las sensibilidades se definen por familias térmica, nuclear, renovable, extractiva y de proceso. Cambian productividad, fiabilidad, eficiencia, costes, seguridad, agua, intensidad contaminante, tamaño de la plantilla y mezcla de cualificaciones. La intensidad puede bajar mientras aumentan las emisiones totales si crece el volumen producido. El año de apertura y la conservación son campos independientes.

La tecnología nacional facilita operar equipos modernos con personal y conocimientos suficientes. La presencia de trabajadores cualificados en instalaciones modernizadas y activas puede aportar una difusión limitada de experiencia mientras el indicador nacional esté por debajo de 80. Los niveles instalados se guardan por entidad y cada uno conserva su propio estado.

## Interfaz, históricos y persistencia

Se conservan hasta 24 balances mensuales y 30 ejercicios cerrados. La proyección inicial mantiene una consulta propia. Las reservas actuales, las instalaciones y el acumulador abierto siguen disponibles para el siguiente cierre. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

El maletín de empresa indica su sede. Las instalaciones vinculadas conservan el marcador físico por tecnología o explotación. [Mapa](mapa.md#capas-temáticas-y-de-instalaciones)

- **Industria → Energía y extracción** ofrece el balance eléctrico, combustibles, directorios de Generación eléctrica y Gran industria y acceso a materias primas. Gran industria incluye refinerías y explotaciones extractivas. Se pueden consultar el último mes, el acumulado disponible, los últimos doce meses si están completos y los ejercicios cerrados.
- **Territorio → Recursos naturales** conecta los recursos con sus regiones, reservas y explotaciones. **Regiones → Energía y recursos** combina energía, recursos, medio ambiente e instalaciones y mantiene las pestañas económicas anteriores.
- **Medio ambiente → Indicadores ambientales** muestra emisiones, intensidad, agua y presión por región, sector y fuente. **Ciencia → Modernización** presenta niveles instalados, territorios y necesidades de cualificación.
- Los marcadores de **Generación eléctrica**, **Gran industria** y **Recursos naturales**, las fichas regionales, los directorios y los enlaces de noticias abren las fichas físicas. La cámara puede localizar instalaciones y yacimientos, y un yacimiento con explotación localizada usa el marcador de esa instalación. [Atlas y capas](mapa.md)

El reloj de campaña liquida cada mes una sola vez. El estado conserva instalaciones y reservas actuales, la proyección inicial, 24 cortes mensuales y agregados anuales. Los registros de flujos se suman, las reservas y niveles son existencias al cierre y los MW del año pertenecen al último corte. Los históricos conservan las reservas geolocalizadas o estratégicas y agregados regionales, mientras que el detalle operativo completo se guarda únicamente para el periodo visible. Los cortes demográficos anuales nuevos acumulan todos los meses disponibles del ejercicio. Al abrir una partida de prueba anterior, el perfil físico puede activarse desde su fecha actual. Si se incorporan instalaciones al mismo catálogo, reciben su primer balance en el siguiente cierre. Las reservas, los estados de las instalaciones existentes y los históricos se conservan.

## Resultados de la simulación

### Punto de partida, enero de 2027

Proyección del primer mes con semilla de prueba 42. Las unidades corresponden al periodo indicado.

| Indicador | Simulación |
| --- | ---: |
| Potencia de generación instalada | 145.349 MW |
| Potencia de instalaciones localizadas | 15.859,2 MW |
| Potencia regional restante | 129.489,8 MW |
| Potencia disponible media | 55.458,7 MW |
| Generación eléctrica | 26,980 TWh |
| Demanda eléctrica y consumo abastecido | 26,165 TWh |
| Exportación eléctrica | 0,815 TWh |
| Importación y déficit eléctricos | 0 TWh |
| Cuota renovable y dependencia eléctrica | 60,68 % y 0 % |
| Aporte energético interior y exterior | 17,956 y 125,883 TWh equivalentes |
| Dependencia energética y consumo energético final | 87,52 % y 114,241 TWh |
| CO₂ directo de las actividades modeladas | 27,78 Mt |
| CO₂ biogénico de la generación | 0,60 Mt |

El mix incluye 7,519 TWh eólicos, 4,824 nucleares, 4,452 fotovoltaicos, 3,610 hidráulicos y 3,221 de ciclo combinado. Cogeneración aporta 1,747 TWh. El resto corresponde a carbón, fuel, vapor, termosolar, biomasa y residuos.

El primer periodo proyecta **7.051 t de cobre**, **212 t de wolframio**, **77.485 t de potasa**, **3,606 Mt de caliza industrial**, **8,244 Mt de áridos** y **1,023 Mt de yeso**. Viura y El Romeral aportan **42,12 GWh de gas** en conjunto, con **96 t** de condensado equivalente para Viura. Las refinerías producen **5,273 Mt de derivados**.

### Campañas y estímulos

| Comprobación | Resultado |
| --- | --- |
| Campaña completa de 20 años | En enero de 2047, PIB real de 2.587,24 mil millones USD, 61.578.915 habitantes y paro del 1,20 %. El guardado íntegro ocupa 2.398.253 bytes UTF-8. |
| Motor territorial y físico durante 30 años | En enero de 2057, PIB real de 3.013,63 mil millones USD y paro del 1,22 %. Para 2056, generación de 391,31 TWh y déficit de 101,55 TWh, con el parque inicial fijo. El guardado ocupa 2.591.846 bytes UTF-8. |
| Restricción de importación de gas y electricidad | El déficit eléctrico del primer cierre es de 3,33 TWh y el de gas de 35,68 TWh. El PIB nominal anualizado del corte pasa de 1.738,09 a 1.245,41 mil millones USD. |
| Menor disponibilidad hidroeléctrica | En el primer cierre la hidráulica pasa de 3,570 a 0,964 TWh. Aumenta la generación de ciclo combinado. |
| Mayor demanda industrial | La necesidad eléctrica industrial del primer cierre sube de 11,303 a 11,325 TWh y también aumenta la demanda de hierro. |
| Modernización en la prueba | La eficiencia de conversión de Escombreras pasa del 46,33 al 61,67 %. En Barruecopardo sube la producción de 127 a 212 t en el corte, con menor electricidad por unidad extraída. |
| Agotamiento | Una reserva de prueba de 9 t en Barruecopardo se liquida a cero. La explotación pierde producción y empleo en el siguiente corte y se genera un despacho con enlace al yacimiento. |

La suite comprueba que las cuentas físicas y monetarias concilien, que la asignación laboral y las emisiones se contabilicen una sola vez, que las reservas y las magnitudes sean válidas y que se respete la capacidad de importación. Compara velocidad continua, día, semana y mes, verifica la reanudación exacta y agrupa 5.000 puntos de prueba sin crear un marcador por punto. También comprueba la activación del perfil desde una partida de Fase 2 y la carga y el cierre mensual cuando el catálogo tiene instalaciones nuevas. Pasaron 93 pruebas automatizadas, la comprobación de TypeScript y la compilación. En el navegador se recorrieron los directorios, las fichas, las capas y los ministerios. Tras reanudar el guardado del 1 de febrero, el balance de enero seguía disponible en Industria. [Pruebas físicas](../src/game/resources.test.ts) · [Pruebas de economía y reloj](../src/game/economy.test.ts)

## Archivos de esta fase

- **Motor nuevo.** En `src/game/resources/` se añadieron `catalog.ts`, `types.ts`, `technologies.ts`, `spain.ts`, `spainPower.ts`, `workforce.ts`, `demand.ts`, `operations.ts`, `market.ts`, `model.ts`, `history.ts`, `reporting.ts`, `queries.ts` y `mapLayers.ts`. Las pruebas nuevas están en `src/game/resources.test.ts`.
- **Integración del motor.** En `src/game/economy/` se modificaron `accounts.ts`, `labor.ts`, `model.ts`, `production.ts` y `types.ts`. En `src/game/`, `economy.test.ts`, `issues.ts`, `legislation.ts`, `navigation.ts`, `news.ts`, `privateMessages.ts`, `simulation.ts`, `types.ts` y `worldData.ts`. El guardado se amplió en `src/utils/storage.ts`.
- **Interfaz nueva.** `src/components/ResourcePanels.tsx`, `PhysicalDetailWindow.tsx`, `PhysicalMapLayers.tsx`, `physicalMapLayers.css` y `facilityIcon.ts`.
- **Integración de interfaz.** `src/App.tsx` y los componentes `EconomyPanels.tsx`, `MinistryPortfolioWindow.tsx`, `ReferenceWindow.tsx`, `RegionDetails.tsx` y `WorldMap.tsx`.
- **Documentación.** Este documento se añadió a `docs/`. También se actualizaron visión, principios, arquitectura, simulación, interfaz, mapa, economía territorial, decisiones, roadmap, `README.md` y `AGENTS.md`.

## Pedidos y abastecimiento desde la Fase 7.1

Cada frente de obra solicita materiales con una clave propia y conserva el destino de la entrega. Las inversiones empresariales comparten pedidos proporcionales por grupo y periodo. Los últimos desembolsos comprometidos tienen prioridad entre esas inversiones. Las cantidades ya liquidadas por el balance físico se atribuyen a los socios que las suministraron. Las compras de componentes y otros bienes sin unidad física se registran aparte a precios base.

Las restricciones económicas de cada ruta se convierten a la unidad del producto con su precio. El cambio de proveedores sigue siendo gradual. El hallazgo de una reserva puede motivar una recomendación de Industria. Quedan por decidir la explotación y la financiación. [Comercio](comercio-y-economia-mundial.md) · [Frentes de obra](construccion-infraestructuras.md#capacidad-constructiva-y-frentes)

## Alcance pendiente

La red interior conserva su resolución agregada. Desde la Fase 7 cada mercado físico tiene precios de compra y venta, máximos y socios. El [comercio exterior](comercio-y-economia-mundial.md) atribuye las cantidades del cierre a las contrapartes. Los [sucesos](acontecimientos.md) pueden revisar reservas y añadir depósitos de campaña. Siguen pendientes almacenamiento, hidrógeno, infraestructura eléctrica detallada, acuerdos avanzados, mantenimiento presupuestario, prospección dirigida e investigación. La hidrología y el inventario ambiental pueden ganar cobertura en fases específicas. Los mapas temáticos y la comparación de mapas de dos fechas se describen en el [Atlas](mapa.md). La incorporación económica de territorios sigue su propia fase.

Desde la Fase 4.1 el cierre físico registra las entregas y el consumo de cada obra, y los detectores de Industria consultan la cobertura energética, las reservas y el estado de las instalaciones. Las recomendaciones mantienen el seguimiento en la bandeja privada. [Construcción](construccion-infraestructuras.md) · [Iniciativas](iniciativa-y-demandas.md)
