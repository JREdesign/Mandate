# Acontecimientos e historia emergente

Las decisiones del Gobierno, la actividad de empresas y ministerios y los sucesos del mundo comparten el reloj y los datos de campaña. Un hallazgo modifica lo que puede hacerse en el territorio. El resultado depende de la respuesta, la demanda y los medios disponibles. [Decisión D-111](decisiones.md) · [Orden mensual](arquitectura.md#orden-mensual-desde-la-fase-7)

## Calendario y selección

[simulation.ts](../src/game/simulation.ts) conserva las tiradas diarias de actualidad nacional e internacional. Dentro de sus 26 y 28 resultados por cada cien, respectivamente, reserva los dos primeros nacionales y los tres primeros internacionales para examinar el [catálogo de sucesos](../src/game/exchange/events.ts). Si coinciden ambas propuestas tiene prioridad la nacional. Se acepta como máximo un suceso de este catálogo al día. La actualidad ordinaria y los anuncios generados por otras mecánicas mantienen sus propios cauces.

La campaña comienza con el registro vacío. La semilla, el escenario, la fecha y la clave de selección determinan la clase, la entidad entre las elegibles y la intensidad. Si faltan condiciones o no ha vencido el plazo de repetición, se descarta la propuesta. No se repite el sorteo hasta obtener un éxito. Las probabilidades y magnitudes son parámetros ficticios de equilibrio. Las ubicaciones, el estado de las instalaciones, las reservas y los socios proceden de la partida.

| Grupo | Mínimo entre repeticiones de la clase | Duración de las perturbaciones temporales |
| --- | --- | --- |
| Nuevo yacimiento | 48 meses | La reserva persiste hasta su explotación |
| Hallazgo arqueológico, llegada de personalidad, inundación, corte de suministro, crisis económica | 14 meses | Seis meses cuando corresponda |
| Demás clases | Cinco meses | Tres meses cuando corresponda |

Las dos primeras filas comparten además un intervalo de tres meses entre sucesos importantes. Las intensidades posibles son 0,36, 0,52, 0,65 y 0,82. La interrupción tiene intensidad 1. Los cambios materiales inmediatos se registran en su sistema propietario. El cierre mensual retira las perturbaciones cuya fecha final ya ha llegado antes de calcular sus efectos.

## Catálogo nacional

| Suceso | Condición y consecuencia |
| --- | --- |
| Yacimiento o revisión de reservas | Parte de un depósito conocido, geolocalizado, con reservas cuantificadas y remanente positivo, viabilidad mayor que 0,35 y ajeno a los descubrimientos generados. Añade el remanente multiplicado por 0,36 y por la intensidad, redondeado y con mínimo de una unidad. La revisión modifica la reserva estimada y la disponible. El hallazgo conserva el recurso y la región, desplaza la longitud 0,009 grados y utiliza el 85 % de la viabilidad. La posición es ilustrativa. El jugador debe promover una explotación para extraer. |
| Hallazgo arqueológico y rodaje internacional | El hallazgo suma seis puntos al patrimonio turístico persistente de la región hasta un máximo de 16. Añade también un estímulo temporal de cinco puntos por intensidad. El rodaje aporta doce por intensidad durante su vigencia. El atractivo se adapta en cierres sucesivos. |
| Avance científico | Las actividades de alta tecnología de la región reciben una mejora de productividad de 0,002 por intensidad durante el periodo activo. |
| Llegada de una personalidad | Crea una figura ficticia del deporte, el cine, la investigación, el ensayo o el empresariado con el motor de [identidades](personalidades.md#seccion-generacion-de-identidades), origen extranjero, residencia en el país y ficha en Sociedad. Su entrada tiene carácter informativo. |
| Avería o inundación | Requiere una instalación operativa. Se multiplica la condición por uno menos el 48 % de la intensidad. El funcionamiento posterior depende de la instalación. |
| Recuperación | Una instalación operativa por debajo de 0,78 recupera hasta 0,18 de condición, sin ampliar capacidad. |
| Ruta cultural | Mejora temporal del atractivo por la misma vía que el rodaje. |
| Muestra de cine y reconocimientos | Información cultural, académica y deportiva con referencias. Las distinciones empresariales requieren actividad, inversión y beneficios. No hay un premio automático en PIB o popularidad. |
| Accidente marítimo | Requiere un puerto operativo y afecta a la accesibilidad de mercancías de su región. Se puede consultar el puerto desde la noticia. |
| Incendio forestal | Reduce temporalmente el atractivo en trece puntos por intensidad antes del ajuste gradual. |
| Sequía o cosecha excepcional | La sequía afecta al agua y resta demanda agrícola. La cosecha exige actividad cerealista y mejora la demanda de la rama. Los coeficientes de demanda son −0,12 y +0,13 por intensidad. |

El perfil de [recursos](recursos-energia-medioambiente.md) combina el catálogo y los cambios de campaña por identificador, sin modificar los datos para las partidas posteriores. El hallazgo arqueológico permite que crezca la demanda con las plazas disponibles. Una obra de acceso o una ampliación de alojamiento pueden cambiar su aprovechamiento.

El cierre mensual puede iniciar una emergencia de Interior vinculada a un territorio. La semilla, el plazo desde la anterior y la cobertura operativa condicionan la aparición y los daños. La demografía y la economía reciben las consecuencias en su periodo. El expediente conserva su enlace en la crónica y puede habilitar una declaración extraordinaria si el marco constitucional y la gravedad lo permiten. [Emergencias](interior.md#seguridad-migración-y-capacidad-efectiva)

## Catálogo internacional

La interrupción selecciona un proveedor con compras observadas. Las demás clases sortean mercados extranjeros con población superior a tres millones en el escenario. Se enlaza el país y se emplean los mismos [agregados económicos](comercio-y-economia-mundial.md) que en un mes ordinario.

- Una **interrupción** suspende entregas, presiona la economía de origen y pone a prueba la oferta alternativa. Una **crisis** modifica perspectivas, empleo, precios y acceso a capital.
- Un **avance tecnológico**, las **nuevas reservas** o un **auge inversor** modifican tecnología y especialización, recursos o fondos disponibles según el caso.
- La **tensión energética** se transmite por precios. El **repunte de demanda** y las **restricciones comerciales** cambian las oportunidades de venta y la accesibilidad.
- El **reconocimiento de un destino** modifica su atractivo en el mercado de viajes.

Un país puede cambiar sin producir un efecto apreciable sobre el jugador. La exposición, los acuerdos, la sustitución física y la importancia del mercado determinan el alcance.

## Información, iniciativa y responsabilidad

Cada noticia registra fecha, ámbito, medio y referencias disponibles. El hecho se conoce al publicarse. El abastecimiento, los ingresos y los puestos afectados se pueden evaluar tras los cierres siguientes. Las iniciativas y las reuniones privadas conservan su visibilidad. El anuncio de una implantación y su apertura son hitos diferentes. [Empresas extranjeras](comercio-y-economia-mundial.md#seccion-inversion-extranjera) · [Presidencia y sociedad](presidencia-y-sociedad.md)

[signals.ts](../src/game/exchange/signals.ts) presenta observaciones al [registro de iniciativas](iniciativa-y-demandas.md). Economía puede advertir sobre la región con mayor presión turística desde 42 puntos. Exteriores examina suministros físicos distintos de la electricidad con dependencia superior al 47 % y concentración superior al 46 %, déficit superior al 3 % o sustitución en marcha. Ambas requieren dos observaciones y se someten a los límites y prioridades del registro. La dirección de una empresa puede solicitar una audiencia. El jugador puede consultar la causa, tramitar un acuerdo, actuar sobre la actividad o la infraestructura y responder a la dirección.

Las repercusiones públicas por presión turística o escasez tienen un intervalo de ocho meses por tema. Se exige saturación de al menos 58 puntos o escasez de al menos el 5 % en la señal prioritaria. El tamaño del efecto se limita a uno y se obtiene de la saturación dividida por cien o del déficit fraccional multiplicado por tres. La cola común programa atención y satisfacción sobre poder adquisitivo, publicidad temporal de 22 días y reacciones de organizaciones de 50 días. La afluencia puede beneficiar a las empresas a la vez que perjudica a consumidores. El origen, los enlaces y los modificadores permiten revisar el motivo. La publicación del suceso por sí sola no aplica una penalización general al Gobierno.

## Persistencia, verificación y límites

Se conservan los últimos 60 titulares del catálogo para las fichas, las fechas de repetición y las perturbaciones activas. La crónica, el patrimonio, las reservas y el directorio tienen su propia persistencia. El motor evalúa un candidato por tirada elegible y evita copiar un mapa o directorio diario. Las [pruebas](../src/game/exchange/exchange.test.ts) cubren elección reproducible, referencias, localizaciones válidas, persistencia, reservas, visitas, crisis y cortes. El [informe](fase-7.md) recoge las frecuencias observadas y distingue pruebas provocadas de campañas ordinarias.

Quedan para otras fases la geología detallada, la gestión de emergencias, la diplomacia avanzada y la memoria electoral. El catálogo inicial permite ampliar condiciones concretas sobre los sistemas disponibles sin crear calendarios paralelos.

## Variedad y memoria desde la Fase 7.1

En el exterior, la pérdida de un comprador actúa sobre un destino con ventas, la apertura de un canal impulsa demanda y el congreso científico es informativo. Se reutilizan las perturbaciones, el reloj y el registro de los últimos 60 sucesos. Las retiradas y fallecimientos siguen el proceso mensual de personal y sus relevos. Los titulares internacionales de referencia permanecen fuera de esas salidas ficticias. Los perfiles públicos simulados sin puesto también pueden generar una crónica. Las referencias sobreviven al cese.

La elección determinista considera los últimos 40 titulares y variantes de cada plantilla. Los informes de vacantes, opinión y escasez pueden incluir la magnitud observada. Se mantiene la tirada diaria. Los sucesos recurrentes aún pueden compartir formulaciones, especialmente tras décadas. [Medición](fase-7.1.md)

## Plazos y canales informativos

Las 24/48 horas de cobertura se miden con el reloj de campaña desde que el hecho es público, no desde una actuación reservada ni por tiempo real. Referencias de diseño (en horas simuladas): sentencia 0–3; escándalo, apertura de investigación, crisis grave, nombramiento/cese y nacionalización/privatización 0–6; movilización 0–12; empresa o reacción pública 2–24; economía 6–24; inauguración 0–24; otros 0–48. Los resultados electorales y parlamentarios se presentan de inmediato. Una noticia correctamente inmediata no se retrasa para ajustarla a una tabla. No se interpreta esta tabla como verificación exhaustiva de cobertura de todos los motores.

La revelación publica solo lo que se conoce: fecha exacta, periodo aproximado o fecha desconocida, y el grado de acreditación. Noticia, decisión, expediente y reacción conservan sus enlaces. Los mensajes privados mantienen la interlocución y las advertencias reservadas; los avisos se reservan para lo que justifica atención o pausa. La acumulación observada por Jorge (unos 35 mensajes privados en un tramo de prueba) queda para una revisión futura de frecuencia, prioridad y repetición, sin cambios de cuotas en esta entrega.

## Veracidad, trazabilidad y rumores

La revisión de [REV-UI-002 · Fase 3](revisiones/rev-ui-002-fase-3.md) detalla la cobertura de cada rama del catálogo y la actualidad ordinaria. Un suceso de otro país comunica sus agregados y puede identificar el producto o vínculo comercial nacional cuando sus flujos están registrados. Los antecedentes de una instalación, un procedimiento o un acuerdo se consultan en los despachos conservados de esa misma identidad.

De acuerdo con [D-211](decisiones.md#d-211) a [D-213](decisiones.md#d-213), toda noticia de la crónica procede exclusivamente de un hecho, actuación, declaración, reacción o situación registrada en la partida (`state.newsFeed`). Se mantienen intactas las reglas vigentes de generación, cobertura, revelación pública y publicación, bajo los siguientes criterios permanentes:

- **Una fuente, múltiples superficies de presentación:** una misma noticia registrada en `state.newsFeed` puede presentarse de forma complementaria en el **Carrusel de actualidad** superior (lectura ambiental durante la partida) y en **Crónica Nacional y Mundial** (portada, **Resto de la actualidad** y lectura completa) sin convertirse en acontecimientos independientes ni duplicar registros, prioridades ni efectos.
- **Acontecimiento frente a publicación:** un hecho ocurre en su sistema propietario y puede conocerse de inmediato, más tarde o permanecer reservado. La publicación informa de lo públicamente conocido, distingue fecha de publicación y fecha o periodo original cuando constan, y nunca genera ni duplica consecuencias por el mero hecho de mostrarse o consultarse.
- **Sin relleno artificial:** queda prohibido crear acontecimientos o despachos ficticios para completar portadas, columnas o el carrusel superior. La interfaz se adapta al número real de noticias registradas, muestra un estado neutro ante ausencia de despachos y conserva la cronología real sin ocultar noticias anteriores al cambiar de día. Si el carrusel repite visualmente entradas para mantener fluidez de desplazamiento con pocos despachos, toda repetición es exclusivamente de presentación y conserva el mismo identificador real.
- **Información confirmada frente a rumores:** los despachos marcados con `certainty === 'rumor'` conservan su carácter incierto y muestran advertencia explícita (`Sin confirmar` en el carrusel; `Información sin confirmar` / `Rumor sin confirmar` en portada, **Resto de la actualidad** y lectura completa), sin presentar posibilidades como hechos consumados ni revelar información oculta. La difusión de un rumor constituye un hecho distinto de la veracidad de su contenido; cualquier efecto futuro deberá registrarse en el motor correspondiente sin confundir especulación con confirmación. Los nuevos generadores, probabilidades, filtraciones, investigaciones o desmentidos automáticos de rumores permanecen fuera del alcance actual.
- **Referencias y protagonistas reales:** los enlaces y retratos se apoyan únicamente en identificadores y referencias explícitas del acontecimiento (`NewsReference`), preservando la identidad histórica de las personalidades aunque cambien de cargo o situación, sin asignar retratos por defecto ni coincidencias ambiguas de nombres.

