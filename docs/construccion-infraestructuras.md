# Construcción e infraestructuras

Industria y Transporte comparten proyectos, tesorería y avance mensual. Los emplazamientos puntuales conservan su selector. Las explotaciones se vinculan a un yacimiento del catálogo. Las autovías y la alta velocidad usan edición continua de trazado y confirmación final. En Operaciones se puede ampliar, rehabilitar, modernizar, suspender, reactivar, clausurar y desmantelar una instalación. La autorización pública de la campaña es provisional. La propiedad y la contratación pública tendrán sus propios sistemas.

## Arquitectura

`src/game/construction.ts` registra los proyectos con identificadores de campaña, progreso, historial de estados y desembolsos. Distingue la obra de su entrega. Las instalaciones energéticas y extractivas se incorporan al perfil físico de la partida al terminar. Las ampliaciones conservan el identificador de la instalación y ajustan la capacidad. Los emplazamientos iniciales y nuevos participan en las mismas reglas de empleo, energía, extracción y emisiones. Se conservan el catálogo inicial y los balances históricos.

`src/game/transportInfrastructure.ts` contiene el inventario estratégico y sus parámetros. El guardado almacena las instalaciones nuevas y los cambios de las ya existentes. Cada corredor conserva sus coordenadas, sus puntos de acceso y el reparto aproximado del recorrido por unidades territoriales. `transportNetwork.ts` deriva el grafo de los corredores operativos. Existen grafos independientes para autovías y alta velocidad. Un vértice geométrico pertenece solo al corredor. Dos vías comparten acceso al referenciar el mismo nodo o al declarar un enlace al identificador de un corredor, segmento y fracción. El enlace divide la arista a efectos de recorrido y conserva la longitud y la identidad del corredor existente. [Mapa](mapa.md)

| Transporte inicial | Inventario de juego |
| --- | ---: |
| Autovías y autopistas | 9 corredores, 4.410,39 km de trazado simplificado |
| Alta velocidad | 7 corredores, 2.398,54 km de trazado simplificado |
| Puertos | 5 |
| Aeropuertos | 5 |

Los corredores representan una selección estratégica. Sus longitudes son las de las polilíneas del juego. Puertos y aeropuertos tienen límites de capacidad y utilización calibrada con el PIB regional y la población. Las cifras de operación son estimaciones configurables. [Red viaria de la DGT](https://mapamovilidad.dgt.es/) · [Adif Alta Velocidad](https://www.adifaltavelocidad.es/sobre-adif-av/declaracion-red) · [Puertos del Estado](https://www.puertos.es/datos/estadisticas/anuales) · [Aena](https://www.aena.es/es/pasajeros/nuestros-aeropuertos.html)

Las obras disponibles en Industria son parques eólicos y fotovoltaicos, centrales de ciclo combinado e hidroeléctricas, minas y canteras. El litio de Valdeflórez y la caliza de Morata tienen existencias ficticias de 650.000 y 4.000.000 t para ensayar nuevas explotaciones. La mineralización y las referencias territoriales proceden del inventario físico y de la documentación geológica. [Inventario](recursos-energia-medioambiente.md) · [Memoria de El Alto](https://www.comunidad.madrid/transparencia/sites/default/files/regulation/documents/memoria_tecnica_proyecto_explotacion_el_alto_2021.pdf#page=26)

## Cierre mensual

La Fase 6 reserva la inversión de empresas sobre las cuadrillas que quedan después de la planificación de obras. Las obras físicas de empresas usan el mismo motor y pueden registrar un financiador empresarial o una beneficiaria bajo control público. Los costes se liquidan contra la caja de quien financia y los libros empresariales registran la inversión. El inventario de obras públicas reúne los proyectos financiados por el Tesoro. [Empresas](empresas.md#inversión-financiación-e-instrumentos)

1. Por orden de aprobación se reserva tesorería o caja del promotor y personal regional por cualificación. Los kilómetros dentro de cada región reparten volumen, cuadrillas, insumos y coste. Una obra suspendida libera recursos y conserva lo ejecutado.
2. El frente calcula su avance máximo con trabajo pendiente, perfil más escaso, equipo y gestión ministerial o empresarial. La financiación limita la suma reservada y los insumos entregados limitan el avance efectivo. Una vacante ministerial mantiene el 50 % de eficacia.
3. Las órdenes reservadas entran en la previsión física. Tras el consumo de instalaciones y hogares, las obras pueden usar el excedente y competir por una parte de los insumos solicitados por otros sectores. La cuota en disputa es la proporción de las órdenes de obra sobre la demanda conjunta, con un máximo provisional del 12 %. Cada frente se liquida con el mínimo de cobertura entre sus insumos. Las entregas se consumen una vez y el remanente pasa a los demás usos. El gasto sigue el trabajo ejecutado. Se registran los insumos solicitados y consumidos, el avance y el pago del mes.
4. El plazo conjunto se calcula a partir del frente con mayor duración restante y se actualiza al cierre. Ante una paralización, la interfaz informa de la falta de una estimación fiable. La instalación resultante entra en los siguientes balances y la crónica registra la entrega. La clausura afecta al estado operativo y el desmantelamiento retira la instalación activa al terminar.

### Parámetros de plazo y coste

Para un corredor de longitud geodésica `L` en kilómetros, la obra base a 80 km usa 32 meses y 430 trabajadores en autovía o 52 meses y 560 trabajadores en alta velocidad. El volumen en personas-mes escala por `L / 80`, la fracción correspondiente a la actuación y un factor de complejidad de hasta 1,18 por longitud adicional respecto a la distancia directa. La cuadrilla nominal escala con `√(L / 80)`, limitada entre 0,42 y 3 cuadrillas de referencia. Los meses base son el volumen dividido por la cuadrilla, redondeados hacia arriba, con dos meses como mínimo. Los costes de referencia por kilómetro son 8 y 19 millones USD respectivamente, multiplicados por la fracción y la complejidad. Son parámetros de juego.

Por cada mil millones USD de trabajo lineal se requieren 1.050.000 t de áridos, 16.000 t de derivados, 1.100 t de cobre y 27.000 MWh. La obra puntual usa otros coeficientes en el mismo módulo. La evaluación previa usa el último balance como indicio de cobertura y presenta plazo base, estimación bajo las condiciones actuales, cuadrilla, reservas necesarias, coste y cobertura conjunta de tesorería con los pagos de obras activas.

## Capacidad constructiva y frentes

El inventario ministerial distingue instalaciones entregadas y unidades aprobadas pendientes de entrega, incluidas las suspendidas. Una ficha de proyecto presenta coste aprobado, gasto registrado, avance físico y fecha prevista cuando el registro la puede estimar. Desde un refuerzo regional se puede evaluar la ampliación con la región ya seleccionada y regresar al mismo servicio para seguir su necesidad y financiación. [Interfaz ministerial](interfaz.md#actuación-territorial)

La [asignación mensual](../src/game/constructionWork.ts) deriva la plantilla del empleo efectivo del sector. Un índice de equipo aproxima la maquinaria con capacidad instalada, productividad y cobertura de suministros. Su intervalo de simulación es 0,45 a 1,65. La parte movilizable varía entre el 12 y el 54 % según equipo, holgura, pedidos e inversión reciente. No se crea empleo por aprobar una obra. Formación, movilidad y contratación cambian la oferta laboral en los cierres posteriores. La cartera financiada eleva demanda y capacidad deseada, y los constructores con beneficios pueden reinvertir una fracción mayor. [Empleo y cualificación](economia-territorial.md#población-y-trabajo)

Un frente por región conserva peso, personas-mes necesarias, ejecución, cobertura de plantilla e insumos, ritmo, gasto y limitación. El avance total es la media ponderada. La inversión se registra por el incremento de gasto territorial. Un corte local puede detener un frente sin impedir trabajar en los demás. Cuando todos los tramos pendientes pierden el control territorial se suspende la obra. El activo completo solo entra en servicio tras terminar todos los frentes. Las actuaciones sobre activos en uso respetan el estado previo hasta la entrega.

La estimación preliminar usa el último balance como indicio y evita un plazo si los fondos públicos no cubren la cartera. En ejecución, cada frente combina el ritmo anterior (55 %) con el último avance (45 %). Un frente detenido deja sin plazo fiable al conjunto. Se muestra mes y año estimados y fecha real al completar. Los cambios de estado de proyectos y servicios generan cobertura enlazada y una evaluación diferida, con control de repetición por entidad, estado y mes. [Estado de B](roadmap.md#b-capacidad-constructiva)

## Conectividad y utilidad

Se busca el camino estratégico más rápido entre cada par de nodos de acceso, ponderando velocidad y capacidad por nivel y conservación. El ahorro se estima frente al tiempo por la red ordinaria agregada, con una penalización de acceso por modalidad. Cada par aporta una vez por modo. La demanda combina masas de origen y destino, disminuye con distancia, y se pondera por ahorro y capacidad efectiva. Las masas usan las proporciones municipales del padrón sobre el total regional, la actividad atribuida y el peso de visitantes. Las terminales añaden demanda según su uso y las instalaciones industriales según su función; no incorporan población ni PIB propio al balance. Los totales de acceso territorial se limitan con rendimientos decrecientes mediante `1 − exp(−aporte / 2,4)`.

La autovía aporta acceso de pasajeros y mercancías. La alta velocidad aporta acceso de pasajeros. Los cambios se aplican como diferencia respecto a la red inicial usando las mismas cuentas regionales en ambas comparaciones. El acceso de carga influye en la actividad agraria e industrial y el de pasajeros en los servicios y la atracción territorial. El uso de materiales efectivamente entregados alimenta los impulsos de obra en la economía existente. Así se preserva el PIB de partida y el efecto empieza después de la puesta en servicio. Las cifras de viajes y toneladas que aparecen al evaluar un proyecto son equivalencias de demanda del modelo. [Economía territorial](economia-territorial.md) · [Recomendaciones](iniciativa-y-demandas.md)

## Crónica y reacción social

La crónica distingue el presupuesto previsto de los pagos acumulados y el avance registrado. Se puede consultar el expediente de obra y, cuando ya existe, la instalación entregada. Los antecedentes enlazan los despachos conservados de la misma obra. [Revisión de prensa](revisiones/rev-ui-002-fase-3.md)

Al aprobar una obra, un medio del escenario publica el despacho con presupuesto y territorio. La crónica enlaza al proyecto en su ministerio, a sus regiones y a la instalación cuando existe. Registra también el inicio de los trabajos de escala relevante, la detección de un retraso sostenido y la finalización. El aviso de retraso comparte la definición de los informes ministeriales y se emite una vez por episodio.

La aprobación, un retraso sostenido y la entrega activan repercusiones entre 24 y 72 horas de juego. El despacho recoge los cambios de preocupación, satisfacción y popularidad al resolverse. El cálculo usa el tipo de obra, demanda y abastecimiento cuando hay un balance, actividad movilizada, presión ambiental prevista y coste relativo a la tesorería. La aprobación usa expectativas, y una entrega puede afianzar o cambiar el efecto. Sindicatos, patronales y asociaciones valoran los factores según sus intereses. Se muestran hasta dos posturas de cada signo y sus motivos. Su contribución dura 30 días de juego, se actualiza ante otro hito de la misma obra para el colectivo y se acota junto a las demás reacciones. La ventana ordinaria de la crónica sigue siendo de tres meses. Los coeficientes representan la simulación. [Repercusiones y opinión](presidencia-y-sociedad.md#gestión-y-opinión-pública) · [Iniciativas](iniciativa-y-demandas.md)

## Interfaz y límites

Construcción presenta primero las infraestructuras estratégicas localizadas, después las dotaciones agregadas y al final el seguimiento. Industria mantiene su acceso a **Operaciones** y Transporte las ofrece dentro del seguimiento. Las dotaciones se consultan por objetivo e inventario territorial y las obras disponen de expediente con estado, avance físico, coste aprobado, pagos y calendario, con detalle por frente y abastecimiento. **Indicadores → Obras públicas** agrupa los proyectos de todas las carteras, con filtros, estado, progreso, gasto, fechas y enlaces a expedientes y cobertura. Las fichas de infraestructura permiten localizar la entidad y abrir sus operaciones. Las fichas regionales incluyen terminales, trazados, redes ordinarias, instalaciones localizadas de energía y gran industria y obras abiertas. Los inventarios conservan un corte anual. [D-227](decisiones.md#d-227)

Durante la edición se puede desplazar y acercar el mapa. La línea provisional muestra el siguiente tramo y señala errores y enlaces. El ajuste visual toma el zoom en cuenta y conserva la referencia del nodo. Se pueden deshacer, mover y quitar puntos. **Revisar trazado** abre de nuevo la evaluación estratégica con el trazado resultante. Esc o **Cancelar edición** restauran el trazado previo a esa edición. **Descartar borrador** borra la selección de la evaluación. Al elegir un emplazamiento, el punto y la capacidad se conservan en el borrador hasta confirmarlo o descartarlo.

Se muestrea toda la línea geodésica con celdas de hasta 1,2 km. El atlas provincial permite comprobar el control y estimar el reparto del trabajo. Para la consulta territorial, los trazados anteriores sin un reparto guardado se muestrean al consultar el atlas y conservan sus vértices. El modelo de validación tolera pequeños huecos e introduce un margen portuario en su extremo. Rechaza tramos de menos de un metro, cruces ilícitos detectados en el recorrido, duplicaciones y retrocesos. Los grandes puentes, túneles, relieve, urbanismo y espacios protegidos están pendientes. Los antiguos trazados de campaña conservan geometría y progreso. Los vértices antiguos sin referencia explícita no habilitan acceso por proximidad. Las vías y ferrocarriles ordinarios se representan con la alternativa agregada de cada modo.

La conservación afecta al servicio y la rehabilitación la recupera. El presupuesto de mantenimiento de Transporte modula gradualmente la calidad de la red. El inventario entregado incrementa la necesidad de conservación a partir del periodo siguiente. Los materiales y combustibles de la obra tienen huella en el balance físico. El consumo operativo de transporte forma parte de sus actividades existentes. La conservación periódica por activo, la ocupación de suelo y la logística detallada siguen pendientes. [Transporte](transporte.md#construcción-e-inventario)

### Patrón visual de evaluación

`ConstructionAssessment` recibe la evaluación de `evaluateConstruction` y los nombres territoriales de la campaña. Las ventanas colocan sus controles propios antes de la evaluación y gestionan la autorización y el descarte fuera del componente. El patrón disponible en Transporte reúne:

- Inversión inicial, plazo de referencia, duración estimada y fecha prevista. Los importes inferiores a 0,1 millones se muestran en USD para conservar su sentido.
- Personas-mes totales y cuadrillas disponibles y necesarias por cualificación. Los materiales y la electricidad de ejecución muestran cantidad total y unidad.
- Capacidad de gestión, cobertura de tesorería y previsiones de insumos. La evaluación expone las coberturas de material y electricidad del mismo balance y aplica su mínimo al ritmo, tal como en el cálculo común. Las previsiones cambian con el balance y la ejecución efectiva depende de las entregas.
- Conexiones del corredor y reparto territorial, si están disponibles. Los costes anuales de conservación y operación se muestran por separado cuando el motor los estima.

Las carteras futuras pueden aportar su propio control y reutilizar el mismo patrón cuando dispongan de una evaluación del motor. El detalle de Industria permanece en la consulta compacta.

### Infraestructuras de Interior

Las comisarías, parques de bomberos y centros 112 se encargan por objetivos de dotación con el mismo evaluador de obras agregadas que Transporte. El reparto usa la cobertura de cada territorio, la necesidad y los proyectos ya activos. La entrega actualiza el inventario de la región y aporta capacidad al cierre ordinario de Interior. El seguimiento y los desembolsos usan las obras públicas y Hacienda. [Interior](interior.md#seguridad-migración-y-capacidad-efectiva)

### Ámbito de las obras agregadas

Economía comparte el objetivo nacional o regional para nueve dotaciones. Los seis complejos estratégicos se localizan en el mapa y utilizan los compromisos, frentes, pagos y entregas comunes. Los complejos tienen marcador por emplazamiento. Las dotaciones y los complejos aportan capacidad de apoyo a actividades económicas, según su mantenimiento y el uso de los servicios financiados. [Guía](economia.md#instalaciones)

La evaluación de Transporte, Interior y Justicia empieza en modo nacional. Se puede seleccionar una región compatible si se quiere encargar allí toda la ampliación; las cantidades regionales siguen formando parte de las metas nacionales. El reparto automático pondera necesidades, obra pendiente y prioridades según el recurso. Los costes, frentes, desembolsos y entrega usan el motor compartido en ambos ámbitos. [Gestión territorial](mapa.md#seccion-gestion-territorial-qué-puede-hacer-el-jugador)

## Compromisos y pagos

La autorización pública registra el coste por frente como compromiso. En cada cierre [Hacienda](hacienda-publica.md) contabiliza el avance financiado y su destino territorial. La suspensión conserva la obligación y la cancelación libera el resto sin reembolsar obra entregada. El plan de trabajo protege caja para atrasos y necesidades recientes antes de reservar recursos. Las obras con promotor empresarial se pagan desde la empresa.

Los indicadores de infraestructura conservan treinta ejercicios cerrados. El expediente de cada obra, sus frentes, su estado y las instalaciones entregadas permanecen vinculados aunque su año de construcción salga de la serie. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

## Comprobaciones

En la Fase 4.1 la prueba fotovoltaica de 50 MW terminó el 1 de enero de 2029, con 45 millones USD pagados y 4.524,84 MWh en el primer cierre operativo. La cantera redujo la reserva explotable al producir. La tesorería a cero detuvo el gasto y el avance. Se verificó el reparto de cobre y áridos entre proyectos, el mayor acceso tras abrir Zaragoza–Huesca y la reducción de acceso tras suspender la A-5. [Construcción](../src/game/construction.test.ts) · [Topología de transporte](../src/game/transportNetwork.test.ts)

En navegador se trazaron Zaragoza–Huesca (67,1 km) y Toledo–Ciudad Real (103,6 km), cada una con dos vértices intermedios. Se comprobó el zoom y el arrastre durante la edición, deshacer un vértice, mover otro, cancelar con Escape y recuperar las dos obras tras avanzar y cargar la campaña. Se abrió la evaluación del corredor Guadalajara–Madrid desde el mensaje privado y se conservó el seguimiento tras descartar su borrador.

En un ensayo de 240 cierres mensuales con semilla 42, la autovía Zaragoza–Huesca quedó operativa el 1 de febrero de 2030 y la alta velocidad Murcia–Almería, que atraviesa dos regiones, el 1 de noviembre de 2035. El abastecimiento limitó el ritmo ferroviario durante el ensayo. Se conservaron 20 cortes anuales. El estado final ocupó 2.334.100 bytes en JSON UTF-8 y el ensayo de cierres duró alrededor de 21 segundos con otras verificaciones en ejecución.

## Archivos de la fase

- `construction.ts`, `constructionWork.ts`, `transportInfrastructure.ts`, `transportGeography.ts` y `transportNetwork.ts` comparten la evaluación, las reglas de ejecución, el catálogo, la validación y la topología.
- `economy/model.ts`, `resources/model.ts` y `legislation.ts` integran el cierre y sus efectos. `simulation.ts` y `initiatives.ts` revisan los resultados al cambiar de mes.
- `ConstructionPanel.tsx`, `TransportWorks.tsx`, `TransportConstruction.tsx`, `TransportOperations.tsx`, `routeEditing.ts` y `WorldMap.tsx` componen la planificación y el mapa. `ConstructionAssessment.tsx` presenta la evaluación compartida y `ConstructionProjects.tsx` muestra los expedientes.

## Obras de representación en el extranjero

El motor común utiliza un frente de ejecución exterior por obra. El contratista receptor comparte su capacidad con otras obras en ese país. Hacienda asume la financiación pública y el mantenimiento ordinario de las sedes entregadas. Sus pagos y recursos quedan fuera de los balances de empleo, materiales y VAB de las regiones españolas. [Infraestructura de Exteriores](asuntos-exteriores.md#presupuestos-instalaciones-y-capacidad-operativa)
