# Poder, corrupción y patrimonio

**Diseño aprobado en la Fase 7.1 y concretado el 17 de diciembre de 2026 (D-153 a D-157) · desarrollo por etapas.** La [cartera de Justicia](justicia-diseno.md), los [casos judiciales](justicia-casos.md) y la primera entrega de saldo privado, sueldo y multas están implementados. El modelo completo de corrupción y el catálogo de bienes quedan para encargos posteriores.

**En Mandate no solamente gobiernas un país: interpretas a una persona que ejerce el poder, tiene relaciones, intereses, ambiciones, responsabilidades y una trayectoria propia.**

La continuidad de la persona atraviesa los cambios de gobierno. El puesto otorga competencias mientras se ejerce. Al perderlo, la persona conserva su identidad, su historia, sus vínculos y las responsabilidades contraídas. Una partida podrá contar el ascenso de una figura austera, el coste personal de una reforma impopular o la caída de un dirigente cuya actuación pasada sale a la luz. Ninguna de esas trayectorias constituye una forma obligatoria de jugar.

## Lo ocurrido y lo conocido

**La corrupción puede permanecer oculta, pero no carece de consecuencias.**

**La confianza pública tarda mucho más en recuperarse que en destruirse.**

**Los personajes pueden utilizar su poder y sus relaciones en beneficio propio, independientemente de las intenciones del jugador.**

La [Opción B (D-170)](decisiones.md#d-170), actualizada por [D-186](decisiones.md#d-186), mantiene los dos indicadores de [D-118](decisiones.md#d-118) y ajusta la evolución de la percepción en el diseño pendiente de [D-156](decisiones.md#d-156).

La corrupción **real** medirá las prácticas efectivamente cometidas por el jugador, las consentidas y las actuaciones autónomas de miembros del Gobierno y otros actores relacionados con el poder. La responsabilidad de cada implicado distinguirá participación, conocimiento y consentimiento. La proximidad al presidente por sí sola no acredita ninguno de ellos.

Toda acción del jugador tipificada como ilegal mostrará un aviso antes de la confirmación, derivado del mismo evaluador legal que rige la acción. El aviso se distinguirá del riesgo de aceptación y de la clase visual de la acción. La tipificación de soborno se reservará para las conductas que el evaluador clasifique como tales. Un texto orientativo sería «Esta acción es ilegal. Si la realizas, aumentará la corrupción real y empeorará ligeramente la percepción pública aunque el caso aún no se conozca».

La corrupción **percibida** reflejará el desgaste ambiental y los hechos acreditados que hayan trascendido al público. Cada acto de corrupción efectivamente cometido aumentará la corrupción real. La percibida puede permanecer estable, crecer por acumulación y reiteración de corrupción real o aumentar al revelarse hechos acreditados. D-186 elimina la subida inmediata obligatoria y el ejemplo numérico por acto; calibración pendiente.

Una denuncia, una investigación judicial, una revelación de otro implicado, un testimonio, un escándalo mediático, una prueba o una resolución pueden hacer avanzar el conocimiento. Su valor dependerá de qué acrediten y de quién lo sepa. Una misma pieza difundida por varios canales conserva una sola procedencia. Una sospecha o una acusación sin demostrar puede generar incertidumbre o reacciones, pero no suma automáticamente corrupción confirmada. Una investigación reservada puede acreditar un hecho sin que todavía lo conozca la ciudadanía.

Los dos ritmos serán independientes. Sin nuevos actos ilegales del jugador, la corrupción real descenderá progresivamente. La percibida descenderá mucho más despacio y conservará una memoria más prolongada. Un caso antiguo puede conocerse cuando la incidencia ya disminuye. El tiempo podrá reducir el peso actual de un caso sin borrar la memoria de sus hechos. La percepción puede conservar peso hasta las próximas elecciones y durante legislaturas posteriores. Mantener solo dos indicadores de corrupción, con sus históricos y acontecimientos pertinentes. La cifra real exacta puede quedar interna. Mostrar al jugador una estimación o el alcance conocido y mantener reservados los actos ajenos ocultos. La destitución de un ministro implicado, una resolución de libertad o una respuesta política relevante pueden aliviar la percepción pública según el contexto, sin eliminar los hechos ni las responsabilidades anteriores. Las elecciones anticipadas no cancelan los casos. Las ventanas de cómputo, acreditación y rectificación se calibrarán. Los hechos históricos deberán proceder de sus registros.

## Un registro común de casos

El expediente judicial ya permite seguir una denuncia desde la actuación registrada hasta el fallo. Las sospechas autónomas sobre el jugador tienen su propio origen y no acreditan una conducta real. Para futuros sistemas, la entrada verifica la acción en su registro de origen y conserva su referencia. El diseño del registro completo de corrupción mantiene su fase propia. [Responsabilidad judicial](justicia-casos.md#hechos-expedientes-y-publicidad)

| Grupo | Datos que deberá poder conservar |
| --- | --- |
| Identidad y origen | Identificador estable, fecha, tipo, gravedad y referencia a la decisión, reunión, iniciativa, contrato o nombramiento de origen |
| Personas y entidades | Implicados, cargo en aquella fecha, participación, beneficiarios directos o indirectos y conocimiento individual |
| Efectos | Beneficio obtenido, importe, moneda, periodo, contrapartida y referencias a los efectos materiales ya liquidados |
| Evidencias | Procedencia, fecha, personas con acceso, hechos que respalda cada elemento y grado de acreditación |
| Conocimiento | Información reservada, sospecha, acusación, hecho acreditado y publicación, con versiones históricas |
| Justicia | Estado de investigación, resoluciones, sanciones, cumplimiento y recuperación de fondos |
| Memoria | Cronología de cambios, mensajes originales, referencias a noticias, reacciones, relaciones y consecuencias políticas aplicadas |

Mantener separados el hecho, la prueba, la publicidad y la fase judicial. Su orden puede variar. Un archivo no reescribe lo ocurrido y una condena no vuelve a generar el beneficio inicial. La aplicación de efectos deberá poder repetirse tras recargar una partida sin duplicar transacciones, noticias, sanciones ni cambios de opinión. Los nombres se conservarán mediante las identidades de campaña, incluso tras el relevo o fallecimiento del titular.

### Secreto y efectos observables

La erosión ambiental afectará al indicador agregado de percepción sin revelar ni acreditar el caso ante la ciudadanía. Mientras la causa sea secreta, la actuación no descontará popularidad directamente por su condición corrupta. Un nombramiento inadecuado puede perjudicar la gestión. Un contrato irregular puede encarecer una obra. Una decisión empresarial puede deteriorar producción, empleo o instituciones. Las relaciones de quienes conocen el hecho también pueden cambiar. La ciudadanía podrá reaccionar al coste, a la ineficiencia o a los resultados que observa, sin recibir información privilegiada sobre su causa.

La corrupción real acumulada alimentará las tiradas de medios y tribunales para descubrir casos concretos. Los actos reales atribuidos al jugador deberán proceder de su registro de acciones verificables conforme a [D-168](justicia-casos.md#hechos-expedientes-y-publicidad). Al revelarse públicamente un hecho acreditado, la corrupción percibida dará un salto mucho mayor y podrá superar a la real. El salto corresponde a la revelación y se aplica sin repetir la erosión que ya se hubiera contabilizado. Los antecedentes públicos relevantes se conservan para valorar nombramientos conforme a [D-169](justicia-casos.md#memoria-pública-y-nombramientos).

Si una investigación posterior conecta una obra cara con un favor, el descubrimiento generará una evaluación de confianza y responsabilidad con la información disponible entonces. El coste de la obra ya habrá pasado por el motor de proyectos y las cuentas públicas. La revelación no volverá a cargarlo. Los canales privados, la prensa, los rumores y las comunicaciones judiciales mostrarán únicamente el conocimiento que les corresponda.

La corrupción percibida puede contribuir de forma acotada al deterioro de la confianza y cooperación ciudadana, y con ello a la incidencia criminal en Interior. La corrupción real puede reducir la eficacia o causar sobrecostes incluso si no se publica. No duplicar pérdidas ya contabilizadas ni aplicar una penalización directa de popularidad por hechos secretos. Los delitos de personalidades ajenas al Gobierno no se atribuyen al Ejecutivo sin vinculación efectiva. La percepción y la memoria se conectarán al sistema electoral vigente y a su futura revisión, conservando quién ocupaba el cargo y cuándo se conoció el hecho.

## Peticiones, favores e iniciativa propia

Una interacción común reutilizará personalidades, relaciones, reuniones, agenda e iniciativas. Deberá permitir identificar solicitante, receptor, terceros, petición, posible contrapartida, competencias, plazo, publicidad y respuesta. Una oferta, una promesa, su cumplimiento y una actuación material son hechos distintos. El expediente conservará propuesta original, cambios, respuesta, resultado y memoria de las partes. Cada actuación se remitirá al sistema competente y sus requisitos constitucionales, presupuestarios y de procedimiento.

| Situación | Qué deberá evaluar el juego |
| --- | --- |
| Un familiar desempleado pide ayuda o un puesto | Orientación legítima, acceso al procedimiento, capacidad real de nombrar y posible trato de favor |
| Un político pide apoyo o un cargo, o Presidencia ofrece un nombramiento | Confianza, méritos, requisitos, vacante, incompatibilidades y procedimiento |
| Un antiguo ministro pide un puesto empresarial | Trayectoria, relación con la empresa, intervención previa y conflicto de interés |
| Una empresa propone dinero por un beneficio, una persona pide ayuda económica o una intervención administrativa | Procedencia de los fondos, interés, contraprestación, autoridad y beneficiario |
| Un representante sindical pide una contraprestación por evitar una movilización | Mandato colectivo, beneficio privado, credibilidad y capacidad efectiva de intervenir |
| Alguien solicita una intervención judicial indebida | Independencia, competencias, negativa posible, responsabilidad y posibles evidencias |
| Un ministro actúa por su cuenta o un implicado denuncia a otros | Motivación, información de cada actor, consecuencias materiales, prueba y reacción al conocerse |

El contexto permitirá distinguir petición legítima, favor personal legal, conflicto de interés, abuso de poder y corrupción. La clasificación dependerá de la actuación concreta y del marco vigente. Poder influir no autoriza a decidir. Las personalidades podrán iniciar intercambios, negarse, cambiar de postura o denunciar. Sus intereses, situación personal, cargo, competencias, necesidades, integridad, relaciones, confianza e influencia determinarán qué intentan. Afinidad, lealtad e integridad tendrán significados distintos. Una persona cercana podrá rechazar una petición corrupta y una corrupta podrá ser desleal. Se conservarán límites de relevancia y frecuencia.

La ampliación acordada se integra en las reuniones existentes: petición o favor, posible contrapartida y respuesta. Puede tratar de apoyar o modificar una propuesta, respaldo público o al partido, desconvocatoria de una movilización, nombramiento, ayuda personal o mejora de la relación. Ambas partes pueden iniciar una oferta económica o no económica, rechazarla, cumplirla, incumplirla o denunciarla. Distinguir acuerdos colectivos legítimos de beneficios privados indebidos. Una promesa no compra automáticamente votos, decisiones de terceros ni desaparición de una protesta; ejecutar mediante el sistema competente. No mostrar cálculos exactos de aceptación o descubrimiento. Reutilizar pocos factores: integridad, ambición, situación económica, relación y oportunidad; la pobreza aumenta solo de forma contextual la receptividad a incentivos económicos, no acredita culpabilidad. La riqueza tampoco inmuniza frente a la corrupción. D-171 añade codicia como rasgo oculto independiente de riqueza, integridad y ambición. D-172 desarrolla el conocimiento limitado y el archivo reservado. [Diseño](inteligencia-y-poder-reservado.md). Aplicar intervalos y semilla para evitar automatismos y contactos repetitivos.

Interior aplica D-150 a solicitudes en ambos sentidos, apoyo público y compromisos políticos o colectivos verificables. Cada acuerdo conserva partes, condición, plazo y visibilidad. Una declaración pública expresa la posición del actor y el resultado legislativo sigue el procedimiento parlamentario. Los pagos privados y los sobornos monetarios quedan pendientes del patrimonio personal, los casos y las garantías correspondientes. [Interlocución de Interior](interior.md#consulta-territorial-y-acuerdos)

## Justicia autónoma y simplificada

Los expedientes, la custodia y los relevos ya están implementados. La multa conserva la obligación en USD en la resolución y el cierre mensual registra el cobro efectivo cuando la cuenta personal la cubre. [Funcionamiento de Justicia](justicia-casos.md#liquidación-de-multas)

El modelo agregado del Ministerio de Justicia aplica las disposiciones constitucionales, la independencia y las garantías. El motor individual aplica ese mismo marco a cada causa y mantiene un resumen de resoluciones públicas relevantes para los nombramientos. [Constitución](constitucion.md) · [Justicia agregada](justicia.md) · [Memoria judicial](justicia-casos.md#memoria-pública-y-nombramientos)

El [diseño de Justicia](justicia-diseno.md#6-casos-judiciales-individuales) concreta tres fases visibles (instrucción, investigación y sentencia) y cuatro resoluciones (libertad, multa, prisión y pena de muerte excepcional si está habilitada). Las vacantes y otras consecuencias se derivan de la resolución, no son nuevas fases o sentencias. Los casos tienen identidad, origen e historial compactos; no se exige simular procedimientos exhaustivos. La Justicia puede actuar contra cualquier personalidad pertinente, con independencia y recursos efectivos, y los medios investigan según sus libertades. Las condenas ajenas al Gobierno no castigan directamente al jugador. La prisión efectiva o ejecución del personaje jugable terminan la partida. Los relevos, retorno probabilístico y archivo de personajes, los avisos con pausa y las peticiones de indulto se concretan en Justicia.

## Fortuna, remuneración y propiedades

Cada personalidad, incluido el jugador, tendrá un patrimonio neto concreto y persistente separado de la tesorería nacional. Profesión, trayectoria, edad y circunstancias personales condicionan el saldo inicial, con semilla de campaña. Para las demás personalidades basta un saldo agregado, sin inventario individual de propiedades; su evolución por ingresos, transferencias, sanciones y actuaciones relevantes es autónoma y sencilla. Los importes disponibles para transferir no pueden exceder los recursos que el modelo les atribuya. Las transferencias conservan origen, destino, fecha, importe y referencia a la operación. Los importes personales se muestran en USD completos (750.000 USD, no 0,750 M USD), mientras Hacienda conserva sus unidades internas y representación habitual, con conversión exacta. D-171 concreta la visibilidad del patrimonio ajeno: «Posición económica» en cinco niveles cualitativos, sin revelar el saldo exacto. Una eventual declaración legal podrá consultarse según el acceso disponible; no imponer un sistema de inteligencia financiera. [Diseño](inteligencia-y-poder-reservado.md#1-posición-económica-y-personalidad). No se requieren cuentas bancarias detalladas, hipotecas, declaraciones fiscales completas ni gastos cotidianos.

El sueldo presidencial es periódico, legal y ligado al ejercicio efectivo del cargo. D-158 sitúa la futura ley en **Hacienda → Legislación → Retribuciones públicas**, con acceso al mismo expediente desde la ficha personal. Importe anual en USD completos desde cero, sin máximo artificial y con edición directa y manejadores de subida y bajada. La modificación exige votación y compatibilidad constitucional, con plazos comunes y aplicación desde su vigencia. La oposición y repercusión pública progresan con la magnitud de la variación, moduladas por el contexto económico, político y social. El ahorro público será el efectivamente obtenido. La edición, la votación, las repercusiones y la calibración legislativa siguen pendientes. [Diseño de remuneración presidencial](hacienda-publica.md#remuneración-presidencial--diseño-pendiente)

### Primera entrega de patrimonio

`GameState.personalFinances` guarda un saldo entero en USD por identificador estable de persona. El jugador abre con los **800.000 USD** que usaba el prototipo y las partidas anteriores preservan su importe existente, incluso si es cero. Para los demás contactos, la apertura provisional suma 4.000 USD, 500 USD por año de edad a partir de los 18 y una variación de 0 a 12.000 USD en pasos de 100, derivada de la semilla y el identificador de campaña y persona. Los contactos nuevos reciben el saldo al detectarse en un cierre o al cargar. La cuenta queda fijada tras el alta. El resto de los factores patrimoniales espera la ampliación de D-156.

El retrato del jugador en la esquina inferior izquierda abre su ficha. Desde **Estado → Presidencia** también se puede abrir mediante el retrato o el saldo de patrimonio. La ficha muestra liquidez y hasta 24 meses de movimientos efectivos con fecha, concepto, origen e importe. Para los demás personajes se guarda únicamente su saldo agregado y privado. Los abonos se derivan de pagos ejecutados por Hacienda y las multas de cobros de una resolución. El cargo de audiencia que ya existía consulta el mismo saldo y conserva sus reglas. Los bienes, inventarios, nuevas contrapartidas privadas y la Opción B de corrupción quedan para sus propias entregas. [Cierre de Hacienda](hacienda-publica.md#sueldo-y-multas-en-el-cierre-mensual) · [Expediente judicial](justicia-casos.md#liquidación-de-multas)

Exclusivamente la ficha del personaje jugable integrará el inventario de propiedades, liquidez, patrimonio total, ingresos y las adquisiciones como recompensa estética, narrativa y de progresión. El catálogo inicial podrá incluir apartamentos, áticos, casas, chalés y mansiones, automóviles y deportivos, embarcaciones y yates, helicópteros y aviones privados. Será pequeño y ampliable. Tanto los ingresos legítimos como los ilícitos podrán dar acceso a bienes. La compra utilizará únicamente liquidez personal y registrará la titularidad. Al valorar el patrimonio se descontará el efectivo entregado para evitar contar dos veces el mismo valor. El lujo por sí solo no demostrará corrupción ni otorgará ventajas políticas arbitrarias.

No habrá menú principal independiente, mapa privado, simulación doméstica, gestión inmobiliaria completa, desplazamientos personales, mantenimiento individual de vehículos ni finanzas personales complejas. La venta ordinaria y negociada y las transferencias quedan aprobadas como diseño D-183 a D-185; la confiscación y otros mecanismos complementarios siguen abiertos. También están por definir categorías, precios, valoración y tratamiento de bienes adquiridos con fondos posteriormente recuperados.

## Libertad y Felicidad

Dos indicadores globales sintéticos aprobados (D-157), distintos de popularidad y estabilidad. **Libertad** representa derechos y garantías efectivas, considerando Constitución, expresión, prensa, circulación, asociación, privacidad, presión policial y funcionamiento judicial real. **Felicidad** representa bienestar general a partir de empleo, poder adquisitivo, seguridad, libertades, confianza institucional, transporte y otros resultados disponibles; incorporar sanidad, educación, vivienda y medio ambiente cuando sus sistemas maduren. No crear estadísticas intermedias innecesarias ni imponer una equivalencia automática entre régimen, felicidad y prosperidad. Usar los mismos datos, históricos y tooltips trazables; no introducir factores futuros ficticios. Pueden influir en cooperación, denuncias, movilización, confianza y actuación institucional, pero no sustituyen hechos y evidencias para decidir culpabilidad. Los pesos iniciales y ubicación de consulta se concretarán al implementar.

## Progresión y dependencias

La trayectoria podrá reunir reputación, relaciones, fortuna, bienes, historial político, escándalos, reconocimientos y consecuencias judiciales. La riqueza no dará la victoria por sí misma. Cada partida conservará sus decisiones y costes personales.

1. Reutilizar identidades estables, [expedientes](iniciativa-y-demandas.md), [canales y memoria política](presidencia-y-sociedad.md) y el calendario.
2. Conectar actos y evidencias con las consultas de autoridad constitucional y las reglas de cargos, empresas, proyectos y legislación ordinaria.
3. Definir con Hacienda las contrapartidas, periodos, autorización y ejecución del sueldo, multas y recuperaciones. Los importes privados nunca serán caja pública disponible.
4. Diseñar el acceso al conocimiento y el tránsito desde el indicador provisional de integridad. No deducir hechos históricos a partir de una puntuación agregada.
5. Validar en campañas guardadas casos secretos con costes visibles, acusaciones sin acreditar, revelaciones tardías, relevos, pagos únicos y patrimonio antes y después de una adquisición.

[Decisiones](decisiones.md) · [Roadmap](roadmap.md) · [Principios](principios-diseno.md)

## Ampliación aprobada — 21 de diciembre de 2026

[Diseño de patrimonio y negociación](patrimonio-y-negociacion.md). D-183 a D-186 concretan mercado procedimental, mapa, negociación y compromisos recíprocos; prevalecen sobre descripciones anteriores incompatibles. No se han implementado todavía.


### Evaluación probabilística por acto (D-187)

Aprobada el 21 de diciembre de 2026 como concreción de D-186. Cada acto de corrupción efectivamente cometido aumenta la real y activa una única evaluación probabilística de aumento de la percibida, incluso si sigue reservado. La probabilidad crece con la corrupción real acumulada. No es una tirada de descubrimiento ni acredita un delito. Usar semilla e identidad estable del hecho, sin repetir al recargar, consultar o ejecutar de nuevo una fase ya contabilizada. Sin procesos diarios adicionales, tercer indicador ni barra de riesgo. La revelación pública es independiente y no repite la erosión ya aplicada.

Referencias iniciales de equilibrado propuestas, no coeficientes definitivos: corrupción real 0–10: 10%; 10–25: 20%; 25–50: 40%; 50–75: 65%; 75–100: 85%. Usar curva progresiva sin saltos; concretar interpolación y momento de lectura del índice antes de implementar. Magnitudes orientativas por gravedad (real / percibida si se activa): leve +1/+0,5; moderada +3/+1; grave +5/+2; muy grave +8/+3 puntos de índice. Validar límites 0–100, acumulación, recuperación y revelación sin duplicidades. Las cifras requieren calibración y aprobación específica; el modelo probabilístico sí queda aprobado.

Advertencia sencilla: «La siguiente acción es ilegal y constituye un acto de corrupción. Su realización aumentará la corrupción real y podría aumentar la corrupción percibida. La acumulación de actos de corrupción incrementa el riesgo de sospechas, investigaciones y consecuencias penales y políticas a corto y largo plazo». No mostrar probabilidades exactas ni información reservada. Mantener el requisito de hechos verificables y ausencia de penalización directa de popularidad por hechos secretos.

## D-188 — Percepción social y límites del descubrimiento judicial

Aprobado por Jorge el 21 de diciembre de 2026. La corrupción percibida es el único de los dos índices que produce consecuencias sociales y políticas directas: popularidad, confianza, intención de voto, apoyo de organizaciones, movilizaciones, pérdida de apoyos parlamentarios y posibles iniciativas de moción de censura conforme a las competencias y reglas vigentes. No activar automáticamente estos acontecimientos por superar un umbral; usar los motores correspondientes cuando existan. La corrupción real nunca entra directamente en esos cálculos ni revela al público información reservada. Es indicador de conducta real para el jugador y referencia interna para posibles descubrimientos de hechos concretos, conforme a D-187. Los costes materiales efectivos de actos corruptos pueden afectar a la economía y a los servicios, y la sociedad reaccionar a resultados observables, no al índice real. Los participantes pueden reaccionar a hechos que conocen personalmente, sin trasladar ese conocimiento automáticamente a toda la sociedad.

La Justicia y la prensa no son omniscientes: no garantizar el descubrimiento de todos los actos, ni siquiera con corrupción real muy alta, campañas largas o instituciones eficaces. Algunos hechos pueden permanecer desconocidos para siempre. Investigar hechos verificables, indicios y pruebas concretos, no condenar por puntuación real o percibida. No imponer cuotas de descubrimiento ni inmunidad artificial a casos graves. Un solo caso grave suficientemente acreditado puede terminar en condena de prisión y final de partida según las reglas judiciales vigentes, aunque los demás actos sigan ocultos y la percepción pública sea baja. Mantener las escalas judiciales aprobadas, independencia, garantías y ejecución efectiva; reconciliar repercusiones públicas para no duplicar el mismo daño. D-188 precisa D-118, D-186 y D-187; no modifica código ni autoriza adelantar corrupción, elecciones avanzadas, movilizaciones o censura parlamentaria.
