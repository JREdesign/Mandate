# Presidencia y simulación social

## Identidades, afiliaciones y crónica

Las altas y los relevos de personas ficticias, incluidas las direcciones empresariales y las representaciones sindicales, usan el [motor de identidades](personalidades.md#seccion-generacion-de-identidades). El país orienta la elección de un repertorio lingüístico. El origen del nombre es independiente de la ideología, la religión, las aptitudes y las relaciones. Los nombres de escenario y los guardados se conservan.

En las nuevas campañas españolas el padre comparte el apellido de la presidencia y la hermana recibe los primeros apellidos del padre y la madre. Los apellidos compuestos se transmiten juntos. Dos familiares homónimos conservan sus propios identificadores. El directorio, la agenda y la crónica siguen enlazando a cada persona por su identificador.

Cada personalidad mantiene su identificador al cambiar de cargo, partido u organización. El cargo activo tiene su propio identificador y puede conservar una referencia al anterior. La afiliación política, las organizaciones, la profesión y el país se registran en campos independientes. Los partidos y organizaciones pueden indicar una imagen de logotipo. El retrato muestra hasta dos distintivos según las afiliaciones registradas.

La crónica conserva el texto, el teletipo y las referencias internas de cada noticia. Al ampliar un despacho, los nombres y siglas de las entidades referenciadas se convierten en enlaces a las fichas del juego. Las fichas históricas siguen disponibles mientras haya referencias. Los rumores se identifican en la crónica.

## Instituciones y organizaciones

La dirección de una empresa destacada usa la identidad, el retrato y la agenda de las personalidades. Su distintivo enlaza con la empresa y las vacantes públicas usan el selector común. Los sindicatos sectoriales se incorporan al directorio y a las consultas de organizaciones con un representante, sus intereses y su propio historial. [Empresas](empresas.md#sindicatos-iniciativa-y-repercusión)

Las jefaturas del Estado y del Gobierno referencian personalidades del mismo directorio. La ficha muestra el cargo vigente, la interinidad cuando procede y la condición de anterior titular. Un cambio constitucional puede abrir una vacante o requerir una transición y conserva a la persona, su afiliación y la fecha de los mandatos. Los partidos valoran las reformas según sus posiciones institucionales, económicas, sociales y territoriales, con margen para compromisos personales.

La barra de campaña, Presidencia y la ficha del titular muestran el retrato y el nombre de la misma personalidad del jugador. Su consulta muestra «Este es tu personaje actual». El retrato de cualquier interlocutor abre la ficha común desde el directorio, su cargo o una reunión. [Personalidades](personalidades.md)

La situación jurídica de partidos, asociaciones, patronales, sindicatos, religiones y sectas se consulta en el marco constitucional. Las personas, las afiliaciones, las creencias y los intereses se conservan al restringir la actuación pública. Los partidos prohibidos conservan sus siglas, logotipos, posiciones, relaciones, simpatizantes, personalidades e historial. El distintivo de prohibición se muestra en el partido y en los retratos afiliados, y desaparece al recuperar el reconocimiento. Los representantes conservan sus escaños hasta una renovación válida de la cámara. Un afiliado retirado conserva su ficha y su trayectoria.

Una fase específica podrá representar pérdida de afiliación e influencia, disolución o desaparición como organización activa, apoyo social persistente, continuidad clandestina, resistencia política no violenta, radicalización y conflictos internos. Ilegalización, clandestinidad, orientación radical, recurso a la violencia y designación jurídica vinculada al terrorismo son condiciones distintas. Su evolución dependerá de cada circunstancia. Las personas conservarán su identidad y trayectoria si la organización deja de estar activa. Los sucesos se tratarán a escala abstracta, con efectos humanos, sociales, políticos, económicos y de seguridad. [Constitución](constitucion.md#organizaciones-libertades-y-repercusiones)

## Una valoración por entidad

El apoyo de una organización se calcula una sola vez. Su ficha, su representante, Sociedad y las reuniones consultan la misma valoración de 0 a 100 y los mismos factores. Intervienen los intereses de la entidad, las decisiones vigentes, la economía, la corrupción percibida, sus reacciones y acuerdos y el trato personal con su titular. La contribución del titular puede sumar o restar hasta 30 puntos. Se deriva de las experiencias y la confianza entre las dos personas. La influencia nacional depende del alcance de cada organización y pasa por los mecanismos ordinarios de opinión. El respaldo de los colectivos mantiene su peso del 35 % en el objetivo de popularidad. La valoración común alimenta también la receptividad, el malestar en los asuntos de interés y la posibilidad de movilización según sus reglas vigentes.

La valoración de un partido incluye una contribución de hasta ±10 puntos por el vínculo con quien dirige su grupo parlamentario. La valoración influye en la interlocución y la disposición a negociar. La posición sobre una medida, la compatibilidad de pactos y la votación conservan sus propios factores políticos y los compromisos efectivamente acordados. Las empresas destacadas y los acreedores con un puesto de representación guardan sus modificaciones por entidad. Los familiares, ministros, asesores y personalidades judiciales que actúan a título propio conservan una valoración personal.

El cargo determina a qué identidad se atribuye una actuación. Un relevo conserva los factores propios de la entidad, sus acuerdos y su disponibilidad. La persona saliente mantiene sus vínculos y el nuevo titular aporta su propia influencia sobre la valoración común. [D-179](decisiones.md#d-179) · [Fórmula de D-217](personalidades.md#del-vínculo-personal-a-la-influencia-institucional)

## Agenda y comunicaciones

La agenda comparte el estado y el reloj de las elecciones y los plenos, y se presenta como una agenda de mano en doble página semanal ([D-210](decisiones.md#d-210)). Reserva dos turnos presidenciales diarios, a las 09:00 y a las 16:00. Las solicitudes nuevas parten de **Reunión pública**. Se puede elegir **Reunión discreta** cuando proceda. Las visitas penitenciarias mantienen la modalidad discreta. Las reprogramaciones, las contrapropuestas y las convocatorias extraordinarias parten de la visibilidad existente. Una contrapropuesta reserva el turno cuando el jugador la acepta. Al confirmar una reprogramación se libera el turno anterior. El aviso que pausa el reloj consulta el cargo vigente del interlocutor, incluso si ha cambiado desde la reserva. [D-220](decisiones.md#d-220)

El mismo directorio de Personalidades selecciona interlocutores y candidatos para las vacantes. Los acontecimientos del mundo y los recordatorios se muestran en los días correspondientes de la semana.

Debajo del domingo, el bloque **Notas de la semana** permite al jugador escribir anotaciones personales libres y, opcionalmente, programar un aviso en un día de esa semana. Estas notas son recordatorios estrictamente personales sin efectos sobre la simulación y son independientes de **Compromisos**. Su aviso reutiliza `state.agenda`, `advanceCalendar`, `dueEventsToday` y el aviso común de agenda (`DueAgendaNotice`), que permite abrir la semana de la nota, marcarla como realizada o posponer su aviso a una fecha futura. Marcar una nota como realizada o eliminarla cancela su aviso pendiente o vencido, y las notas persisten al cambiar de semana y al guardar o cargar la partida.

Las citas requieren un interlocutor distinto del personaje del jugador. Al recuperar una partida de prueba, las citas previas con el propio personaje que sigan abiertas pasan a canceladas y liberan su turno.

El reloj se pausa en el turno confirmado y muestra la cita, la hora, la duración pactada y el botón para iniciarla. La X permite continuar la misma reunión desde ese aviso o desde Agenda. **Terminar reunión** cierra la cita y consume la reserva completa en el reloj común. La agenda permite leer después el diálogo y la valoración conservados. Las reuniones públicas relevantes pueden generar cobertura. Las discretas aplican una probabilidad de filtración a partir de la exposición del interlocutor, su integridad y los asuntos tratados. También pueden circular rumores sobre una cita cancelada.

Las citas con representantes de acreedores agrupan las **Operaciones financieras** en Conversación. La competencia sigue al puesto de representación. Cada acuerdo se comprueba y confirma en la cita activa y se registra como intervención del encuentro. El ajuste de los tipos usa la relación con el acreedor que muestra la ficha. La operación formalizada conserva la comunicación prevista en Hacienda. [Negociación financiera](hacienda-publica.md#consulta-y-negociación)

Conversación reúne las actuaciones sociales y profesionales. Una convocatoria extraordinaria permite consultar el parte de su asunto. Las solicitudes de apoyo, afiliación, desconvocatoria y renegociación de compromisos entran en **Negociaciones**. Una oferta recibida por iniciativa ordinaria se abre en el mismo editor y conserva sus condiciones y su origen. El expediente o el cierre presupuestario verifica el resultado. Una declaración pública registra la posición del actor y el pleno resuelve los votos. [Personalidades](personalidades.md#reuniones-y-auditoría-de-actuaciones) · [Negociaciones](propuestas-y-negociacion.md)

**Directriz de diseño acordada:** todas las personalidades comparten ficha, agenda y reunión. Las actuaciones específicas dependen del cargo, las competencias, los intereses y la situación de cada interlocutor. La iniciativa puede proceder de ambas partes. Las familias ya disponibles incluyen financiación y los asuntos de Interior. [Iniciativas](iniciativa-y-demandas.md) · [Cuaderno, sección 25](mandate-brainstorming-poder-territorio-identidad.md#25-interacciones-según-el-interlocutor-y-financiación)

La bandeja privada agrupa avisos de Jefatura de Gabinete y de otros interlocutores registrados. Los informes utilizan datos de leyes, cargos, opinión, pactos y agenda, y las alertas comparan magnitudes relevantes. Aceptar una propuesta de reunión la registra en la agenda. La papelera retira cada mensaje de la bandeja y de los pendientes, y el borrado se guarda con la partida. El motor conserva el registro hasta la limpieza ordinaria para espaciar los informes. Las citas aceptadas siguen en la agenda.

Negociaciones permite ofrecer la Jefatura de Gabinete con o sin titular. El relevo solo se formaliza al aceptar y conserva ambas trayectorias. Los nuevos avisos salen del titular vigente y, si el cargo está vacante, Presidencia mantiene los informes esenciales.

Justicia incorpora tres interlocutores institucionales mediante los cargos y la generación de identidades existentes. Cada persona usa la ficha y las citas comunes. El estado del trámite y el pago efectivo de servicios fundamentan las revisiones y los compromisos. [Interlocución de Justicia](justicia.md#interlocución-iniciativa-y-repercusión)

La disponibilidad se fija al cerrar la cita y se guarda en el mismo registro de agenda. Familiares, allegados, ministros y gabinete esperan 1–3 días. Los interlocutores nacionales de entidades, la esfera judicial y los dirigentes políticos esperan 15–20. Los dirigentes extranjeros esperan 30–40. El jugador puede reservar por adelantado a partir del primer turno disponible. La agenda distingue un turno incompatible, una cita ya confirmada y un rechazo del interlocutor. Las visitas penitenciarias siguen su procedimiento. Una convocatoria extraordinaria requiere una referencia vigente y limita la conversación a su asunto. Interior ya puede convocarla para un incidente con gravedad de al menos 0,68. [D-180](decisiones.md#d-180)

La reserva breve, ordinaria o prolongada fija un tiempo disponible común de 30, 60 o 90 minutos. Una alternativa de duración se puede aceptar desde Agenda, la ficha o la bandeja. La cita anterior se conserva mientras su reprogramación siga pendiente. Las visitas penitenciarias y las convocatorias extraordinarias reservan 30 minutos con su tratamiento específico.

La conversación, cada negociación iniciada y las actuaciones profesionales usan el mismo saldo. Las rondas de la negociación usan la disposición del interlocutor. El acercamiento puede repetirse con respuestas distintas y rendimientos decrecientes. Las impresiones personales duran hasta 90 días y una parte pasa a la confianza que han construido las dos personas. Las relaciones institucionales, sus compromisos y los plazos de disponibilidad se conservan cuando cambia el representante. [D-217](personalidades.md#d-217--evolución-de-encuentros-conversaciones-y-relaciones-personales) · [D-185](propuestas-y-negociacion.md#reunión-e-interfaz)

## Compromisos

**Estado → Presidencia → Compromisos** abre el registro común. Pendientes es la vista inicial y ordena por fecha límite. También se pueden consultar los cumplidos, incumplidos, las propuestas y todos los registros conservados. Las fichas de personas y organizaciones muestran los acuerdos de su contraparte. La negociación y la aceptación de propuestas requieren una reunión vigente.

| Importancia | Incremento de asignación | Cumplimiento | Incumplimiento | Atenuación |
| --- | --- | ---: | ---: | ---: |
| Menor | Hasta 5 niveles | +6 pp | −8 pp | 180 días |
| Importante | De 6 a 10 niveles | +12 pp | −15 pp | 365 días |
| Estratégico | Más de 10 niveles | +20 pp | −25 pp | 730 días |

Los niveles de asignación son unidades internas. Un acuerdo legislativo es importante y pasa a estratégico si la prioridad es al menos 85 y la organización tiene un interés directo. La importancia queda fijada al aceptar. Las expectativas aportan 2, 6 u 11 puntos a la valoración correspondiente, según la importancia, hasta que el acuerdo se resuelve o vence. El cumplimiento o el incumplimiento sustituye esa expectativa. Los pagos personales pendientes aparecen en el mismo registro, con quien debe pagar, quien recibe, fecha límite y acción de pago para el jugador. Una renegociación permite ampliar 30 días una sola vez. Las obligaciones del cargo siguen al titular vigente y las personales permanecen vinculadas a la identidad del obligado.

Para los asuntos presupuestarios de Interior y Justicia, el refuerzo planteado parte de 5 niveles. Sube a 10 desde prioridad 75 y a 15 desde prioridad 85, dentro del límite de la partida. La importancia usa el incremento que quedaría acordado, incluso si el límite obliga a reducirlo.

Una ley debe quedar aprobada y un refuerzo debe alcanzar la asignación y el pago comprometidos en el cierre. Los efectos se registran una sola vez en la valoración común. La Jefatura de Gabinete agrupa los avisos importantes a siete días y al incumplirse. A dos días el registro destaca cada acuerdo pendiente. Los acuerdos resueltos se conservan 720 días, con extensión hasta el fin de la huella estratégica. Los acuerdos públicos relevantes pueden generar cobertura. Los reservados se consultan en el registro propio y las fichas. [D-181](decisiones.md#d-181)

## Canales e interrupciones

La prensa publica hechos y reacciones conocidos. Los mensajes privados incluyen comunicaciones, informes e invitaciones. Los avisos importantes conservan su lugar en la bandeja y destacan mediante un filtro y un indicador; dejan correr el tiempo. Los avisos críticos pasan por la agenda. Se presentan de uno en uno con hora, motivo y acceso al contexto. El jugador confirma la lectura y decide cuándo vuelve a correr el reloj. Las citas y los plenos conservan sus acciones obligatorias. [Iniciativas ordinarias](iniciativa-y-demandas.md#iniciativas-sociales-ordinarias)

La cita aceptada se abre directamente en Agenda. El aviso agrupado de vencimiento o incumplimiento permite consultar cada compromiso dentro de Presidencia. Desde allí se abre la condición registrada en la partida presupuestaria o el expediente legislativo exacto. Los informes de Gabinete conservan su cadencia y los datos observados al enviarlos. [Fase 2](revisiones/README.md#rev-ui-002-fase-2)

Los dos relojes y los saltos de Debug se detienen por el mismo estado. Se aplica a cambios electorales decisivos de Gobierno, mociones aprobadas, avisos judiciales conocidos del jugador o escándalos de ministros con notoriedad pública y gravedad desde 0,75. Interior usa inicialmente 0,95 para incendios y temporales extraordinarios. Una interrupción conserva su identificador al guardar y se retira de la cola al reconocerla. La prensa pública y el aviso comparten el acontecimiento y su efecto. [D-182](decisiones.md#d-182)

Los futuros gobiernos regionales reutilizarán el identificador de su entidad, la relación y la agenda de 15–20 días. Diplomacia y organismos internacionales usarán la entidad representada y la disponibilidad de 30–40 días, con una valoración diplomática distinta del apoyo de la población. Las futuras negociaciones derivadas de movilizaciones se vincularán a su acontecimiento vigente y a la agenda común. Los compromisos constitucionales, las crisis diplomáticas y los acontecimientos críticos de sistemas futuros requieren sus propias condiciones autorizadas.

## Gestión y opinión pública

La calibración de apertura de D-225 concilia el empleo y la actividad de partida con las condiciones del mes que empieza. La aprobación y la valoración sostenida aplican sus reglas ordinarias desde el primer día. Los ensayos contrastan la evolución espontánea con una contracción de la demanda sobre la misma apertura y muestran su repercusión en los ciudadanos, las organizaciones y las inquietudes. [Auditoría de campaña](revisiones/README.md#cierre-auditoria-d225)

Los titulares de Industria y Transporte asesoran por iniciativa propia a partir de balances y obras. La importancia de la situación determina la prioridad del aviso. La relación con la Presidencia puede influir en su tono. Se conserva el cargo de emisión y el estado del expediente al sustituir al ministro. Las inquietudes, el apoyo al Gobierno y los mensajes siguen siendo registros distintos.

Una destitución confirmada deja el puesto vacante hasta que se cubra mediante un nombramiento. Los ministerios vacantes aplican una capacidad de gestión del 50 %. La competencia, la integridad y la interlocución fijan la capacidad del titular. Esa capacidad determina el ritmo de ejecución de nuevas medidas. La calibración actual usa 28 días de referencia al 100 % y 56 días al 50 %. El texto vigente y su presupuesto se registran al aprobarse. Los efectos de ejecución se aplican diariamente y una reforma posterior ajusta la parte pendiente.

La población se reparte en cinco tramos por eje económico y social. Las distribuciones se inicializan según el escenario y evolucionan semanalmente. La implementación de leyes, la situación económica y social, la influencia mediática y los modificadores de comunicación aportan presiones acotadas. Sus cambios influyen en las preferencias legislativas, la posición de las organizaciones y la intención de voto, sin equivaler directamente a la popularidad del Gobierno ni al voto de ningún partido. La ventana independiente **Sociedad → Opinión pública** ([D-204](decisiones.md#d-204) a [D-206](decisiones.md#d-206)) reúne las inquietudes ciudadanas con sus factores de preocupación y satisfacción, los colectivos relacionados y su contribución atribuible al malestar, y la orientación ideológica de ambos ejes con cortes mensuales; **Estado de la nación** enlaza hacia ella mediante resúmenes compactos de las principales inquietudes.

## Valoración de la gestión sostenida

Al cerrar el mes, el motor compara las cuentas públicas, el empleo, los precios y la actividad del país jugable. La presión social sigue al país. La responsabilidad sigue al titular efectivo de la jefatura del Gobierno y toma como referencia lo que recibió al asumir el cargo. Una reelección del mismo titular y los cambios de ministros conservan su valoración. Después de un relevo, la preocupación y la satisfacción conservan su evolución. La nueva jefatura parte de una atribución propia y el jugador en la oposición queda al margen de los modificadores personales del Gobierno. Una partida antigua abre una referencia al cargar y empieza a evaluar los siguientes cierres.

Transporte se incorpora cuando hay tres cierres consecutivos. La observación lee calidad del servicio, cobertura, seguridad y conservación sobre la referencia de apertura. Sus señales alimentan las preocupaciones de transporte, carretera, ferrocarril y accesibilidad mediante la memoria común. Su peso político individual se limita a 2,2 pp adversos y 1,4 pp favorables. [Resultados y límites de Transporte](transporte.md#resultados-iniciativa-y-límites)

Interior contribuye al comparar varios cierres de seguridad, cobertura, confianza, migración y garantías. El presupuesto, los equipos y la plantilla afectan a los resultados efectivos. Las aperturas, los avisos y las declaraciones conservan su propio registro de repercusiones. [Interior](interior.md#seguridad-migración-y-capacidad-efectiva)

Cada ámbito calcula intensidades entre 0 y 1 con rampas lineales entre los umbrales de calibración. Conserva el factor adverso más fuerte de cada ámbito y mide por separado los resultados favorables. Los valores son parámetros del juego.

| Ámbito | Cálculo y umbrales principales |
| --- | --- |
| Finanzas públicas | La deuda/PIB pasa de presión nula a máxima entre 105 % y 165 %. El déficit lo hace entre 4 % y 12 % del PIB anualizado, los intereses entre 8 % y 22 % de los ingresos y los atrasos entre 3 % y 65 % de un mes de gasto. La subida de deuda en seis meses pesa desde 4 pp, con fuerza plena a 20 pp si el nivel acompaña. Para reconocer saneamiento se exigen tres cierres con saldo anualizado superior a −3,5 % del PIB, intereses inferiores al 10 % de los ingresos y pagos al corriente. A partir de ahí cuentan la reducción y el nivel de deuda. [Cuentas públicas](hacienda-publica.md#reacciones-e-iniciativa) |
| Empleo | Cuentan el paro entre 11,5 % y 24 %, el aumento trimestral del paro entre 0,8 y 5 pp y la pérdida de ocupación entre 0,9 % y 6 %. La contratación recibe crédito desde un crecimiento trimestral de 0,4 % cuando el paro apenas cambia o cae. Un paro bajo y sin destrucción apreciable de empleo también puede recibir crédito. |
| Precios y poder adquisitivo | Se usa el índice de precios observado en los últimos tres meses, expresado a ritmo anual. La presión inflacionaria aumenta entre 4,2 % y 12 %. Una pérdida trimestral del salario neto real por ocupado de entre 0,7 % y 4 % aporta hasta 0,70 de presión. La estabilidad recibe crédito por debajo del 3,4 % con inflación no negativa y sin pérdida salarial apreciable cuando hay datos. |
| Actividad | Usa el cambio del PIB real en tres meses, anualizado. La presión aumenta entre 0,4 % y −7 %. El crédito por crecimiento aumenta entre 2,3 % y 5,5 %. [Cierres territoriales](economia-territorial.md#reloj-histórico-y-guardado) |

El objetivo social de cada ámbito es la intensidad favorable menos la adversa. El objetivo del titular resta a la presión adversa la parte heredada que aún está en periodo de adaptación. Esa parte se conserva completa hasta el tercer mes y se reduce hasta cero en el duodécimo. Una reducción de gravedad frente a la referencia inicial puede dar crédito adicional a partir de 0,12 de mejora, con un máximo de 0,70 antes de ponderar la presión que quede. Se toma el mayor de ese crédito y el resultado favorable del cierre. La diferencia entre crédito y presión atribuible se multiplica por un factor que va de cero al primer mes completo a uno al sexto.

Ante cada cierre confirmado, la valoración se acerca un 16 % a su nuevo objetivo. Recorre un 22 % de la distancia cuando la intensidad cede o cambia de signo. Si falta un dato comparable, se disipa la valoración anterior hasta que haya una base para renovarla. Los asuntos asociados absorben la valoración social con la evolución diaria de la opinión. En el asunto principal la preocupación puede sumar o restar hasta 8 puntos, y la satisfacción oscila entre −11 y +9. El peso es menor en los asuntos secundarios.

Los cuatro ámbitos pueden aportar, respectivamente, de −5,8 a +3,4 pp, de −5,5 a +3,8 pp, de −5 a +3,1 pp y de −4,2 a +3,4 pp al objetivo diario de popularidad. La relación personal usa una escala base de −10 a +8 puntos ponderada por la cartera o el cargo, los intereses de las afiliaciones, las preferencias y el rasgo del personaje. En ambas valoraciones, el mayor efecto de cada signo pesa completo y los restantes pesan el 45 %. Así, la pérdida directa combinada de popularidad se acerca como máximo a 12,4 pp y la ganancia a 8,3 pp antes del límite de 0 a 100 del indicador. El desglose social conserva la contribución efectivamente aplicada a cada asunto. El cálculo presidencial descuenta esa contribución al ponderar el resto de la satisfacción, y las opiniones institucionales conservan su valoración económica propia. La popularidad visible sigue acercándose al objetivo con su ritmo diario del 8 %.

El consejo privado se activa desde un nivel social de −0,22. La crónica puede recoger la persistencia desde −0,35 y el agravamiento desde −0,60. Tras un aviso adverso, la recuperación requiere que el nivel suba a −0,16 o más y que la presión del cierre sea inferior a 0,35. Un resultado favorable sostenido se comunica desde +0,38. Los hitos comparten un intervalo de tres meses y enlazan a la cartera y a los asuntos del caso. Hacienda también puede resumir el historial en **Consejo rápido**, según sus prioridades. El libro conserva sus avisos operativos de pagos. La crónica comunica los cierres sin aplicar un segundo impacto.

En los ensayos controlados, el primer cierre del mandato aportó 0 pp al objetivo presidencial. A los 24 meses, el bache puntual y la marcha ordinaria dieron 0 pp, el deterioro moderado −3,1 pp, la crisis −12,0 pp y la buena gestión +5,3 pp. Tras un año de crisis, la recuperación mantuvo −9,1 pp al primer mes y alcanzó +2,0 pp al sexto con las condiciones del ensayo. Dos campañas ordinarias, con las semillas 42 y 731, terminaron el segundo año con +1,8 pp. Los ensayos contrastan la respuesta y sus límites con trayectorias concretas. [Pruebas](../src/game/management/management.test.ts)

La ronda inicial incluye estos cuatro ámbitos económicos. El diseño de la memoria política por colectivos y la revisión electoral conservan su alcance propio. [Principio permanente](principios-diseno.md#responsabilidad-por-los-resultados-sostenidos) · [Arquitectura](arquitectura.md#cierre-y-valoración-de-la-gestión) · [Pruebas](../src/game/management/management.test.ts)

## Repercusión pública y mediática

En D-185, una declaración negociada que se hace pública queda en Crónica. Su repercusión inmediata usa el alcance de quien se pronuncia, su credibilidad, el asunto, su vínculo con él y la novedad. La variación que muestra la noticia es la efectivamente aplicada, con el límite de 0 a 100. El efecto se atenúa en unas seis a quince semanas. Repetir la misma posición en 120 días no aporta un respaldo nuevo. Declaraciones recientes sobre asuntos distintos reducen la novedad de la siguiente. La retirada elimina el respaldo que siga activo y puede sumar una pérdida adicional. Una organización puede retirar un apoyo que había vinculado a un acuerdo público incumplido.

El apoyo consolidado se transmite a través de la valoración compartida de las organizaciones. La popularidad conserva sus componentes de economía y estabilidad (40 %), organizaciones (35 %) e inquietudes públicas (25 %), con la gestión y los acontecimientos que le correspondan. Una corrección ordinaria de al menos una décima permite alcanzar el objetivo cuando una interpolación menor quedaría redondeada. Las encuestas conservan sus propios factores económicos e ideológicos. Incorporan gradualmente la opinión de las organizaciones con peso por implantación y alcance, la satisfacción en los asuntos públicos, los respaldos recientes y la corrupción percibida. Los medios influyen a través de la repercusión de los hechos públicos. El resultado depende del reparto de votos y de los procedimientos electorales vigentes.

Las intervenciones empresariales y los cambios relevantes de una firma generan noticias enlazadas. Las repercusiones de una medida sobre grupos, inquietudes y relaciones usan su identificador y la cola común de efectos diferidos.

Los programas nacionales y regionales de [Economía](economia.md#consejo-noticias-y-continuidad) incorporan hitos a la misma Crónica. Los anuncios informan sobre la medida. Una ejecución relevante puede cambiar la valoración de empresas y trabajadores y la atención pública. Los balances de actividad siguen la valoración ordinaria y conservan sus otros factores de evolución.

Las asignaciones presupuestarias relevantes se pueden anunciar y rectificar antes de cerrar las cuentas. El anuncio y su actualización conservan el vínculo con la partida. La cola común recoge la reacción al cambio que llega al cierre, con los intervalos y la relevancia de la cartera. Volver a la asignación anterior conserva la noticia de la decisión y cancela el efecto de ese ajuste. Las consecuencias de los resultados sostenidos siguen sus propios balances. [Auditoría D-225](revisiones/README.md#resolucion-auditoria-d225)

El diseño de cada actuación gubernamental evalúa su posible conocimiento público y las consecuencias políticas y sociales. Una decisión puede recibir cobertura favorable, desfavorable o informativa. Los colectivos pueden apoyar, criticar o pasar por alto el mismo hecho según sus intereses, el territorio afectado y las circunstancias. La cobertura, su alcance y su frecuencia dependen de la relevancia y de la información disponible. Un despacho puede informar sin que cambie la popularidad.

La crónica comunica los hechos públicos y enlaza las fichas y expedientes que los explican. La agenda conserva el turno y la visibilidad de las reuniones. Los asuntos privados se tratan en su canal y adquieren dimensión pública cuando se divulgan. La cobertura distingue los hechos confirmados de los rumores de una filtración. Las actuaciones menores pueden agruparse. [Principios](principios-diseno.md#repercusión-pública-y-mediática-universal)

Las obras públicas ya ofrecen un caso de aplicación. Los medios del escenario cubren las obras aprobadas y sus hitos relevantes. Tras un intervalo de juego, los colectivos interesados pueden respaldar o criticar la obra por motivos distintos. Sus posiciones afectan temporalmente a su valoración del Gobierno y el despacho recoge los cambios en las inquietudes, la satisfacción y la popularidad. Los avisos ministeriales de retraso siguen su expediente de iniciativa y usan el mismo criterio de obra ralentizada. [Crónica y reacción social](construccion-infraestructuras.md#crónica-y-reacción-social)

Las reformas pueden generar anuncios, cobertura del resultado y una reacción diferida de los colectivos. Una ilegalización incorpora a la misma reacción las posiciones de las organizaciones y la confianza de los afiliados afectados, ponderadas por el apoyo electoral estimado, la representación parlamentaria y el contexto. El expediente enlaza los partidos afectados e identifica el momento de entrada en vigor.

Las tres variantes de libertad de prensa permiten recibir cobertura ordinaria de hechos públicos. El tono informativo, favorable o crítico responde al acontecimiento. El marco jurídico sigue siendo relevante al evaluar leyes y posibles reacciones a la reforma. La aplicación efectiva de la censura, la propaganda y el control de los medios se desarrollará aparte. La difusión de reuniones y comunicaciones conserva el tratamiento de la visibilidad y las filtraciones.

El futuro desarrollo mediático podrá ampliar la línea editorial, el alcance, la credibilidad, la independencia, los intereses y la propiedad de cada medio, así como los procedimientos de censura. [Constitución](constitucion.md#organizaciones-libertades-y-repercusiones) · [Roadmap](roadmap.md)

## Derrotas parlamentarias

El recuento desfavorable descuenta de inmediato entre 5 y 10 puntos de popularidad por ley y entre 25 y 30 por reforma constitucional. Un identificador por expediente vincula el modificador, la caída efectiva, el acta y la noticia. El modificador sigue influyendo en el cálculo diario por un periodo provisional de 60 o 120 días. La opinión pública y la gestión pueden favorecer la recuperación durante ese periodo. Los artículos, la fórmula de relevancia y el margen del recuento determinan las diferencias entre derrotas dentro de cada intervalo.

Las personas valoran la derrota según su responsabilidad, representación parlamentaria, afinidad con el texto, compromisos y prioridades. Los ministros, la dirección del partido gobernante, los socios, los diputados y los portavoces implicados pueden perder confianza. Quienes discrepan del texto pueden verse menos afectados o recibir positivamente el resultado. Una flecha junto al retrato indica una pérdida de confianza activa. El detalle de la relación explica su causa. La recepción social posterior recoge el estado de los asuntos defendidos por los colectivos. [Constitución](constitucion.md#derrotas-parlamentarias)

Los [acontecimientos](acontecimientos.md) incorporan llegadas a Personalidades y cambios observables en mercados y territorios. Las propuestas comerciales públicas generan una noticia enlazada y una reacción diferida. El interés privado de una empresa utiliza el expediente de iniciativa y la agenda de Presidencia. Las reacciones por financiación y por apertura dependen de hechos distintos.

### Expedientes, decisiones y privacidad

La evaluación actual de una iniciativa se consulta independientemente del mensaje que la abrió. Un cambio de titular, una vacante o una nueva observación pueden dejar sin efecto una recomendación anterior. La [ficha de seguimiento](iniciativa-y-demandas.md#actualización-de-las-recomendaciones) conserva los motivos iniciales y los cambios relevantes. La reunión privada mantiene su visibilidad aunque después se anuncie públicamente una medida.

Los cambios de estado de una obra o del servicio de una infraestructura pasan por el canal de repercusión, con referencias, reacciones diferidas y control de repeticiones. La llegada o la retirada de un perfil público puede interesar a la prensa sin alterar directamente la popularidad presidencial.

### Dimensión personal aprobada

El diseño de poder, corrupción, Justicia y patrimonio reutiliza personas, relaciones, reuniones y expedientes. Un favor puede ser legítimo, generar un conflicto de interés o constituir un abuso. Las causas contra el jugador por una conducta real parten de una actuación registrada. Las sospechas siguen el mismo procedimiento y su repercusión depende de la información pública. La cuenta, los bienes personales y el sueldo se consultan en la ficha del jugador. [Dimensión personal](poder-corrupcion-y-patrimonio.md) · [Patrimonio](patrimonio-y-negociacion.md)

Los casos judiciales públicos relevantes conservan atribución e historial más allá de la crónica. Un nombramiento ministerial puede reactivar la valoración de una condena o una causa destacada, con un peso decreciente. La exoneración queda reflejada en el historial y pone a cero la repercusión del antecedente. La publicidad de una investigación durante el ejercicio del cargo puede generar una reacción antes del fallo. Los sucesos de especial relevancia usan los avisos y la pausa comunes. [Memoria judicial](justicia.md#seccion-justicia-casos-memoria-pública-y-nombramientos) · [Diseño de Justicia](justicia.md#seccion-justicia-diseno)

La ley de remuneración presidencial en Hacienda (D-158) usa la disposición parlamentaria y la repercusión legislativa de Fiscalidad. La calibración aprobada distingue la reacción puntual, el mínimo de 24 meses que limita los beneficios de reducir el sueldo y la insatisfacción sostenida por la proporción respecto al salario bruto medio. La aprobación y su cobertura comparten la ley de origen. [Remuneración y calibración](hacienda-publica.md#calibración-aprobada-de-d-158)

## Memoria política pendiente

La limpieza diaria actual aplica una ventana móvil de tres meses de calendario a noticias, mensajes, avisos, reuniones cerradas y respuestas ordinarias. También retira los modificadores vencidos. Se conservan los hitos históricos, las citas y repercusiones pendientes, el estado territorial, las relaciones y las reformas. El histórico electoral mantiene hasta ocho convocatorias. Las personalidades retiradas con afiliación política o referencias vigentes mantienen su ficha.

La memoria política futura conservará de forma compacta la valoración que los colectivos hagan de decisiones y acontecimientos relevantes. Tendrá su propia persistencia, independiente de la presencia de la noticia en la crónica y de la duración de la reacción inicial. Puede abarcar meses o años según la importancia del hecho, los intereses de los afectados y los resultados observados. Una decisión inicialmente popular puede perder respaldo si sus resultados son malos, y una decisión impopular puede ganar reconocimiento al demostrar su eficacia.

Esta valoración podrá influir en popularidad, confianza, intención de voto, participación, relaciones con partidos y organizaciones, demandas, movilizaciones y valoración histórica de un Gobierno. Cada efecto conservará su causa y su momento de aplicación. Quedan por definir qué se recuerda, durante cuánto tiempo, cómo se actualiza y cómo influye sobre el comportamiento electoral. [Integración política y social](simulacion.md#integración-política-y-social) · [Futuro sistema electoral](simulacion.md#futuro-sistema-electoral)

## Asesoramiento y lectura electoral

Jefatura de Gabinete ya informa por la bandeja privada de las inquietudes, la satisfacción, la popularidad y los cambios relevantes de intención de voto junto al contexto parlamentario y de agenda. Los ministros de Industria y Transporte aportan recomendaciones basadas en los resultados de su cartera. Sus comunicaciones enlazan la información y las actuaciones disponibles. [Iniciativa y demandas](iniciativa-y-demandas.md)

Exteriores comparte la evaluación de oportunidades y riesgos entre el Resumen, Consejo rápido y la bandeja de entrada. Los avisos por cierre mensual conservan el producto y el país y distinguen los cambios que merecen volver a comunicarse. Consultar un consejo abre el producto, expediente o actuación concreta. [Sanciones y asesoramiento](asuntos-exteriores.md#sanciones-y-asesoramiento)

En la futura fase electoral, los sondeos, ministros, dirigentes del partido, medios, otras personalidades y el jefe de gabinete podrán explicar qué factores pesan en la evolución del apoyo y la participación. La popularidad presidencial, la satisfacción, la afinidad ideológica, la confianza, la memoria y la intención de voto se interpretarán por separado. Sus causas podrán mostrarse mediante los indicadores e informes que resulten útiles. El jugador debe poder interpretar una caída del apoyo o una derrota con información suficiente, incluidas las limitaciones de las estimaciones. [Futuro sistema electoral](simulacion.md#futuro-sistema-electoral) · [Profundidad informativa](interfaz.md#profundidad-informativa)

## Demandas sociales

Sindicatos, asociaciones, empresarios, representantes territoriales, oposición y dirigentes extranjeros compartirán el registro de iniciativas para sus peticiones, negociaciones y demandas. Las distintas prioridades podrán generar propuestas contrapuestas. La agenda y la crónica podrán enlazar las reuniones y las reacciones públicas a sus expedientes, según su visibilidad.

El prototipo ya contempla sucesos y efectos básicos de protestas y huelgas. Las manifestaciones, huelgas y otras movilizaciones tendrán un desarrollo específico que podrá reflejar intereses, demandas persistentes, negociación y reacción a la actuación o inacción del Gobierno. [Iniciativa y demandas](iniciativa-y-demandas.md) · [Roadmap](roadmap.md)

## Dirigentes extranjeros

Desde la Fase 8.1 se presenta un interlocutor ejecutivo en cada perfil que cuenta con titular. Las jefaturas registradas y sus identidades siguen disponibles para las referencias personales. La consulta de un país y sus referencias diplomáticas comparten el cargo principal definido por el escenario. España consulta el reparto de autoridad de su Constitución vigente. Felipe VI aparece como rey en **Sociedad → Personalidades → Instituciones** y se puede solicitar una audiencia por la agenda. [Decisión D-128](decisiones.md) · [Fase 8.1](fase-8.1.md#interlocutores-ejecutivos)

Las partidas nuevas toman como referencia el corte local de dirigentes del 1 de julio de 2026 y conservan esa fecha de procedencia en sus fichas. El corte del 1 de enero de 2026 también se conserva para la carga de partidas anteriores. Cada cargo se vincula al identificador de país del atlas. Una misma persona puede reunir varias jefaturas. El relevo transfiere un cargo concreto sin cambiar las identidades de quienes intervienen. Los retratos y atributos jugables son de simulación. [Modelo de simulación](simulacion.md#escenario-único)

Los cortes se construyeron a partir de las revisiones fechadas de la lista de jefaturas y se contrastaron con el archivo de gobiernos extranjeros y las fuentes institucionales para los casos revisados. El catálogo describe las jefaturas registradas a la fecha inicial. La representación de una administración corresponde a su entrada en el atlas.

- [Revisión del 1 de enero de 2026](https://en.wikipedia.org/w/index.php?oldid=1330533692) · [Revisión del 30 de junio de 2026](https://en.wikipedia.org/w/index.php?oldid=1361848135) · [Archivo de enero](https://www.cia.gov/resources/world-leaders/historical-data/2026-january/) · [Archivo de julio](https://www.cia.gov/resources/world-leaders/historical-data/2026-july/) · [Protocolo de Naciones Unidas](https://www.un.org/dgacm/en/content/protocol/hshgnfa)
- Francia, Bulgaria y Suiza. [Nombramiento en Francia](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000052380519/2026-08-18) · [Mandato en funciones en Bulgaria en enero](https://www.bta.bg/en/news/bulgaria/1041589-gerb-udf-immediately-returns-cabinet-forming-mandate) · [Relevo búlgaro](https://gov.bg/en/Cabinet/Prime-Minister/Rumen-Radev) · [Presidencia de la Confederación Suiza](https://www.wbf.admin.ch/en/guy-parmelin-president-of-the-swiss-confederation-2026)
- Haití, Venezuela, San Marino, Madagascar y Turkmenistán. [Transición en Haití](https://www.diplomatie.gouv.fr/en/presse-et-ressources/decouvrir-et-informer/actualites/haiti-fin-du-mandat-du-conseil-presidentiel-de-transition) · [Presidencia en funciones en Venezuela](https://www.everycrsreport.com/files/2026-08-13_R49186_ea00ffd3c8b895af067dbff6339aeff2e659a1b9.html) · [Capitanes regentes de San Marino](https://www.gov.sm/pub2/GovSM/Archivio-notizie/dettaglio_notizia.html?idItem=18644a1c-cbcd-420f-a5de-7b665967ecab) · [Nombramiento en Madagascar](https://app.primature.gov.mg/index.php/article/nomination-du-premier-ministre-15-mars-2026-2) · [Jefatura ejecutiva de Turkmenistán](https://mejlis.gov.tm/turkmenistan/general-information?lang=en)
- Taiwán y Kosovo. [Presidencia de Taiwán](https://english.president.gov.tw/News/7067) · [Yuan Ejecutivo](https://english.ey.gov.tw/Page/61C21F458EFF8175) · [Presidencia de Kosovo en enero](https://president-ksgov.net/en/former-presidents-of-kosovo/vjosa-osmani/) · [Gobierno de Kosovo en enero](https://kryeministri.rks-gov.net/en/news/kryeministri-kurti-zhvilloi-takim-me-ambasadoret-e-akredituar-ne-kosove/) · [Jefaturas en funciones en julio](https://kryeministri.rks-gov.net/en/news/fjala-e-kryeministrit-ne-detyre-kurti-ne-pritjen-qe-iu-beri-deputeteve-te-kuvendit-te-kosoves-te-legjislatures-e-cila-e-ka-miratuar-deklaraten-kushtetuese-te-2-korrikut-te-vitit-1990/)
- Islas Cook, Niue, Chipre del Norte, Somalilandia y Sáhara Occidental. [Islas Cook](https://www.dfat.gov.au/geo/cook-islands/cook-islands-country-brief) · [Gobierno de Niue](https://www.gov.nu/premier-and-cabinet) · [Naciones Unidas en Chipre](https://unficyp.unmissions.org/sites/default/files/2026-01/Report%20of%20the%20Secretary-General%20on%20his%20mission%20of%20good%20offices%20in%20Cyprus%20July%203%202025.pdf#page=2) · [Gobierno de Chipre del Norte](https://basimevi.gov.ct.tr/Portals/6/2026/104.pdf#page=3) · [Presidencia de Somalilandia](https://sl-gov.org/president) · [Gobierno de la RASD](https://spsrasd.info/es/2026/08/21/17384.html)

## Archivos de la ampliación

| Sistema | Archivos |
|---|---|
| Identidades, afiliaciones y relevo | `types.ts`, `characters.ts`, `affiliations.ts`, `personalities.ts`, `personnel.ts`, `organizations.ts`, `foreignLeaders.ts`, `foreignLeaderData.ts`, `worldData.ts` en `src/game/` |
| Agenda, reuniones y mensajes | `appointments.ts`, `agendaNotes.ts`, `calendar.ts`, `meetings.ts`, `privateMessages.ts`, `simulation.ts`, `retention.ts` en `src/game/` |
| Legislación, opinión y noticias | `legislation.ts`, `policyExecution.ts`, `ideology.ts`, `opinions.ts`, `politics.ts`, `news.ts` y `repercussions.ts` en `src/game/` |
| Carga de partidas | `src/game/civicMigration.ts`, `src/utils/storage.ts` |
| Interfaz | `src/App.tsx` y los componentes `AffiliationLogo`, `ContactPortrait`, `ContactCard`, `PersonalityDirectory`, `PoliticalAudience`, `VacantPortrait`, `PrivateInbox`, `CalendarAgendaPanel`, `CivicWorkspace`, `MinistryPortfolioWindow`, `MinistryFloatingWindow`, `PoliticsWorkspace`, `LeaderBadgeCard`, `TopHudBar`, `NewsChroniclePanel`, `EntityLinkedText`, `ReferenceWindow` y `RegionDetails`. Los estilos específicos están en `presidency.css` y `agendaBook.css`. |
| Pruebas | `presidency.test.ts`, `agendaNotes.test.ts`, `legislation.test.ts`, `longCampaign.test.ts`, `society.test.ts` y el apoyo de pruebas de reuniones en `meetingTestSupport.ts` |

## Seguimiento de las crisis judiciales

El [caso judicial público](justicia.md#seccion-justicia-casos-repercusiones-judiciales-públicas-y-multas-excepcionales) añade una huella temporal al desglose ordinario de popularidad. Es distinta de la memoria pública y de los cambios en satisfacción que aplican otros acontecimientos. La noticia y la repercusión reciente reflejan el efecto efectivo cuando se aplica y enlazan con el expediente. [Canales y plazos](acontecimientos.md#plazos-y-canales-informativos).

## Comprobación de equilibrado y guardado

Se compararon dos campañas de España frente a `336bd1b`. El avance atendió las interrupciones y los plenos y dejó transcurrir las ofertas sociales. Se comprobó el guardado en cada corte. La prueba prolongada observa propuestas y su caducidad; los ensayos controlados cubren aceptación, renegociación, cierre efectivo, aprobación del expediente, incumplimiento y relevo. [Script reproducible](../scripts/check-presidential-relations.mjs) · [Pruebas](../src/game/presidentialRelations.test.ts)

| Semilla | Corte | Iniciativas ordinarias acumuladas antes → después | Popularidad al corte antes → después | Bytes del guardado antes → después |
| ---: | ---: | ---: | ---: | ---: |
| 42 | 5 años | 127 → 25 | 51,4 % → 50,1 % | 1.567.543 → 1.564.687 |
| 42 | 10 años | 255 → 50 | 52,1 % → 50,7 % | 1.827.627 → 1.825.827 |
| 42 | 30 años | 766 → 119 | 51,6 % → 49,9 % | 2.921.839 → 2.915.071 |
| 731 | 5 años | 112 → 20 | 49,2 % → 48,3 % | 1.553.291 → 1.548.807 |
| 731 | 10 años | 112 → 20 | 46,5 % → 48,7 % | 1.818.923 → 1.823.795 |
| 731 | 30 años | 259 → 41 | 39,5 % → 39,1 % | 2.928.159 → 2.925.619 |

En el primer año, las iniciativas pasaron de 27 a 6 y de 30 a 5. A treinta años, los canales de la semilla 42 pasaron de 163 declaraciones, 385 citas y 218 mensajes a 75, 33 y 11. En la semilla 731 pasaron de 55, 130 y 74 a 28, 6 y 7. Las propuestas caducadas pasaron de 217 a 27 y de 75 a 6, respectivamente. Se observaron 127 y 117 relevos, frente a 129 y 113. Se reconocieron 10 y 15 avisos críticos. La caída de iniciativas deja años con poca o ninguna actividad y la referencia de diseño permite el silencio.

| Apoyo a 30 años | Semilla 42 antes → después | Semilla 731 antes → después |
| --- | ---: | ---: |
| Trabajo | 53,7 % → 48,4 % | 51,1 % → 47,9 % |
| Empresas | 52,9 % → 45,3 % | 51,1 % → 45,4 % |
| Pensionistas | 52,7 % → 46,7 % | 51,6 % → 46,8 % |
| Derechos | 47,4 % → 47,0 % | 44,3 % → 46,7 % |

El apoyo inicial pasó de un rango de 49,9–57,6 % entre los cuatro colectivos a 48,2–50,6 %. La menor dispersión inicial es un efecto de retirar la confianza personal de sus portavoces. Los 120 ensayos de conversación dieron 66 cafés favorables, 24 neutros y 30 desfavorables. Se observaron el límite de +8 pp, penalizaciones pese al límite y atenuación a 45 y 90 días. En escenarios presupuestarios, los tres niveles aplicaron sus efectos nominales tras el pago o el vencimiento. El acuerdo estratégico conservó +20 o −25 pp antes de límites y atenuación, sin abonar popularidad directa.

En la comparación legislativa, los cuatro resultados conservaron aprobación o rechazo, hora de la repercusión y efecto directo de popularidad. Con 60 % inicial, los rechazos del IVA y la reforma constitucional quedaron en 52 % y 33 %. Los votos favorables cambiaron de 194 a 197 y de 82 a 110 para los dos casos de IVA, y de 316 a 317 y de 201 a 212 para la reforma. Al día 14, las cuatro trayectorias registraron entre 1 y 1,1 pp menos de popularidad en el contraste. Son cambios indirectos observados en estos escenarios. [Reglas directas y prensa](arquitectura.md#cobertura-informativa-y-repercusiones-directas)

En un ensayo secuencial del primer año con la semilla 42, la mediana del avance diario pasó de 4,01 a 5,28 ms y la del paso con cierre de 102,24 a 104,44 ms. Los registros de las dos campañas a 30 años se mantuvieron cerca de 2,93 MB en el formato de guardado.

Pasaron TypeScript, 322 pruebas del motor y las compilaciones pública e interna. La versión pública excluye los módulos y las acciones de Debug. En Chromium se comprobaron a 1920 × 1080 y 1366 × 768 Sociedad, la ficha de organización, la ficha personal, una reunión activa, la agenda y el registro de Compromisos. En ambas resoluciones se reconocieron dos avisos simultáneos de forma sucesiva y se abrió el expediente judicial desde su aviso con el reloj pausado.

## Evolución aprobada de reuniones y compromisos

[Diseño de patrimonio y negociación](patrimonio-y-negociacion.md). Las etapas 2 y 2B implementan la conversación, el editor común y la consulta de compromisos de D-184 y D-197. D-185 recoge la etapa de obligaciones recíprocas sobre el mismo registro.

## Bienestar y médico personal

El HUD, Presidencia y la ficha propia leen salud y estrés del personaje jugable. La ficha propia añade integridad, ambición y codicia como atributos reservados. El contacto médico permite reservar reconocimiento, consulta por estrés o tratamiento. Agenda y calendario comparten turnos, duración, cancelaciones y efectos aplicados con las actividades de bienes. Las pestañas de conversación siguen visibles al desplazarse dentro de una reunión activa. [Bienestar y agenda](bienestar-personal.md#implementación-de-la-etapa-1b)

## Dinámica política y social pendiente

Diseño de alto nivel aprobado el 24/12/2026 (D-207 a D-209). No implementado; requiere encargo posterior y auditoría de motores existentes.

### Popularidad y oportunidad política

La escala 0–100 debe tener recorrido efectivo: valores extremos excepcionales pero alcanzables mediante la simulación, no mediante asignación directa. Permitir legislaturas con picos, desgaste, crisis y recuperación, sin trayectoria predeterminada ni bonificación automática por proximidad electoral. Diferenciar valoración estructural de resultados y reacciones temporales utilizando los mecanismos existentes. Mantener popularidad, satisfacción, intención de voto, resultado y representación como magnitudes distintas. La oportunidad de adelanto electoral depende de las facultades constitucionales y del contexto; la convocatoria no congela la opinión ni garantiza victoria. La simulación sigue avanzando hasta la votación. Los riesgos futuros se interpretan a partir de información disponible, nunca de conocimiento oculto o predicciones infalibles.

### Transformaciones y reacciones

Evaluar profundidad efectiva, alcance, afinidad con valores e intereses, legitimidad institucional, resultados y acumulación temporal. Una misma medida puede suscitar respuestas diferentes según sociedad, territorio y momento; pueden coexistir apoyo y oposición intensos. Separar anuncio, debate, aprobación, ejecución y resultado, sin duplicar efectos por cada fase. Una transformación abrupta puede generar reacciones encadenadas; una gradual no garantiza aceptación ni ausencia de resistencia. Las restricciones de derechos conservan sus consecuencias jurídicas y materiales independientemente de su popularidad.

### Memoria, conflictividad e indicadores

Separar reacciones recientes de agravios persistentes y condiciones estructurales. Auditar modificadores temporales, inquietudes, organizaciones, movilización, memoria y acontecimientos antes de decidir si hace falta un acumulador compartido con pérdida temporal de intensidad. No aprobar aún fórmula, semivida, umbral, ponderación ni nuevo indicador. Evitar duplicidades y retroalimentaciones descontroladas. La reacción puede expresarse en demandas, protestas, huelgas, respaldo público y respuestas institucionales; la protesta pacífica no implica por sí sola inestabilidad. La pérdida del poder requiere un mecanismo político o institucional contemplado, no alcanzar un valor de tensión.

Libertad (percepción y experiencia de derechos), Felicidad (bienestar), Estabilidad (funcionamiento y cohesión) y Popularidad (valoración presidencial) conservan funciones diferenciadas; no usar los dos primeros como simples acumuladores de malestar. Coordinar con D-157 y D-200, sin adelantar su implementación. Preferir señales cualitativas trazables en Opinión pública, Noticias, demandas y comunicaciones existentes frente a otro contador visible. No revelar información reservada.

### Validación futura

Auditar primero el comportamiento actual y sus límites efectivos; comparar varias semillas, legislaturas completas, gestión favorable/desfavorable, crisis y recuperación, reacciones temporales y cambios estructurales de distinta intensidad. Registrar contribuciones reales, máximos, mínimos, duración y recuperación, y verificar continuidad electoral, guardado y relojes. Usar Debug bajo demanda y motores ordinarios cuando aporte valor. No cambiar coeficientes sin presentar evidencia y acordar ajustes. [Registro de revisiones](revisiones/README.md#rev-soc-001).
