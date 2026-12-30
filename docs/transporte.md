# Ministerio de Transporte

La cartera aplica el modelo ministerial común de Mandate. **Resumen** reúne los resultados y las cuentas. **Legislación** cambia las reglas. **Presupuestos** asigna recursos a los servicios. **Construcción** crea capacidad física mediante el registro compartido de obras públicas. La cabecera, el acceso a la persona, las reuniones y el consejo rápido siguen el patrón de Hacienda. [Interfaz](interfaz.md#cartera-de-transporte)

## Reglas y apertura de campaña

Las quince materias usan `LawDossier` y el trámite ordinario. La autoridad, la mayoría, las reacciones, el texto aprobado, la estabilidad y el expediente proceden del motor legislativo. Los impuestos de vehículos, los peajes y carburantes mantienen un identificador común en ambos catálogos. Las dotaciones de radares y la compensación de tarifas tienen reserva parlamentaria en el régimen compartido y figuran como obligaciones legales. [Constitución](constitucion.md) · [Hacienda](hacienda-publica.md#impuestos)

| Materia | Apertura española de juego | Canal material |
| --- | --- | --- |
| Radares | 2.000 | Cobertura y eficacia de la supervisión; coste anual de dotación. Cero retira la dotación. |
| Ciudad, carretera y autovía | 30, 90 y 120 km/h | Seguridad, movilidad y consumo de derivados. En autovías, cero representa la ausencia de límite general. |
| Edad y alcoholemia | 18 años y 0,50 g/L | Acceso al servicio viario y exposición estimada al riesgo. |
| ITV | 24 meses | Seguridad, movilidad y eficiencia de la flota. Cero retira la obligación general. |
| Vehículos autónomos | Pruebas supervisadas | Automatización efectiva según tecnología y modernización. |
| Restricciones ambientales | Zonas de bajas emisiones | Consumo de derivados, emisiones físicas y margen de distribución. |
| Mercancías | Acceso regulado | Coste logístico, acceso de carga y seguridad. |
| Operadores | Concesiones reguladas | Oferta del servicio público y ferroviario. |
| Peaje público | Cuota cero | Vehículo-km elegibles, coste logístico y gasto de hogares. |
| Matriculación y circulación | Tipo efectivo del 4 % y 115 EUR/año | Recaudación, poder adquisitivo y demanda de automoción. |
| Tarifas públicas | Tarifa subvencionada | Accesibilidad económica y compensación pública obligatoria. |

Las cifras de apertura son parámetros de campaña. Los límites de referencia se inspiran en las categorías publicadas por la DGT y condensan las excepciones urbanas e interurbanas. Los valores fiscales, la inspección, el parque, la dotación y los regímenes representan equivalencias de juego. El perfil español y las variantes de Francia, Portugal, Alemania y Estados Unidos viven en `transport/profiles.ts`. Un perfil genérico define una situación explícita para las demás naciones. España concentra el detalle territorial. [Referencia de velocidad de la DGT](https://www.dgt.es/comunicacion/notas-de-prensa/20260803-campana-vigilancia-agosto/index.html)

La proyección usa una copia de la situación vigente. En Hacienda consulta las bases del cierre de ingresos, la liquidación empresarial y el comercio a capacidad actual, según la figura. En Transporte compara los índices del motor con las opciones propuestas y la capacidad vigente. La norma material incorpora hasta un 30 % de la distancia restante en cada cierre, moderada por capacidad administrativa. Las obligaciones y los tipos aprobados rigen sus liquidaciones desde el cauce legislativo. El coste fijo de los radares usa 25.000 EUR anuales por unidad como equivalente conjunto de instalación, renovación y mantenimiento. El régimen de gratuidad reserva 745 M EUR anuales de referencia ajustados por población y precios, la tarifa subvencionada conserva el 35 % y la ordinaria reduce esa compensación específica a cero.

## Presupuestos y libro de Hacienda

Transporte comparte la consulta y el ajuste de las asignaciones por área. La estimación sectorial sigue comparando la capacidad actual con la que permitirían los pagos y los medios disponibles. Conserva su inventario propio, el trazado estratégico, las operaciones de infraestructura y las obras ordinarias del motor común. La [auditoría de Fase 4](revisiones/rev-ui-002-fase-4.md) describe sus dependencias y las cuestiones que quedan para el diseño futuro de la interfaz.

El 35 % ajustable de los servicios del ministerio se reparte entre las doce áreas con pesos que suman el 100 %. Son asignaciones de simulación. La posición interna de apertura es 25 en una escala 1–50. Cada paso añade dos puntos porcentuales respecto a la asignación base del área. Una partida anterior recupera el nivel discreto más cercano a su porcentaje general de gestión.

El listado representa esa dotación debajo del importe previsto. En el editor, la misma escala muestra el nivel vigente y el propuesto. [Controles comunes](interfaz.md#controles-comunes-de-presupuestos-y-legislación)

La previsión de reacción pública tiene en cuenta el cambio que siga vigente al cerrar el mes. La Crónica comunica los ajustes relevantes y enlaza las rectificaciones a la asignación y al anuncio correspondiente. Los pagos y la capacidad del servicio se comprueban en el balance de Transporte. [Auditoría D-225](revisiones/README.md#resolucion-auditoria-d225)

| Área | Peso | Servicio que gobierna |
| --- | ---: | --- |
| Transporte público | 23 % | Oferta colectiva y cobertura de usuarios. |
| Movilidad ciclista | 3 % | Continuidad ciclista y sustitución parcial de combustible. |
| Carretera e interurbanas | 10 % | Servicios interurbanos, acceso y costes viarios. |
| Ferrocarril | 10 % | Frecuencia y actividad ferroviaria. |
| Transporte aéreo | 3,5 % | Servicio aéreo y acceso en regiones con terminales. |
| Transporte marítimo | 3,5 % | Servicio marítimo y acceso en regiones portuarias. |
| Accesibilidad | 3 % | Cobertura accesible de la oferta. |
| Conservación viaria | 15 % | Calidad efectiva de carreteras y autovías. |
| Conservación ferroviaria | 13 % | Calidad efectiva de las redes ferroviarias. |
| Seguridad vial | 5,5 % | Cumplimiento y eficacia de la regulación. |
| Modernización | 6,5 % | Automatización, recarga y aprovechamiento logístico. |
| Transporte rural | 4 % | Cobertura en zonas de menor densidad. |

Personal, administración, regulación y conservación de base conservan sus líneas. La base regulada absorbe las obligaciones de apertura de radares y tarifa y solo añade la variación de la obligación futura. El ajuste administrativo cambia una partida elegible. El gasto ejecutable depende además del titular, la holgura laboral y el suministro. En el cierre, el libro registra los pagos y arrastra el devengo pendiente por línea. El resultado depende de lo pagado en el mes. La prestación incorpora un 15 % de la distancia al objetivo en cada cierre; el estado de conservación, un 5,5 %. Las obligaciones por tarifas y radares también condicionan la prestación si quedan impagadas.

Los peajes usan 16.000 millones de vehículo-km anuales elegibles de referencia. Los impuestos de vehículos parten de 27 millones de vehículos, 1,06 millones de matriculaciones anuales y 24.000 EUR por vehículo matriculado. Se actualizan con población, actividad, precios e infraestructura según la base. Los cobros de apertura identificados se reclasifican desde los ingresos generales existentes. Los nuevos tipos cambian la recaudación una vez. Empresas y concesionarias conservan sus cobros de explotación en sus libros. Las tasas propias de terminales y los ingresos tarifarios directamente públicos requieren distinguir titulares y contratos.

## Construcción e inventario

La Administración descuenta las cantidades entregadas y las ya comprometidas antes de cotizar nuevas obras. Una reducción de objetivo conserva los proyectos aprobados y el inventario existente. La cancelación o suspensión sigue el cauce de Obras públicas. La distribución territorial pondera población, superficie o densidad, actividad, déficit relativo a la referencia, obra comprometida y empleo en construcción. Concilia kilómetros y unidades por restos enteros. Cada región recibe un frente con coste proporcional.

| Infraestructura ordinaria | Apertura | Unidad | M USD por unidad | Personas-mes por unidad | Conservación anual sobre la inversión |
| --- | ---: | --- | ---: | ---: | ---: |
| Red secundaria | 148.000 | km | 1,8 | 38 | 1,8 % |
| Ferrocarril convencional | 11.650 | km | 6,5 | 150 | 1,8 % |
| Metro | 660 | km | 105 | 1.900 | 2,2 % |
| Tranvías | 340 | km | 18 | 320 | 2,2 % |
| Carriles bici | 6.800 | km | 0,34 | 10 | 1,4 % |
| Terminales de mercancías | 46 | unidades | 34 | 610 | 2 % |
| Recarga | 42.000 | unidades | 0,054 | 1,1 | 3,5 % |

La escala de red viaria se ancla al orden de magnitud del inventario interurbano de 2024. Las líneas ordinarias y el inventario estratégico se separan por modalidad. Las referencias ferroviarias, urbanas y de instalaciones se redondean para la campaña. El reparto regional es estimado. Los costes y las cuadrillas se calibran en relación con los 8 M USD/km de autovía y los 19 M USD/km de alta velocidad del juego. La red secundaria requiere menos obra lineal, el metro añade excavación y estaciones y los activos puntuales se cotizan por unidad. Los materiales se calculan con los coeficientes del motor de obra lineal o puntual. [Anuario de transportes](https://publicaciones.transportes.gob.es/downloadcustom/sample/4057#page=45) · [Red convencional de Adif](https://www.adif.es/sobre-adif/red-ferroviaria/convencional) · [Construcción](construccion-infraestructuras.md)

Las obras agregadas reservan tesorería y personal por frente, consumen insumos del balance físico e incorporan toda la ampliación al completar el proyecto. El atlas muestra los corredores y terminales estratégicos. Los totales nacionales parten de 17.850 km de autovía, 4.000 km de alta velocidad, 46 aeropuertos y 28 puertos comerciales de referencia. La capacidad portuaria petrolera específica empieza disponible para construir. La variación respecto al inventario estratégico de apertura se aplica una sola vez al total nacional. Las fichas consultan el inventario ordinario por región y el historial de hasta 30 ejercicios.

Autovías, alta velocidad, aeropuertos y puertos se evalúan en una ventana movible. El jugador puede elegir el emplazamiento o editar el trazado sobre el mapa y recuperar el borrador al volver. El puerto petrolero debe estar en el litoral y a menos de 80 km de una refinería disponible. Su capacidad especializada reduce la fricción de los flujos de petróleo y derivados que pasan por el mercado. Se aplica sobre las cotizaciones sujetas a proveedores, disponibilidad y demanda. La obra mantiene sus propios costes y el tráfico general de carga conserva su capacidad existente. Los costes adicionales de conservación empiezan en el periodo siguiente a la entrega.

La construcción agregada conserva arriba el inventario en servicio, la cartera y la ampliación nueva. El selector permite elegir el objetivo nacional con reparto por necesidades o el destino regional de la obra. Presupuestos ofrece prioridades y refuerzos de conservación viaria y ferroviaria en el [expediente común](mapa.md#seccion-gestion-territorial). Ambas ventanas usan el [patrón visual de evaluación](construccion-infraestructuras.md#patrón-visual-de-evaluación). La cartera separa las operaciones sobre instalaciones y vías existentes de las cinco modalidades de obra nueva. El directorio de obras permite consultar la ejecución y las actuaciones disponibles por estado.

## Resultados, iniciativa y límites

Los índices de movilidad y conservación ponderan el servicio efectivo. Las inversiones entregadas tienen rendimientos decrecientes por la escala de la red inicial y el uso regional. La conectividad alimenta el comercio y el turismo mediante sus consultas existentes. El factor de derivados actúa sobre la demanda física de hogares y carretera y sus emisiones resultantes. La actividad, el coste logístico, el poder adquisitivo y la automoción usan las señales del cierre económico.

El consejo rápido muestra atrasos, obras retrasadas o la partida con peor servicio cuando los datos lo justifican. Los avisos autónomos de obras y conexiones conservan sus expedientes. Un cambio presupuestario relevante puede provocar cobertura y una reacción diferida de los colectivos, con un aviso por mes. La valoración sostenida toma tres cierres de servicio, cobertura, seguridad y conservación. Usa el mismo titular, memoria y protección inicial que la valoración económica. Tiene un máximo propio de 2,2 pp adversos y 1,4 pp favorables antes de atenuar efectos simultáneos del mismo signo. [Valoración](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida)

El prototipo modela índices de seguridad, accesibilidad y movilidad. El tráfico por agente, los siniestros, las multas y la logística de terminal por operador quedan como posibles desarrollos. El inventario regional estratégico comprende la selección geográfica activa de la campaña. El resto de la referencia nacional permanece agregado. La aplicación presupuestaria detallada corresponde a España y Transporte. La expansión a otras carteras usará el mismo patrón y sus propios ámbitos y mecanismos.

## Verificación

Las pruebas abarcan catálogos, previsiones de leyes, trámite ordinario, cierre y caja, las doce partidas, conservación gradual, reparto de obra, falta de tesorería, emplazamiento y flujos portuarios, avance y guardado. Se comprueba que una obra finalizada suma sus unidades una vez y que ambos relojes producen las mismas asignaciones efectivas. [Pruebas de Transporte](../src/game/transport/transport.test.ts)

La entrega inicial pasó 249 pruebas. Se verificaron los tipos y la compilación. En Chrome, a 1366 × 768 y 1920 × 1080, se recorrieron las cuatro pestañas, los gráficos, el consejo, las previsiones de ley, los cambios de asignación, los objetivos agregados, los trazados, los emplazamientos, las operaciones y los inventarios. Las 16 disposiciones del catálogo de Hacienda abrieron su ficha compartida en el recorrido a 1920 × 1080.

El refinamiento visual pasó 250 pruebas, TypeScript y la compilación. En Chrome se comprobaron a 1366 × 768 y 1920 × 1080 la alineación de las cinco modalidades, los seis estados de obra, el cambio de estado, las cotizaciones pequeñas y grandes y sus tooltips. Se trazaron autovías y líneas de alta velocidad, se movieron vértices y se comprobó la recuperación del borrador al cancelar la edición. Se validaron emplazamientos de aeropuertos y de ambos tipos de puerto, incluida la detección de puntos incompatibles. Los recorridos incluyeron aprobación, descarte, operación de un corredor existente y comprobaciones de Industria y Hacienda.

Dos ensayos de 30 cierres, con semillas 42 y 731, entregaron una ampliación de 45 km de carriles bici en las tres trayectorias probadas. La asignación ordinaria mantuvo el índice de servicio en el 100 %. El recorte simultáneo de todas las áreas al mínimo lo llevó al 86,8 % en el mes 3 y al 70 % en el mes 12, con una contribución de −1,4 pp al objetivo diario de popularidad en ese cierre. Al restaurar la asignación ordinaria en el mes 12, el índice llegó al 97,3 % en el mes 30 y la contribución política volvió a cero. El refuerzo conjunto alcanzó el 120,4 % de la referencia al final, con +0,5 pp de contribución política. Son trayectorias controladas de calibración.

### Conservación territorial y consulta nacional

La condición ordinaria sigue siendo la referencia de las regiones sin ajuste. D-164 unifica la consulta y el cierre nacional mediante la ponderación por kilómetros de las condiciones regionales; el servicio local conserva su propia condición. La previsión de gasto incorpora los refuerzos adicionales vigentes mediante el cálculo común de Hacienda. [Gestión territorial](mapa.md#seccion-gestion-territorial-conciliación-de-consultas-y-previsiones-d-164).
