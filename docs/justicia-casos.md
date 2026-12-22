# Casos judiciales y trayectorias personales

La segunda fila de Justicia reúne **Casos judiciales** y **Personalidades encarceladas**. Interior ofrece **Órdenes de detención** en Legislación. La agenda, la ficha personal, los mensajes y la crónica enlazan el mismo expediente. La lista agrupa las causas abiertas y permite consultar las resueltas que siguen conservadas. La sección de custodia distingue detención provisional, prisión efectiva y custodia por condena capital.

La pestaña **Casos judiciales** de la ficha común consulta por identidad los expedientes conocidos y la memoria pública conservada. El botón **Ver expediente** abre la vista original de Justicia. La custodia y la liquidación se leen del expediente vigente y el archivo muestra únicamente lo conservado. [Ficha de personalidad](personalidades.md#casos-judiciales)

## Hechos, expedientes y publicidad

`justice/cases/` registra un hecho o indicio con identidad, ámbito y persona, conserva el cargo asociado y distingue la conducta interna, el rastro, la prueba acumulada, la acusación y las fechas en que la información llega al jugador y a la prensa. La información comunicada describe diligencias y resoluciones mediante hechos conocidos. La interfaz mantiene reservadas las probabilidades, la verdad interna y los desgloses probatorios. Las fichas de personas, los enlaces y los avisos comparten la misma comprobación de conocimiento.

El origen autónomo consulta el perfil judicial del país jugable, la actividad de la persona y, para atestados de delitos contra las personas, el registro territorial de Interior. En las personalidades simuladas, la oportunidad, la integridad y la semilla pueden originar conductas reales dentro de la partida. En el personaje jugable, las revisiones de gestión, las denuncias en contextos de conflicto parlamentario y los informes reservados solo pueden originar indicios. Sus diligencias pueden hacerse públicas y tener repercusiones mientras la causa sigue abierta. El grado de prueba se evalúa con las garantías y la independencia vigentes. Los indicios de una conducta inexistente quedan por debajo del umbral de acusación y de condena.

La apertura de un caso nuevo por una conducta real del jugador exige cotejar su origen con el sistema que registró la acción. La denuncia de una audiencia usa el turno, el interlocutor, la fecha, la materia y la acción que consta en la interacción. El motor conserva ese vínculo y evita abrir dos causas por la misma acción. Una sospecha abierta puede coexistir con la investigación de una actuación documentada. Futuros orígenes podrán incorporarse a la misma entrada aportando su referencia estable y su validación en el sistema propietario. La comprobación se aplica a nuevas aperturas y respeta los hechos de expedientes ya guardados.

La primera revisión ordinaria se habilita el día 75. Cada mes tiene un día reproducible entre el 7 y el 23 para observar una oportunidad. En condiciones estables la posibilidad mensual ronda el 27–30 %, con variación por independencia y estabilidad. Una persona con expediente activo queda fuera de otra apertura ordinaria y la selección respeta un margen de 18 meses desde su última apertura. Las denuncias fundadas vinculadas a otros sistemas conservan su propio origen. El catálogo incluye terrorismo para cuando un sistema aporte hechos de esa categoría. La afiliación o ilegalización carecen de efectos automáticos sobre el catálogo de causas.

La prensa puede descubrir una causa en dos oportunidades, a los 5 y 18 días, según el alcance de su rastro, la relevancia y la libertad de prensa. Las sentencias de prisión y capital se comunican públicamente. La cobertura identifica la redacción cuando procede. Las repercusiones iniciales del Gobierno requieren publicidad y vínculo con el titular o con el ejercicio del cargo. Para las investigaciones del jugador, el alcance político se modula por gravedad, atención a Justicia y libertad de prensa. Una exoneración pública posterior puede aliviar una polémica conocida. Las publicaciones y avisos usan referencias estables y un único efecto por etapa.

## Procedimiento y autoridad

El reloj diario avanza las tres fases visibles **Instrucción**, **Investigación** y **Sentencia judicial**. La capacidad del corte regional, los recursos de tribunales y Fiscalía y la independencia moderan el avance. Se usan también los refuerzos territoriales efectivos de D-163 y D-164. La instrucción requiere entre 7 y 16 unidades de trabajo y la investigación entre 25 y 107 según el hecho. El avance diario se acota entre 0,24 y 1,36. Una reducción de financiación puede dilatar diligencias conservando los hechos, la prueba ya reunida y el expediente. Las garantías afectan el umbral probatorio.

La resolución puede ser libertad, multa, prisión o pena de muerte. El archivo, la absolución o el fallecimiento previo a sentencia se representan mediante el resultado de libertad con su motivo. La multa se expresa en USD completos y conserva el saldo pendiente en la resolución.

La orden de detención precede a su ejecución. Interior puede adelantar la ejecución de una orden judicial vigente. La orden ejecutiva excepcional requiere garantías suspendidas, independencia judicial distinta de plena, facultades reforzadas vigentes de seguridad ciudadana, acusación ya formalizada y la competencia ejecutiva efectiva. La custodia provisional judicial se limita a 14, 24 o 36 días según garantías. La ejecutiva se limita a 7 días y puede levantarse si persiste la autoridad. Un cambio normativo puede acortar o extinguir esa custodia.

Las penas de prisión combinan gravedad y severidad legal. El ingreso ordinario está previsto a tres días de la sentencia. Las penas indefinidas solo proceden según su marco vigente y la ficha señala si existe revisión. La pena capital requiere el artículo 28, ley penal expresa, categoría grave elegible y prueba suficiente, y se comprueba de nuevo antes de ejecutar. Hay un plazo inicial de 42 días y se genera una petición de conmutación. Su revisión dispone de un margen propio y las restricciones a la difusión determinan si se comunica también en público. El régimen ampliado de indulto permite la actuación de la autoridad ejecutiva competente. El régimen reglado conserva su revisión institucional. La ficha explica los requisitos de las actuaciones bloqueadas.

## Liquidación de multas

El cierre mensual toma las multas pendientes de personas vivas y comprueba su saldo privado tras el abono efectivo del sueldo, si le corresponde. La primera entrega liquida obligaciones completas que el saldo cubre en conjunto. Cuando varias multas concurren y la cuenta es insuficiente, conserva el pendiente de todas. El cierre siguiente vuelve a comprobar la disponibilidad. El cobro parcial, la prioridad entre obligaciones, otras frecuencias de reintento y el tratamiento del patrimonio tras fallecimiento quedan por decidir.

El importe que sale de la cuenta personal se resta del pendiente de la misma resolución y se registra una sola vez en Hacienda como **Multas judiciales**, con referencia al expediente. Para las causas conocidas, la ficha muestra **Impuesta**, **Cobrada** y **Pendiente**. La cifra cobrada se deriva del importe impuesto menos el saldo pendiente. La liquidación conserva los permisos de consulta y los estados de publicidad e información del caso. [Contrapartidas y unidades de Hacienda](hacienda-publica.md#sueldo-y-multas-en-el-cierre-mensual)

## Cargos, custodia y continuidad

La detención provisional suspende actuaciones incompatibles. Al ingresar por condena o fallecer, la identidad abandona los cargos incompatibles y conserva su ficha histórica. El motor de personal cubre representaciones y deja vacantes los puestos de nombramiento ejecutivo. Las jefaturas usan las transiciones constitucionales. Las direcciones empresariales siguen su relevo ordinario y las agendas y compromisos se concilian según disponibilidad y competencia.

Las visitas penitenciarias reutilizan la agenda discreta y la acción personal de escucha. Las reservas se validan de nuevo al llegar el turno. Una vez en libertad tras cumplir condena se sortea un único resultado reproducible entre retirada, reserva y recuperación de una representación elegible. Los pesos iniciales 50/35/15 cambian con la edad, ambición, gravedad, relaciones e influencia. Los cargos ministeriales vuelven a cubrirse por nombramiento. Los antecedentes públicos relevantes pueden reavivar una controversia si se nombra de nuevo a la persona.

Los avisos de investigación o sentencia contra el jugador, escándalos graves del Gobierno y peticiones relevantes de clemencia usan la agenda y pausan los dos modos de reloj. El ingreso efectivo en prisión por sentencia y la ejecución del personaje cierran la campaña. Se guarda el motivo y se muestra la trayectoria disponible. La condena capital en espera conserva un margen para actuar. La continuidad electoral sigue su diseño propio. [Partido, oposición y final](partido-oposicion-y-final.md)

## Memoria pública y nombramientos

La reacción al nombramiento se basa en el antecedente público con más peso en ese momento. La gravedad del asunto se combina con la naturaleza de la resolución. Una investigación grave o una causa destacada cerrada por falta de prueba pesan menos que una condena. La exoneración puede consultarse y tiene peso cero. El indulto y la conmutación atenúan el recuerdo de la condena. La atención actual a Justicia y la libertad de prensa modulan la repercusión. La valoración disminuye linealmente desde la resolución pública, o desde la divulgación en una causa abierta, hasta llegar a cero a los 96 meses. Un nombramiento posterior conserva la fecha original.

La ficha personal y la propuesta de cartera muestran la advertencia y sus factores. Si el nombramiento se produce, la crónica enlaza el antecedente y las consecuencias usan el canal ordinario de repercusiones. La elegibilidad sigue su consulta habitual. Una causa reservada puede seguir su curso sin añadir un castigo público al nombramiento.

## Conciliación y guardado

La actividad judicial individual usa una parte de la capacidad ordinaria. En el cierre penitenciario las entradas y salidas identificadas se cubren primero dentro de los flujos agregados. Si los superan se concilia la diferencia y se preserva el número de personas que siguen bajo custodia. Una custodia continua que cambia de régimen se registra como una sola entrada y una sola salida. Las plazas físicas, la dotación y los servicios comparten los inventarios y cuentas de Justicia. No se retienen series nuevas por persona.

El guardado conserva expedientes activos, ocupantes, obligaciones pendientes, condenas del jugador, sentencias capitales y condenas públicas de especial gravedad vinculadas al Gobierno. El resto de causas cerradas conserva su detalle durante 36 meses desde su última resolución o actuación de custodia. Al caducar el detalle, las condenas públicas y las causas públicas destacadas que aún tienen relevancia pasan a un registro compacto. Guarda el identificador de caso y persona, categoría, gravedad, desenlace público, fecha y clemencia pública si existe. El mismo enlace abre la resolución resumida. Cumplido su plazo, el registro deja de retener la identidad salvo que otra referencia siga vigente. La reserva sin actividad mantiene su revisión a los 24 meses. Las partidas anteriores conservan sus expedientes tal como se guardaron y aplican este ciclo al avanzar.

## Verificación de la implementación inicial

Las [pruebas de casos](../src/game/justice/cases/cases.test.ts) recorren las fases, las resoluciones, la autoridad, los relevos, la agenda, ambos relojes y la persistencia. El [ensayo de campaña](../scripts/check-judicial-campaign.mjs) recorre días reales del motor, reconoce los avisos y registra puntos a los 5, 10 y 30 años. Registra frecuencia, resoluciones, custodia, relevos, pausas, registros y tamaño de guardado.

TypeScript, la compilación y las 285 pruebas de la suite completa pasaron, incluidas las regresiones de D-164.

| Semilla | Aperturas a 5, 10 y 30 años | Máximo activo | Expedientes retenidos al año 30 | Tamaño judicial al año 30 | Guardado comprimido |
| --- | ---: | ---: | ---: | ---: | ---: |
| 42 | 15 · 34 · 98 | 9 | 52 | 41.467 bytes | 2.915.447 bytes |
| 731 | 15 · 31 · 131 | 14 | 48 | 39.043 bytes | 2.918.995 bytes |

El primer expediente apareció el 15 de octubre de 2027 para la semilla 42 y el 17 de marzo de 2027 para la semilla 731. A 30 años hubo 37 y 65 resultados de libertad, 34 y 31 multas, y 26 y 34 sentencias de prisión. La pena capital carece de habilitación en la apertura. Los escenarios dirigidos comprobaron la sentencia excepcional, el margen de petición, la reforma que impide su ejecución y los dos cierres judiciales de campaña. El elenco activo total al año 30 era de 724 y 695 personas. Incluye la evolución de los sistemas de personal y empresas de la campaña.

En Chromium a 1366 × 768 y 1920 × 1080 se comprobaron las dos pestañas, los retratos, la reserva de información, la consulta desde Interior, la agenda de visitas, el aviso con pausa y la pantalla de fin de partida recuperada del guardado.

## Verificación de la consolidación

Los escenarios controlados comprueban las aperturas ordinarias y por informe reservado, la denuncia contra el jugador con cobertura y exoneración y la resolución de una conducta registrada durante una audiencia mientras sigue abierta una sospecha. También cubren la igualdad de la valoración antes y después del archivo, el descenso del peso entre los meses 48 y 72, su caducidad en el mes 96 y la conservación de la identidad mientras tenga referencias. Los casos previos sin registro de origen se vuelven a cargar para comprobar que conservan las sentencias y los finales aplicables. [Pruebas de casos](../src/game/justice/cases/cases.test.ts)

Pasaron TypeScript, la compilación y las 291 pruebas de la suite completa. En Chromium se cargó un guardado con un antecedente de 48 meses a 1366 × 768 y a 1920 × 1080. La crónica y la ficha personal abrieron la misma resolución pública resumida.

## Repercusiones judiciales públicas y multas excepcionales

Una apertura pública relevante y los nuevos indicios relevantes se registran por separado. El cambio administrativo de fase sin novedades no genera la segunda penalización. La repercusión directa usa el motor común de opinión, con una huella que se atenúa linealmente; noticia, registro reciente y desglose de popularidad comparten la referencia al expediente. No hay un ajuste automático presidencial por causas reservadas ni por casos ajenos al Gobierno. Importan la responsabilidad institucional, el vínculo con el cargo y el contexto de prensa. Los precedentes conservan su memoria aunque desaparezca la huella temporal.

| Etapa pública relevante | Presidente (pp) | Ministro (pp presidenciales) | Huella |
| --- | ---: | ---: | ---: |
| Apertura | −3 a −5 | −1 a −3 | 90 días |
| Nuevos indicios | −3 a −5 | −1 a −3 | 180 días |
| Archivo por insuficiencia | +2 a +4 | +1 a +2 | 90 días |
| Absolución completa | +6 a +12 | +3 a +6 | 180 días |
| Multa leve | −5 a −8 | −2 a −4 | 180 días |
| Multa moderada | −9 a −14 | −4 a −8 | 365 días |
| Multa grave | −15 a −20 | −8 a −12 | 730 días |
| Prisión por delito grave | −20 a −25 | −10 a −15 | 730 días |

Referencias de equilibrio para notoriedad suficiente, con límites naturales entre 0 y 100. Gravedad leve <0,40; moderada de 0,40 a <0,75; grave de 0,75 a 1,00. Las penas no se acumulan por una misma sentencia. La huella que deja la condena consolida el perjuicio aún vigente de las fases anteriores y la variación aplicada al dictar sentencia; la cifra publicada es solo esa nueva variación, con el límite natural del indicador. La absolución reconcilia el perjuicio vigente, sin contarlo dos veces, y admite hasta 4 pp adicionales (2 pp por un ministro). Una salida de prisión no equivale a una absolución. El ingreso efectivo, no la fecha de la sentencia, activa el final presidencial o el cese ministerial correspondiente.

La multa ordinaria conserva el umbral general de referencia de 0,62, modulado por la severidad penal. Existe una excepción para delitos económicos e integridad pública hasta gravedad 1,00 cuando la severidad vigente lo admite; no es obligatoria y la prisión sigue siendo admisible para el delito grave. La resolución usa las mismas reglas de prueba para cualquier persona. El importe aumenta con la gravedad y se conserva en USD completos hasta su liquidación ordinaria. En Debug la multa excepcional usa el importe del motor.
