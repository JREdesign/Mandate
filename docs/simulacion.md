# Modelo de simulación

## Comportamiento actual

La campaña jugable se desarrolla en España desde el Gobierno. Los módulos políticos y cívicos conectan elecciones, pactos, leyes, opinión, personalidades, agenda y comunicaciones. El PIB, la población, el empleo y el desarrollo de España se calculan a partir de las 19 grandes regiones. Cada mes cambian sus cohortes, su empleo y la capacidad y producción de sus actividades. La simulación mundial conserva sus agregados y los acontecimientos pueden repercutir en la demanda y los precios de España. La cuenta fiscal de las medidas y la proyección del gasto ministerial utilizan los mecanismos actuales. [Arquitectura](arquitectura.md) · [Economía territorial](economia-territorial.md)

El prototipo español incorpora sondeos, circunscripciones, reparto de escaños y renovación electoral con relevo inmediato cuando corresponde. Sus fórmulas electorales son provisionales. Las obras públicas tienen cobertura de sus hitos y repercusiones diferidas por colectivo. Industria y Transporte generan iniciativas a partir de los balances y las obras. [Elecciones](#futuro-sistema-electoral) · [Construcción](construccion-infraestructuras.md#crónica-y-reacción-social) · [Iniciativas](iniciativa-y-demandas.md) · [Roadmap](roadmap.md)

## Diseño de destino

Las orientaciones aprobadas, los parámetros abiertos y las ampliaciones reservadas tienen su estado en el [registro de decisiones](decisiones.md) y el [roadmap](roadmap.md).

### Escenario único

Todas las partidas nuevas empiezan el **1 de enero de 2027**. España es el primer país jugable. La campaña usa referencias fechadas para la economía y para el inventario físico y distingue los datos estimados y los parámetros de simulación. Después del inicio, los acontecimientos y las decisiones producen una historia propia. [Economía](economia-territorial.md#datos-de-partida-y-conciliación) · [Inventario físico](recursos-energia-medioambiente.md#inventario-español-y-fuentes)

### Profundidad e incorporación de territorios

El país jugable y los territorios incorporados dispondrán de economía regional, población, empleo y cualificación, actividades productivas, recursos, energía, empresas destacadas, presupuestos, ciudades e infraestructuras. La profundidad incluye representantes, instituciones, personalidades, organizaciones y opinión pública.

El resto del mundo evolucionará con agregados. Puede incluir PIB y crecimiento, población, inflación, deuda, tecnología, estabilidad, capacidad militar, producción, recursos estratégicos, comercio, gobernantes, relaciones y acontecimientos. Se actualiza a ese nivel mientras el detalle regional de un territorio extranjero puede permanecer almacenado.

Al incorporar un territorio, su estado detallado debe reflejar la evolución económica, demográfica y política desde el inicio. La activación utilizará las referencias iniciales y las tendencias transcurridas. Las reglas específicas para control, ocupación, soberanía, anexión e integración económica y administrativa quedan abiertas. Un cambio de control cartográfico es una transición del mapa. La incorporación efectiva requiere resolver esas otras dimensiones.

### Territorio y agregación nacional

La unidad principal será la gran región, principalmente la comunidad autónoma o una división equivalente en España. Las provincias y otras subdivisiones sirven para el control, la geografía y la localización de actividades, recursos, ciudades e instalaciones.

Cada gran región puede evolucionar en población, población activa, empleo, paro, cualificación, PIB, PIB por habitante, crecimiento, desarrollo y producción. Los cortes incluyen generación, consumo, extracción, reservas, emisiones y presión ambiental. Las fichas regionales reúnen obras e infraestructuras estratégicas. Las empresas, la opinión territorial detallada y los representantes regionales siguen en el [roadmap](roadmap.md). [Infraestructuras](construccion-infraestructuras.md#interfaz-y-límites)

| Indicador nacional | Base territorial |
| --- | --- |
| Población y producción | Sumas de poblaciones y producciones en unidades comparables. |
| PIB y PIB por habitante | Suma de valor añadido regional e impuestos netos sobre los productos. El PIB por habitante divide ese total por la población. |
| Desempleo | Total de personas desempleadas dividido por el total de población activa. |
| Reservas de un recurso | Suma de existencias territoriales del mismo recurso. |
| Otros índices y tasas | Ponderación o denominador según lo que represente cada indicador. |

La agregación utiliza un nivel territorial por cálculo. La actividad urbana y provincial contribuye dentro de su región para evitar duplicidades. Las decisiones podrán cambiar la especialización de cada territorio.

### Representación territorial

Cada gran región tendrá un representante acorde con sus instituciones, como un presidente regional, gobernador o delegado. Usará el sistema de personalidades y podrá tener cargo, partido, ideología, intereses territoriales, influencia, relación con el gobernante y capacidad de iniciativa. Puede solicitar citas e inversiones, apoyar decisiones, manifestar descontento o generar noticias. Sus competencias dependen de la organización territorial y constitucional.

La primera versión se centra en esas figuras. Los gobiernos municipales, las alcaldías, los parlamentos regionales completos y los gabinetes territoriales quedan fuera de ese primer alcance.

### Producción y especialización

El catálogo productivo tendrá un detalle intermedio. La referencia de alrededor de un centenar de actividades y productos es orientativa. Estas familias sirven para organizar el diseño y sus competencias ministeriales.

| Familia | Actividades orientativas | Ámbito ministerial |
| --- | --- | --- |
| Agricultura, ganadería y pesca | Cultivos, ganadería, alimentos primarios, pesca, acuicultura y explotación forestal. | Agricultura. |
| Industria convencional | Minería, siderurgia, metalurgia, automoción, maquinaria, química, alimentación, materiales de construcción y manufacturas. | Industria. |
| Comercio y servicios | Comercio, turismo, hostelería, banca, seguros, servicios profesionales, transporte, logística y entretenimiento. | Economía como visión de conjunto y la cartera competente en cada actividad. |
| Energía | Combustibles, generación eléctrica y otras actividades energéticas. | Industria ofrece el cuadro energético y el seguimiento de instalaciones y extracción. |
| Alta tecnología | Inteligencia artificial, robótica, sector aeroespacial, aeronáutica avanzada, semiconductores, computación cuántica, biotecnología, tecnología médica, telecomunicaciones, ciberseguridad, software, baterías, automatización, materiales avanzados y tecnología militar avanzada. | Ciencia como cartera principal. |
| Construcción | Edificación residencial, comercial, industrial e infraestructuras. | Vivienda, Transporte y las carteras responsables de las instalaciones. |

Las actividades comparten un modelo general. Según su naturaleza, pueden registrar capacidad, producción, demanda, puestos y necesidades por cualificación, productividad, competitividad, materias primas, energía, tecnología, valor añadido, comercio, propiedad, fiscalidad, subvenciones e impacto ambiental. Cada actividad puede surgir, crecer, reducirse o desaparecer. Su presencia en varios menús referencia la misma actividad.

La alta tecnología debe poder crear industrias y empresas, cambiar la estructura productiva, generar empleo cualificado y aumentar la productividad. La capacidad del sector de la construcción condicionará la transformación territorial y los proyectos ubicados en el mapa.

### Empresas, intervención y propiedad

El tejido empresarial se modelará de forma agregada y contará con empresas destacadas. Cada una tendrá una identidad única, aunque opere en varios territorios. Sus datos podrán incluir nombre, logotipo, actividad, origen, presencia territorial, propiedad, empleados, facturación, situación económica, influencia y dirección. El representante se integra como personalidad para negociar, solicitar reuniones o aparecer en acontecimientos. La facturación se registra separada del valor añadido. La producción de las empresas destacadas forma parte del agregado de su actividad.

Las actividades podrán expandirse o contraerse por iniciativa de las empresas según sus condiciones productivas. La siguiente fase toma como referencia provisional una empresa destacada por actividad económica nacional, una vez que su relevancia lo justifique. La dirección podrá proponer inversiones, solicitar apoyo y expresar posiciones públicas. La formación de sindicatos y organizaciones sectoriales dependerá de la actividad y el marco jurídico. El empleo y el valor añadido pertenecen al agregado territorial existente.

El jugador podrá intervenir sobre sectores y empresas concretas según sus competencias. Los instrumentos acordados incluyen subvenciones, exenciones fiscales, nacionalizaciones y privatizaciones. También se contemplan como líneas por definir los impuestos especiales, las participaciones, los préstamos, los rescates, la regulación y liberalización, las restricciones, los aranceles, los incentivos a la exportación, el apoyo a la investigación y la atracción de inversión extranjera. Las actuaciones que requieran aprobación legislativa seguirán la vía del artículo 7 vigente. Las demás dependerán de las competencias del Ejecutivo. Se reutilizarán mecanismos entre actividades. [Marco económico constitucional](constitucion.md#marco-económico-y-fase-de-empresas)

La propiedad puede ser pública, privada o mixta. Las nacionalizaciones y privatizaciones cambian la estructura de propiedad y pueden alterar el tesoro, los ingresos recurrentes, las responsabilidades del Estado y el grado de control. La gestión, la competencia, la regulación, la corrupción, la inversión y el contexto condicionan los resultados. El método de valoración, la adquisición y las participaciones quedan por definir.

### Recursos y abastecimiento

Los recursos naturales tienen efectos económicos, industriales, territoriales y geoestratégicos a través de su extracción y suministro.

| Familia | Ejemplos |
| --- | --- |
| Energéticos | Petróleo, gas natural, carbón y uranio. |
| Minerales industriales | Hierro, cobre, bauxita, zinc, níquel, estaño, plomo y manganeso. |
| Minerales estratégicos | Litio, cobalto, tierras raras, grafito y wolframio. |
| Metales preciosos | Oro, plata y platino. |
| Minerales no metálicos | Caliza, yeso, fosfatos, potasa, sal y arena industrial. |
| Renovables y naturales | Agua dulce, bosques, suelo agrícola y recursos pesqueros. |
| Potencial energético | Solar, eólico, hidroeléctrico, geotérmico y biomasa. |

El petróleo y el gas tienen especial importancia para la seguridad energética. Los recursos agotables distinguen reserva explotable, capacidad y producción. El agotamiento reduce o detiene la extracción. En los renovables se simulan existencias y regeneración o se conservan dotaciones, según el recurso. Los contratos, las sanciones y el descubrimiento de reservas quedan para fases propias.

La producción depende de insumos adecuados. El hierro abastece a la siderurgia, el petróleo al refino y la petroquímica, el gas a generación e industria, el litio a las baterías, el cobre a la actividad eléctrica y electrónica, los fosfatos a los fertilizantes, la madera a las industrias forestales y el uranio a la generación nuclear. Estas cadenas se simulan a nivel agregado. Los déficits afectan a la producción y a la contratación.

El suministro se reparte automáticamente. Las importaciones cubren demanda hasta sus techos de disponibilidad, y los excedentes se exportan hasta el límite exterior. El cierre mensual separa electricidad, combustibles, consumo final y dependencia energética. La electricidad puede abastecer a un territorio distinto del que la genera.

Las instalaciones son entidades persistentes con conservación y cinco niveles de modernización. Usan la mano de obra de su propia actividad y su producción física determina el valor añadido que se registra en ella. Emisiones y presión local derivan de la operación. Sus cambios afectan a la atracción territorial, las inquietudes y las noticias. Ya se puede construir, modernizar y rehabilitar instalaciones compatibles. La propiedad y la integración presupuestaria del mantenimiento quedan pendientes. [Recursos, energía y medio ambiente](recursos-energia-medioambiente.md) · [Construcción](construccion-infraestructuras.md)

### Trabajo, cualificación y migraciones

La población activa es un recurso dinámico y limitado. Las regiones registrarán población activa, empleo, paro, puestos, demanda laboral y trabajadores disponibles. Existirán tres niveles de cualificación.

1. Sin cualificación.
2. Cualificación media.
3. Cualificación alta.

Las necesidades se definen por actividad. Agricultura y construcción pueden combinar niveles, la industria usa perfiles técnicos y la alta tecnología y la investigación necesitan más cualificación alta. Los coeficientes concretos siguen abiertos. Puede haber paro agregado y escasez de ciertos perfiles al mismo tiempo. La contratación, la movilidad y la asignación serán automáticas, con modelos agregados. La ocupación de un trabajador se computa una sola vez.

La cualificación evoluciona con la educación, la formación profesional y universitaria, la investigación, la capacitación, los movimientos migratorios, las jubilaciones, las nuevas generaciones, los salarios y las oportunidades. El cambio gradual de competencias puede favorecer o limitar el desarrollo de actividades.

La política migratoria conecta demografía, cualificación, empleo, producción, vivienda, servicios, integración e inquietudes. La entrada de población y la incorporación efectiva al empleo son pasos distintos. La inmigración puede atender vacantes según volumen, perfiles disponibles y circunstancias. Los salarios, las oportunidades y la situación institucional también influyen en la salida o retención de talento y en los efectos de una política.

### Ciudades y obras sobre el mapa

Las ciudades ganarán o perderán población y podrán cambiar entre categorías. Influirán empleo, actividad, vivienda, desarrollo, infraestructuras, servicios, energía, agua y movimientos demográficos. Los símbolos de capitales y sedes especiales podrán conservarse por su función. Los umbrales de ciudad pequeña, mediana y grande siguen abiertos. Los movimientos internos redistribuyen población y las ciudades forman parte de la demografía regional.

La fundación de localidades es una ampliación futura. Una localidad fundada empezará como un núcleo pequeño y su evolución dependerá de las mismas condiciones territoriales y demográficas.

La obra estratégica ya se emplaza en el mapa para autovías, alta velocidad, aeropuertos, puertos, instalaciones energéticas, minas y canteras. El catálogo podrá ampliarse a otros servicios e instalaciones. Las líneas se aprueban tras validar los tramos y sus enlaces de acceso. El efecto territorial surge de la utilidad de la red operativa después de la entrega.

El tamaño y la complejidad determinan el volumen de trabajo. El plazo depende de financiación, materiales, mano de obra y cualificación y de la efectividad de la cartera. Las obras simultáneas compiten por capacidad dentro de las regiones afectadas. Las cuadrillas temporales vuelven al conjunto disponible cuando se suspende o termina la obra. Los empleos operativos pertenecen a la actividad económica correspondiente. [Construcción y fórmulas](construccion-infraestructuras.md)

### Economía pública

Los ingresos y gastos públicos se conectarán con la actividad, el empleo, la fiscalidad, las leyes y las decisiones del Gobierno. Las ayudas, exenciones, nacionalizaciones, privatizaciones e inversiones deben tener efectos presupuestarios. Una empresa pública podrá producir beneficios o pérdidas. El modelo de ingresos, gastos, asignaciones ministeriales, financiación, déficit, deuda y tesorería sigue pendiente de debate. La interfaz permitirá gobernar ese conjunto con información agregada.

### Constitución y organización del Estado

La Fase 5 organiza la Constitución en 34 artículos con alternativas excluyentes y un perfil inicial por país. España tiene como regla inicial la aprobación por dos tercios de la cámara. Las reformas pueden cambiar esa regla y los demás artículos mediante el procedimiento en vigor antes de la reforma. Las potestades para aprobar leyes, constituir un Gobierno y reformar la Constitución se consultan por separado.

El Gobierno, la agenda, el Parlamento y las elecciones consultan los artículos aplicables. Formas de designación, legislatura y mandato tienen efectos diferenciados. Las libertades afectan al reconocimiento jurídico, a las actuaciones públicas de los actores y a la movilidad agregada. La cobertura ordinaria de hechos públicos sigue disponible bajo cualquier marco de prensa. La entrada en vigor cambia las competencias y las disposiciones. La ejecución material, la propiedad, el cumplimiento de los derechos y su impacto social evolucionan a través de sus propios sistemas. [Constitución](constitucion.md)

### Integración política y social

Una decisión puede pasar por propuesta, aprobación, entrada en vigor y aplicación efectiva. En el modelo acordado, la ley ordinaria entra en vigor al aprobarse y su aplicación progresa según sus recursos y las condiciones del país. Una obra puede generar expectativas al aprobarse y cambiar la accesibilidad solo cuando se pone en servicio. Cada cambio material se registra una vez y puede originar distintas lecturas o reacciones.

| Plano | Qué representa |
| --- | --- |
| Cobertura mediática | Cómo se conoce e interpreta públicamente un hecho, según su visibilidad, relevancia y alcance. |
| Reacción inicial | Cambios de atención, apoyo, rechazo o confianza entre los actores afectados. Puede ser inmediata o diferida y responder a expectativas. |
| Consecuencias materiales | Resultados efectivos en los sistemas que ejecutan o reciben la decisión. Pueden tardar meses o años y cambiar la valoración inicial. |
| Memoria política futura | Valoraciones de hechos y resultados relevantes que persisten por colectivos, con un plazo propio e independiente de la crónica. |
| Comportamiento electoral | Preferencias, participación y voto. Su futura revisión incorporará la situación presente y la trayectoria política acumulada. |

Un mismo hecho puede activar varias de estas dimensiones cuando exista una causa identificable para cada una. La crónica, el gabinete y las organizaciones pueden comunicar el resultado sin volver a aplicar sus efectos. La memoria futura podrá actualizar una valoración cuando cambien los resultados observados. [Presidencia y sociedad](presidencia-y-sociedad.md) · [Integración técnica](arquitectura.md#integración-entre-sistemas)

Las derrotas efectivas aplican al confirmar el resultado una pérdida directa de popularidad de 5 a 10 puntos por ley y de 25 a 30 por reforma constitucional. Los actores implicados valoran el resultado según su posición, compromiso e intereses. La reacción diferida de los colectivos se vincula al asunto y al expediente. [Derrotas parlamentarias](constitucion.md#derrotas-parlamentarias)

### Iniciativas y respuesta del Gobierno

Al cerrar el mes, los detectores de Industria y Transporte buscan carencias, riesgos y oportunidades coherentes con los balances y las obras. La competencia del emisor ajusta la relevancia y su relación con la Presidencia influye en el tono. Un expediente puede seguir en consideración, entrar en ejecución o cerrarse por resultado, retirada o caducidad. La frecuencia y el enfriamiento dependen del calendario de juego. Las futuras reacciones de otros actores reutilizarán esos expedientes y su relación con las inquietudes. [Iniciativas](iniciativa-y-demandas.md)

Los resultados de una decisión, los cambios del país y los problemas persistentes pueden originar iniciativas contrapuestas. La actuación o la inacción del Gobierno puede cambiar la situación y dar pie a otras demandas, conversaciones o reacciones públicas si los afectados tienen motivos para intervenir. El estado de la situación determina el resultado del expediente, incluida su resolución por una vía distinta de la recomendada. [Iniciativa y demandas](iniciativa-y-demandas.md)

### Futuro sistema electoral

El sistema electoral tendrá una fase propia para revisar y desarrollar los siguientes aspectos del prototipo.

El prototipo actual consulta el reconocimiento de partidos, el régimen electoral y el sufragio para determinar si puede renovar la cámara. La duración parte del inicio de la legislatura. La ausencia de candidaturas suspende el calendario hasta que pueda recuperarse con el marco vigente.

En las designaciones electorales, el resultado determina quién gobierna desde la jornada electoral. La victoria del partido del jugador permite la continuidad o la toma de posesión si el mandato lo permite. Una derrota le retira la autoridad ejecutiva y conserva su identidad. El jugador puede seguir avanzando la partida. Los pactos y mayorías siguen rigiendo la aprobación de medidas y la formación detallada de gobiernos queda pendiente. [Gobierno y calendario](constitucion.md#gobierno-jefaturas-y-calendario)

- Presentación de candidaturas y requisitos para concurrir.
- Campañas, programas, promesas y encuestas.
- Intención de voto, participación, abstención y comportamiento electoral, incluida la distribución territorial del voto.
- Sistemas electorales de distintos países, formación de gobiernos y continuidad de la partida desde la oposición.

La situación presente y la trayectoria política acumulada podrán influir en el voto y la participación. El diseño distinguirá estas señales antes de definir cómo se relacionan.

| Concepto | Qué representa |
| --- | --- |
| Popularidad presidencial | Valoración del gobernante. |
| Satisfacción ciudadana | Valoración de la situación o la gestión en un asunto. |
| Afinidad ideológica | Cercanía a posiciones y propuestas en distintas dimensiones políticas. |
| Confianza política | Expectativa de fiabilidad de dirigentes, partidos o instituciones. |
| Memoria política | Valoración acumulada de decisiones y acontecimientos relevantes para un colectivo. |
| Intención de voto | Preferencia electoral estimada en un momento dado. |

Los sondeos, los ministros, los dirigentes del partido, los medios y el jefe de gabinete podrán ayudar a interpretar el apoyo electoral. El jugador debe poder identificar las causas principales de sus cambios y comprender razonablemente una derrota. Las fórmulas, ponderaciones y formas de comunicar esos factores se definirán en esa fase. [Presidencia y sociedad](presidencia-y-sociedad.md#asesoramiento-y-lectura-electoral) · [Interfaz](interfaz.md#profundidad-informativa)

### Construcción estratégica

Los proyectos de Industria y Transporte se liquidan en el cierre mensual. Utilizan tesorería, personal cualificado y suministro físico. El resultado actualiza el perfil de instalaciones y la conectividad territorial de la campaña. [Modelo de construcción](construccion-infraestructuras.md)
