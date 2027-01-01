# Asuntos Exteriores y diplomacia

[D-219](decisiones.md#d-219) · [Simplificación D-220](decisiones.md#d-220) · [Presentación y navegación D-221](decisiones.md#d-221) · [Consulta económica y negociación D-222](decisiones.md#d-222) · [Hoja de ruta](roadmap.md#ministerio-de-asuntos-exteriores-y-diplomacia-d-219)

## Dirección de la política exterior

El Ministerio de Asuntos Exteriores usa el marco ministerial común. En **Resumen** se consulta al titular, la directriz, las relaciones destacadas, la red de representaciones, la plantilla y los acuerdos que requieren atención. Desde ahí se puede abrir el mapa diplomático, revisar la financiación o concertar una reunión.

**El ministro aconseja** muestra hasta tres recomendaciones. Puede señalar entregas incompletas, suministros con dependencia elevada que se pueden negociar, socios importantes con una relación deteriorada, alianzas que ya reúnen los requisitos o necesidades de mantenimiento acreditadas. Cada recomendación abre la ficha del producto, la relación bilateral, el expediente o la asignación vigente. [Producción y comercio](comercio-y-economia-mundial.md#producción-y-comercio)

**Diplomacia** permite distribuir el trabajo ordinario entre los países vecinos, los socios comerciales, los proveedores estratégicos, las relaciones deterioradas o los destinos donde interesa ampliar la presencia. También se puede mantener un reparto equilibrado. La directriz se conserva mes a mes. Los diplomáticos del Servicio Exterior reciben encargos individuales y la firma de acuerdos se tramita mediante la reunión y la negociación comunes.

D-220 retira las direcciones administrativas de sección y sus ajustes de competencia. La gestión del titular sigue influyendo en el trabajo ordinario. La cooperación cuenta según los acuerdos activos y el aporte consular depende de la capacidad instalada y de los medios con que funciona. Los ámbitos de trabajo y sus asignaciones siguen sirviendo para orientar el ministerio.

**Organizaciones internacionales** identifica un desarrollo futuro. El escenario conserva sus referencias de pertenencia. El juego distingue ese vínculo de los tratados bilaterales y de los compromisos de alianza heredados. La adhesión, la retirada, la financiación institucional y las decisiones multilaterales requieren un desarrollo propio.

## Relación bilateral, mapa y alianzas

`exchange.abroad[país].relation` es la relación que comparte el comercio con Exteriores, las fichas y la negociación. Su rango es 1–100 y se muestra redondeada al punto más cercano. El historial conserva hasta seis apuntes por país, con el trabajo ordinario agrupado por trimestre. Un registro compacto de hasta dos meses permite explicar los puntos efectivos del último mes completo por origen, cuando la partida dispone de ese registro.

| Relación | Lectura |
| --- | --- |
| 1–20 | Hostil |
| 21–40 | Tensa |
| 41–60 | Neutral |
| 61–80 | Cordial |
| 81–100 | Muy amistosa |

El azul del [mapa de relaciones diplomáticas](mapa.md#relaciones-diplomáticas) identifica un tratado de alianza vigente y prevalece sobre la puntuación. El país propio y los destinos sin datos tienen colores diferenciados. La ficha de cada país muestra la cifra y su contexto, la representación instalada y operativa, las misiones, los acuerdos y el acceso al gobernante y a la actuación disponible. Se puede volver a la ficha tras consultar su destino en el Ministerio.

En **Diplomacia**, el bloque bilateral reúne la identidad del país, la alianza si está vigente, la relación sobre 100, las sedes, la previsión mensual del trabajo ordinario, la orden rápida y las consultas del destino. El historial se abre desde el mismo bloque. En Exteriores, el nombre o la bandera abren la ficha nacional. Al cerrarla se retoma la consulta anterior y se conservan las selecciones y los borradores. Los resultados del buscador seleccionan países.

España parte con 31 aliados por el Tratado del Atlántico Norte. Son Albania, Alemania, Bélgica, Bulgaria, Canadá, Chequia, Croacia, Dinamarca, Eslovaquia, Eslovenia, Estonia, Estados Unidos, Finlandia, Francia, Grecia, Hungría, Islandia, Italia, Letonia, Lituania, Luxemburgo, Macedonia del Norte, Montenegro, Noruega, Países Bajos, Polonia, Portugal, Reino Unido, Rumanía, Suecia y Turquía. Los compromisos se derivan de la pertenencia registrada en el escenario con identificadores de tratado estables. El principio también conserva las relaciones de partidas anteriores al incorporar el mapa. [Países miembros de la OTAN](https://www.nato.int/en/about-us/organization/nato-member-countries)

Las relaciones de apertura son 68 con los aliados y 50 con los demás países. Para firmar una alianza nueva hacen falta 72 puntos, un mandato legal vigente y la aceptación del gobernante extranjero. Los tratados bilaterales duran de uno a diez años y liberalizan la cooperación política ordinaria. Pueden vencer, terminarse de mutuo acuerdo o denunciarse unilateralmente. La denuncia pública deteriora la relación y conserva los contratos separados. El país y las obligaciones sobreviven a los cambios de titular. Los compromisos atlánticos reservan cualquier cambio de pertenencia para el desarrollo institucional futuro.

**Acuerdos internacionales** lista los acuerdos particulares, incluidos los firmados con países de la OTAN. La pertenencia inicial al Tratado del Atlántico Norte se consulta para calcular los efectos y distinguir a los aliados en el mapa y en sus fichas. Sus entradas heredadas quedan fuera del listado de tratados particulares.

## Servicio exterior y misiones

El cuerpo profesional comparte plantillas, promociones y cierre de encargos mediante `src/game/professionalService.ts`. Es reutilizable por futuros cuerpos especializados. Las reglas de trabajo exterior viven en `src/game/diplomacy/`. El escenario empieza con 4.100 profesionales en servicio, incluidos tres enviados, más tres candidatos del propio cuerpo. La formación de personal nuevo requiere tiempo y financiación pagada. La selección de un enviado cambia el destino profesional de quien ya pertenece a la plantilla. La lista se repone como máximo una vez al año cuando quedan menos de dos candidatos válidos y hay plazas disponibles. Los nombres, las trayectorias y los relevos usan el registro común de personas.

| Legislación | Apertura | Consecuencia |
| --- | --- | --- |
| Plantilla autorizada del servicio exterior | 5.200 puestos | Limita las nuevas promociones. Las reducciones se absorben mediante vacantes y bajas ordinarias. |
| Plazas de diplomáticos del Servicio Exterior | 5 | Limita la incorporación de nuevos especialistas entre 1 y 12 plazas. |
| Formación del servicio exterior | Curso ordinario | Los planes abreviado, ordinario e intensivo requieren 3, 5 y 7 meses financiados. Admiten hasta 25, 38 y 53 aspirantes por mes antes de ajustar por gestión y pagos. |
| Facultades para firmar acuerdos | Mandato para acuerdos y alianzas | Permite firmar nuevas alianzas con consentimiento extranjero. |
| Arancel | Valor vigente en Hacienda | La consulta reutiliza la misma ley y las competencias comerciales que aplica Hacienda. |

La plantilla pierde en promedio un 0,24 % mensual por salidas ordinarias. La capacidad de contratación se ajusta por la efectividad del ministerio y por el menor de los pagos relativos de nómina y formación. **Consultar candidatos** abre una ventana propia y muestra las plazas libres. La entrevista revela la competencia en la ficha común y cuesta 18.000 USD de referencia. La búsqueda extraordinaria cuesta 135.000 USD de referencia y tarda al menos dos meses, hasta el primer cierre aplicable. Hacienda paga ambas actuaciones al encargarlas, con los precios vigentes. Se conserva un intervalo de doce meses entre búsquedas extraordinarias.

Cada diplomático conduce una misión a la vez. Puede acercar posiciones, reducir tensiones, promover exportaciones, facilitar suministros, atraer inversiones, preparar reuniones, supervisar acuerdos o ejercer presión cuando existe un motivo. Los plazos de referencia son 3, 6 o 12 meses. Un encargo en varios países reparte sus medios entre todos los destinos previstos. La ficha de la rejilla muestra el retrato, la relación personal y la disponibilidad o el destino y el objetivo de la misión. **Gestionar** abre la ventana de esa persona para consultar el avance y el historial, asignar, sustituir o cancelar una misión y pedirle una cita.

### Cómo se reparte el trabajo

El trabajo ordinario parte de `4,6 × √(plantilla cualificada / 4.100)`, con techo de 7,5 antes de aplicar financiación pagada y efectividad de gestión. Se distribuye por pesos relativos entre socios con un vínculo verificable. Los pesos consideran proximidad, comercio, representación, alianzas, cooperación y la directriz vigente. La receptividad depende de la estabilidad y las restricciones o interrupciones. La ganancia disminuye a medida que se consolida la relación. La referencia de consolidación empieza en 73 y aumenta con la presencia operativa, la alianza y la cooperación. Mantener un vínculo muy alto puede exigir atención sostenida.

**Medios del Servicio Exterior** muestra los profesionales en servicio frente a las plazas autorizadas, los que siguen en formación y si la plantilla cubre la dotación de referencia de las sedes. Los cuatro porcentajes recogen los pagos efectivos de nóminas, actividad ordinaria, formación y sedes. El balance indica cuántas relaciones mejoraron o empeoraron por el trabajo ordinario del último mes disponible. Los indicadores explican su procedencia y los enlaces llevan a las partidas correspondientes.

El trabajo útil de una misión depende de los pagos de misiones y nómina, la plantilla, la efectividad ministerial y la competencia del enviado. Su contribución individual se calcula mediante `0,44 + 0,56 × competencia / 100`. A partir de tres misiones simultáneas, los recursos de apoyo pierden rendimiento. Una misión especial añade trabajo donde existe un asunto sobre el que actuar. Las misiones comerciales mejoran el acceso a rutas existentes. La promoción de inversiones interviene en la selección de oportunidades con financiación y proyectos viables. Preparar una cita o supervisar un contrato puede mejorar la receptividad de la contraparte. Los efectos sobre rutas, inversión y preparación caducan.

## Presupuestos, instalaciones y capacidad operativa

| Partida | Destino de los pagos |
| --- | --- |
| Personal | Nómina recurrente de la plantilla. Referencia inicial de 5.800 USD mensuales por profesional y 2.500 USD adicionales por enviado, con el índice salarial común. |
| Servicio exterior | Recursos para la actividad ordinaria y la coordinación. |
| Embajadas y consulados | Funcionamiento y conservación. Referencias de 0,29 M USD mensuales por unidad de embajada y 0,13 M USD por unidad consular, antes de ajustes de precios, asignación y retirada. |
| Contratación y formación diplomática | Preparación de aspirantes y promociones. |
| Misiones y promoción exterior | Recursos de apoyo a las misiones activas y preparación ordinaria. |

Las cuatro asignaciones se ajustan mediante los controles comunes. Hacienda contabiliza obligaciones, pagos y atrasos. La capacidad efectiva toma los pagos del periodo y distingue asignación vigente de ejecución. Los compromisos de financiación de D-185 se pueden verificar en el cierre de la partida correspondiente. El mapa de servicios y la gestión territorial de D-163 corresponden a servicios nacionales regionalizables. Las obras y dotaciones de esta cartera se imputan a destinos extranjeros.

**Cuentas de Asuntos Exteriores**, en el Resumen, reúne el gasto registrado, los ingresos atribuidos y los pagos efectuados al contabilizar el gasto. Las obras forman parte del gasto y del importe pagado al registrarlo. El desglose muestra el reparto por partidas, los importes pendientes, la asignación ordinaria prevista y la evolución de los cierres. **Consultar en Hacienda** selecciona el gasto de Exteriores y permite volver al mismo desglose. [Financiación del servicio exterior](hacienda-publica.md#financiación-del-servicio-exterior)

La red inicial española cuenta con 91 embajadas y 28 consulados. Es una estimación jugable, basada en socios atlánticos, europeos y países relevantes para la economía y las relaciones exteriores del escenario. Cada destino puede tener 1 embajada y un número agregado de consulados. Los recuentos se muestran como cifras, por ejemplo, «1 embajada · 3 consulados». Una ampliación aumenta la capacidad de las sedes existentes. Abrir un consulado aumenta su número.

En **Construcción**, la selección del país muestra las sedes, su situación, su capacidad instalada y las obras en curso. Los botones de cada tipo de sede abren la estimación y la aprobación. Se puede estudiar una obra antes de obtener la autorización y solicitar la reunión correspondiente desde esa misma vista. Los expedientes de obras aprobadas reúnen el seguimiento y sus actuaciones en un apartado desplegable.

Se requiere una autorización de representación bilateral vigente y una relación de al menos 48 puntos durante la ejecución. El precio orientativo por unidad parte de 36 M USD para embajada y 12 M USD para representación consular, ajustados por el tamaño, el coste local y los precios de campaña. Una ampliación parte del 64 % del coste de obra nueva. Las referencias de plazo son 9 y 6 meses respectivamente, más dos meses por unidad adicional. La previsión usa el contratista receptor, el ritmo administrativo y la financiación disponible.

Las obras utilizan `ConstructionProject`, sus compromisos y las liquidaciones de Hacienda. Los contratistas de un destino comparten capacidad laboral. La obra se incorpora a la red cuando termina. El motor calcula la ejecución en el extranjero con los datos agregados del país receptor y conserva los balances de empleo, VAB, electricidad y materiales de las regiones españolas.

El rendimiento de la representación empieza en `1 − exp(−0,82 × unidades de embajada − 0,24 × unidades consulares)`, con ajuste por plantilla, mantenimiento pagado, estado físico y situación diplomática. Cada ampliación tiene un beneficio decreciente. Llamar a consultas reduce la actividad al 40 % de la que permiten los medios disponibles. La retirada suspende su contribución.

## Actuaciones, agenda y negociación

El selector **Actuación diplomática rápida** aparece junto a la relación bilateral. Muestra la consecuencia de la orden elegida o explica el motivo por el que está bloqueada. Las decisiones públicas y la convocatoria diplomática piden confirmación. Las felicitaciones requieren un relevo reciente y las declaraciones de apoyo parten de un acuerdo reciente. Las protestas, convocatorias, solicitudes de explicaciones y cambios de representación se rigen por sus condiciones y plazos de repetición. Las comunicaciones discretas se entregan por mensajes privados. Los embargos y aranceles conservan sus trámites comerciales.

**Alabanzas en la prensa** permite al Ejecutivo expresar públicamente su estima por otro país sin concertar una cita ni esperar un acontecimiento. Se comprueba el marco vigente para declaraciones públicas, se anticipa el cambio efectivo y, al confirmar, la Crónica publica el gesto. Parte de 1 punto antes del límite de 100. Cada elogio resta un tercio de ese máximo al emitirse y su peso disminuye linealmente a lo largo de los tres meses siguientes. La suma cuenta los elogios a todos los países. Si no hay elogios recientes, los tres primeros de un mismo día rinden 1, 0,67 y 0,33 puntos y agotan el efecto disponible ese día. Para elogiar de nuevo al mismo país deben pasar tres meses. Las fechas se guardan en el registro ordinario de actuaciones.

Las reuniones con gobernantes extranjeros pasan por la solicitud, disponibilidad, aceptación y reserva de D-217. Las conversaciones políticas incorporan relaciones bilaterales, cooperación económica, asuntos internacionales, diferencias y preparación de un acuerdo. El vínculo personal pertenece a la persona. Las relaciones y acuerdos entre Estados se consultan por país.

**Negociar un acuerdo**, al inicio de **Acuerdos internacionales**, permite elegir un país y solicitar una cita con su gobernante. El país se conserva en las citas iniciadas por este acceso, incluidas las alternativas de turno. Al acudir, la reunión abre **Negociaciones**. Si la cita se solicitó desde una ficha de producto, también conserva el sentido del intercambio y abre el contrato cuando sigue siendo viable.

En **Negociaciones**, el editor de D-185 presenta **Diplomacia** y **Acuerdo comercial**. Sus actuaciones pueden combinarse entre sí y con las condiciones personales admisibles. Se reserva una sola vez el tramo de 18 minutos para negociar y se conserva la disposición entre rondas. La contraparte responde según sus intereses, la relación bilateral, el trato personal y las condiciones concretas. Puede retirar una condición, modificar cantidad, precio o plazo, o proponer una actuación disponible. La validez se revisa antes de firmar.

El comercio preferente y las restricciones respetan las competencias constitucionales y el marco comercial europeo existente. Los contratos precisos son posibles cuando hay una ruta y actividad efectiva. Las contraprestaciones personales vinculadas a decisiones públicas usan las reglas y advertencias de D-185 a D-188. Los hechos reservados conservan su circuito de conocimiento y las denuncias respetan la jurisdicción que contempla el juego.

**Acuerdos internacionales** abre con todos los países y tipos de acuerdo. La lista muestra compromisos vigentes y pendientes de entrada en vigor. **Sanciones** abre una ventana propia junto a **Negociar un acuerdo**. En ella se tramitan y revisan los embargos y aranceles disponibles con la autoridad vigente. Consultar o presentar una medida usa el cauce de política comercial y prescinde de la agenda. [D-223](decisiones.md#d-223)

## Sanciones y asesoramiento

**Sanciones** separa las medidas propias en vigor o pendientes de las restricciones exteriores. Antes de presentar una medida, el último balance muestra las compras y ventas del ámbito elegido, el peso del socio comercial y, para un producto con datos suficientes, la dependencia nacional y la cuota del proveedor. La lectura señala otras rutas observadas y abre el mercado del producto. Esas compras registradas sirven para valorar la exposición. La capacidad de reemplazo sigue dependiendo de la oferta y la accesibilidad de las rutas.

La ventana aplica la misma comprobación al revisar y tramitar. El mercado único bloquea las medidas bilaterales correspondientes. Para un embargo exterior con respaldo europeo, las reglas vigentes permiten proceder con una relación inferior a 40, una estabilidad inferior a 48 o una restricción comercial registrada del socio. El arancel conjunto admite hasta el 15 %. Se explican también el requisito de autoridad ejecutiva, el cauce fiscal, las incompatibilidades y la fecha para volver a intentar una medida rechazada.

El resultado conserva las fechas, el cambio bilateral aplicado y las repercusiones públicas mientras se puedan consultar en la Crónica. El motivo del rechazo o la retirada se muestra tras la tramitación. El registro mensual conserva los expedientes cerrados mientras los necesiten las referencias o el plazo de reintento. El calendario publica el vencimiento de una medida propia o el final de una restricción exterior en una noticia con identificador estable. Ambas usan la Crónica ordinaria. [D-224](decisiones.md#d-224)

La fase que muestra el expediente corresponde al día actual. El balance toma el último día del mes de los intercambios. Si una medida entra en vigor el 1 de mayo, su primer balance es el de mayo, que se registra el 1 de junio. Si vence el 1 de mayo, abril conserva su efecto y mayo refleja la nueva situación. Las retiradas se reflejan al cerrar el mes con la medida ya retirada. La reacción diplomática conserva la fecha de la decisión. [Auditoría D-225](revisiones/README.md#resolucion-auditoria-d225)

El Resumen presenta la recomendación destacada en **Consejo del ministro**. **Consejo rápido** abre hasta cinco con sus cifras y accesos. Exteriores puede proponer un suministro a plazo, un proveedor alternativo, ventas en mercados observados, la revisión de entregas incompletas, una actuación diplomática o la preparación de una alianza. Para los contratos usa el sentido del intercambio y las comprobaciones del catálogo de D-185. Los botones abren la consulta o preparan la cita. El jugador confirma la actuación por el cauce habitual.

La bandeja puede recibir un aviso por revisión mensual. El motor distingue el producto, socio y cambios relevantes como la escasez o un incumplimiento más grave. Conserva las últimas 24 situaciones avisadas en el registro comercial y deja al menos 28 días entre avisos. Borrar un mensaje o dejar que caduque conserva su fecha de envío en ese registro. La selección usa información accesible de la campaña y es independiente de la competencia del titular. [Principio](principios-diseno.md#calidad-de-la-información-y-competencia-de-los-personajes)

## Contratos, ejecución y seguimiento

El contrato identifica comprador, proveedor, producto, dirección, cantidad mensual, precio de mercado o fijo, primer mes y duración. El plazo puede ir de 3 a 60 meses. Para recursos se utiliza la unidad física del balance. Para el comercio agregado se pactan millones de USD a precios de referencia y, si el precio es fijo, dólares por dólar de referencia. El precio firmado se expresa antes de portes y aranceles.

Las entregas compiten con otros contratos por la capacidad de cada ruta y por el volumen que la economía puede comprar o vender. Se reserva capacidad por orden de firma y se liquida sobre los flujos que realmente resultan del balance. El comercio ordinario cubre el resto. El mismo cálculo registra importaciones, exportaciones, coste y aranceles. La entrega refleja oferta, demanda, acceso y restricciones. Los contratos entre empresas se asientan en el comercio. Hacienda recibe únicamente sus efectos públicos efectivos, como el arancel aplicable, una sola vez.

El expediente común conserva condiciones originales, entregas, precio efectivo, incidencias, vencimiento y el vínculo con cualquier sustitución negociada. El titular puede solicitar una cita para revisar las condiciones desde el propio acuerdo. La fecha de vigencia del acuerdo sustitutivo determina desde cuándo termina el anterior. Los contratos de suministro heredados conservan el régimen comercial de la partida donde se firmaron.

La misma ficha se consulta desde Negociaciones, Exteriores y las fichas personales o nacionales. Identifica el sentido del comercio, el volumen mensual, el precio, la vigencia y los firmantes. La estimación supone que se entrega todo lo pactado. El último cierre muestra el volumen realmente entregado y su proporción. El detalle conserva las liquidaciones y señala las causas registradas de entregas incompletas.

El calendario comprueba oportunidades de iniciativa extranjera al cierre mensual. Puede generar una invitación privada por dificultades, vencimientos, restricciones recientes o una oportunidad de suministro preparada por un enviado. Respeta las citas existentes, un intervalo de tres meses entre iniciativas y de nueve meses por país. La oferta puede discutirse en la cita, con el trámite normal para confirmar los términos.

La Crónica informa sobre hechos públicos desde su fecha efectiva. El anuncio de una firma y las entregas son sucesos distintos. El motor de repercusiones puede recoger un incumplimiento importante o un resultado económico sostenido. En los contratos a precio fijo se compara la misma cantidad liquidada con el precio de mercado de esos meses. La respuesta pública sigue los canales de satisfacción, organizaciones y popularidad. Los respaldos de gobernantes extranjeros usan el mecanismo común, ajustado por el peso del socio comercial y la novedad de la declaración.

## Persistencia y verificación

El cierre mensual actualiza de forma determinista el cuerpo, misiones, red, contratos y resultados. El reloj ordinario y el acelerado pasan por el calendario común. Los balances mantienen hasta 24 cierres mensuales y 30 ejercicios cerrados. Cada contrato conserva hasta 24 entregas y el total de meses incompletos. Tras la liquidación mensual se retiran los expedientes cerrados que ya no sostienen referencias de la prensa, agenda, mensajes, repercusiones o negociaciones. Se conserva el antecedente inmediato de un acuerdo vigente o directamente referenciado y el plazo de espera de las medidas rechazadas. Las liquidaciones permanecen en los balances y las noticias siguen su conservación ordinaria. Las misiones cerradas se conservan 24 meses. Los tratados heredados se consultan por su identificador de escenario, con una única definición para la pertenencia.

Se compararon 144 cierres mensuales, equivalentes a 12 años de calendario, con las semillas 42, 137 y 742. Todas las ramas iniciaron la misma campaña. La rama activa priorizó suministros, financió servicio, formación y misiones, asignó un enviado a Argelia, contrató gas por 30 meses y amplió su embajada. El control técnico se ejecutó sobre `2603382`, el último commit publicado de D-185.

| Semilla | Relación al final, base / política ordinaria / política activa | Primer mes con 72 puntos | Entregas del contrato |
| --- | --- | --- | --- |
| 42 | 50 / 54,63 / 88,32 | 12 | 30 meses, 169,0 TWh de gas |
| 137 | 50 / 55,11 / 87,93 | 13 | 30 meses, 165,2 TWh de gas |
| 742 | 50 / 55,53 / 88,25 | 11 | 30 meses, 166,3 TWh de gas |

La plantilla final quedó entre 5.138 y 5.139 de los 5.200 puestos autorizados y las tres ampliaciones entregaron una unidad adicional. El guardado comprimido de la rama activa quedó entre 1,88 y 1,91 MB. Frente al control publicado, la diferencia por semilla estuvo entre −244 y +424 bytes en ese formato y entre +58 kB y +74 kB en JSON. En las dos últimas semillas, los cierres de las tres ramas se situaron alrededor de 62–64 ms por mes en esta máquina. La primera serie incluyó el calentamiento del proceso. La regresión de 30 años conservó 24 meses y 30 ejercicios y el límite de tamaño de la prueba original.

También se avanzó la campaña completa de enero de 2027 a enero de 2039 en cada uno de los dos modos de reloj, con las semillas 42 y 137. Cada recorrido atravesó dos elecciones y procesó 36 liquidaciones del contrato. La relación final con Argelia coincidió entre relojes para cada semilla, con 80,42 y 80,55 puntos respectivamente. La recarga conservó el estado exterior y la colección de acuerdos. Los cuatro guardados comprimidos ocuparon entre 1,949 y 1,954 MB.

### Pruebas y recorridos de escritorio

Pasaron 482 pruebas automatizadas y la comprobación de TypeScript. Las compilaciones pública e interna terminaron correctamente. La comprobación de los paquetes confirmó que Debug solo aparece en la edición interna. Vite mantiene el aviso por tamaño del paquete principal.

| Recorrido | Evidencia comprobada en Chrome a 1366 × 768 y 1920 × 1080 |
| --- | --- |
| Política exterior ordinaria | Consejo del titular, directriz de vecindad, refuerzo presupuestario y cambio bilateral tras tres cierres. |
| Enviado especial | Encargo a Argelia, progreso y aumento de la relación. Consulta de la misma relación en la ficha y en el mapa común. |
| Construcción diplomática | Aprobación, financiación y entrega de un consulado y una ampliación de embajada. El inventario añadió capacidad a la misma embajada. |
| Negociación comercial | Solicitud de cita desde el país, conversación bilateral, edición de cantidad, precio y plazo, contrapropuesta y acuerdo. Verificación de entregas en el expediente mensual. |
| Alianza | Preparación mediante misiones, firma del tratado, consulta en la ficha y en Acuerdos internacionales y denuncia con efecto en la relación. |
| Crisis diplomática | Restricción comercial iniciada con Debug, protesta desde Exteriores y consulta de la entrega incompleta y su cobertura. |
| Expansión del servicio exterior | Presentación y aprobación parlamentaria de la plantilla, financiación de la formación, incorporación y crecimiento efectivo durante los cierres. |
| Continuidad de campaña | Recarga con misiones, obra, autorización, alianza y contrato. Se conservaron los encargos, las obras y los expedientes en el guardado. |

Las campañas de prueba se prepararon con el motor ordinario para situar algunas citas y escenarios en la fecha adecuada. Los cierres de larga duración en el navegador se ejercitaron con las herramientas internas, que llaman al calendario común. Los diagnósticos y capturas locales de esta ejecución se guardaron bajo `tmp/exteriores-*`.

La simplificación D-220 se comprobó en Chromium a 1366 × 768 y 1920 × 1080. Se recorrieron las 17 carteras, se midió el anclaje del selector al buscar y seleccionar destinos y se verificaron los encargos, las entrevistas, la incorporación, la recarga, los acuerdos particulares y los permisos de obra. Las capturas de esta revisión se guardaron bajo `tmp/d220-*.jpg`. [Continuidad de la entrega](handoff.md#simplificación-ministerial-y-de-diplomacia-d-220)

El detalle económico extranjero permanece agregado. La cobertura de elección usa los mecanismos vigentes de opinión y repercusión, con resultados que pueden variar entre campañas. La calibración de este documento corresponde a escenarios controlados. La revisión creativa y jugable de Jorge sigue pendiente, incluida su revisión de D-185.
