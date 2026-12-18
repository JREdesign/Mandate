# Ministerio de Justicia — diseño acordado

**17 de diciembre de 2026 · Diseño aprobado.** La cartera agregada D-153 está [implementada](justicia.md). Los casos individuales y los relevos de D-154 y D-155 se describen en su [documento de implementación](justicia-casos.md). D-156 y D-157 mantienen las siguientes fases. D-160 fija el fundamento legal de la regulación de organizaciones y D-161 define la categoría judicial de terrorismo. Estas decisiones conservan aquí su formulación de diseño.

## 1. Objetivo y límites

Mandate es un videojuego de estrategia y poder, no un simulador procesal, policial o financiero personal exhaustivo. El jugador gobierna mediante pocas decisiones significativas. La actividad judicial ordinaria se simula por agregados; solo las personalidades relevantes pueden originar casos individuales. El mundo actúa por sí mismo, no exclusivamente contra el presidente. Los acontecimientos deben ser naturales y poco frecuentes; se aceptan largos periodos sin noticias judiciales.

Reutilizar los modelos ministeriales, expedientes, Hacienda, presupuestos, objetivos de dotación, obras, indicadores, interlocución, agenda, relevos, noticias y repercusiones. No introducir motores paralelos, inventarios superfluos ni indicadores adicionales sin necesidad. Trazabilidad de cifras mediante tooltips derivados de sus fuentes reales sin desvelar información oculta. Mantener semilla, reloj diario común, guardado, retención y simulación mundial asimétrica. El primer perfil detallado corresponde a España; las reglas compartidas consultan el país jugable.

## 2. Cartera y presentación

La ventana ministerial común conserva su cabecera, ministro, consejo rápido y aspecto de videojuego. D-151 permite hasta cuatro botones por fila, de igual ancho. Justicia inaugura la segunda fila:

| Fila | Pestañas |
| --- | --- |
| Primera | Resumen · Legislación · Presupuestos · Construcción |
| Segunda | Casos judiciales · Personalidades encarceladas |

No rellenar los dos espacios restantes con botones ficticios. Ambas secciones adicionales consultan el mismo estado judicial y los mismos identificadores de persona y caso. Los módulos que todavía no existan se identificarán explícitamente como pendientes; no simular funcionalidad ficticia ni presentar datos inventados.

**Resumen:** cuentas ejecutadas, gastos e ingresos, históricos, previsión y cuatro indicadores principales: eficacia judicial, tiempo medio de resolución, población penitenciaria (con ocupación) y confianza en la Justicia. El ministro aconseja sobre capacidad, acumulación de asuntos, dotación y saturación, a partir de datos reales de la campaña. Los consejos enlazan actuaciones disponibles.

## 3. Legislación y actuaciones administrativas

Usar los mismos expedientes, previsiones, historial, mayorías, competencias, garantías y plazos de estabilidad que las otras carteras. Los objetivos administrativos no son leyes. El catálogo acordado comprende:

| Grupo | Materias |
| --- | --- |
| Administración de Justicia | Organización y nombramiento judicial; objetivo nacional de jueces en servicio; acceso a asistencia jurídica gratuita; régimen de indultos. |
| Código Penal | Severidad general de las penas (cinco niveles); pena de muerte; cadena perpetua; edad mínima de responsabilidad penal de menores; requisitos de libertad condicional; orientación a la reinserción. |
| Corrupción y transparencia | Ley anticorrupción; transparencia patrimonial de cargos públicos; protección de denunciantes. |
| Derechos civiles y religiosos | Matrimonio; divorcio; adopción; relación entre Estado y confesiones; supervisión de organizaciones religiosas. |

Reutilizar y adaptar las medidas existentes `independencia-judicial`, `matrimonio`, `regimen-cultos` y `regulacion-cultos`, conservar identidad e historial. La separación de matrimonio y adopción no duplicará efectos previos. La medida ordinaria de organización judicial no sustituye al artículo 9. Consultar también garantías judiciales (artículo 26), control constitucional, libertades de prensa, expresión, asociación, religión y demás disposiciones pertinentes. No equiparar de manera automática un tipo de régimen a una potestad concreta.

La habilitación de la pena de muerte requerirá un marco constitucional y legal explícito, coherente con derechos y competencias. No se presupone que los 34 artículos actuales ya incluyan todas las reglas necesarias. Si hace falta ampliar el marco, concretar la compatibilidad y las reformas dentro del alcance autorizado; nunca habilitar la actuación por una etiqueta genérica de régimen. La potestad judicial de imponer una pena y la eventual potestad excepcional del Ejecutivo son diferentes. El indulto y la conmutación también dependen de la autoridad legal efectiva.

El objetivo de jueces reutilizará el sistema de capacidad gradual de Interior: efectivos reales, formación, incorporación, bajas, presupuesto ejecutado y trabajadores cualificados. No se fijarán objetivos independientes de cada profesión judicial. Los valores iniciales, costes, límites y variantes se calibrarán en el perfil nacional y se documentarán como datos o convenciones del juego.

## 4. Presupuestos

Diez partidas con el patrón común de asignación, costes y ejecución; reconciliar la parte heredada del gasto de Justicia con Hacienda, sin duplicar nómina, edificios ni obligaciones.

| Partida | Función principal |
| --- | --- |
| Tribunales y juzgados | Capacidad y resolución de asuntos. |
| Fiscalía | Investigación y tramitación penal. |
| Lucha contra la corrupción | Capacidad especializada de detectar e investigar irregularidades. |
| Administración de Justicia | Personal auxiliar, tramitación y modernización. |
| Asistencia jurídica gratuita | Acceso efectivo a la Justicia. |
| Registro Civil | Tramitación administrativa. |
| Instituciones penitenciarias | Operación, seguridad y dotación penitenciaria. |
| Reinserción penitenciaria | Reducción acotada de reincidencia. |
| Atención a víctimas | Asistencia y protección. |
| Asuntos religiosos | Registro y supervisión conforme a las leyes. |

Los recursos responden gradualmente a pagos efectivos y capacidad material, no solo al nivel elegido. Mejor financiación puede acelerar los casos, sin asegurar condenas; menos financiación puede retrasarlos, sin borrar los hechos ni otorgar impunidad automática. Las garantías y la independencia siguen siendo relevantes. No crear un presupuesto anual paralelo.

## 5. Construcción y simulación agregada

Dos infraestructuras ordinarias por objetivos nacionales: **juzgados y tribunales** y **centros penitenciarios**. Sin subtipos ni selección estratégica individual en este alcance. Distribución automática por necesidades y regiones, inventario inicial y entregado, coste, mano de obra, materiales, financiación, plazo, conservación y capacidad de operación con el motor compartido. Un edificio sin personal ni financiación no presta toda su capacidad.

La actividad ordinaria se calcula en cierres: nuevos asuntos, resoluciones, pendientes, tiempo medio, población penitenciaria, entradas, salidas y plazas. Interior aporta los delitos esclarecidos/registrados y la actividad policial pertinente, sin reproducir su motor criminal ni duplicar hechos. La capacidad judicial, la severidad de penas y la libertad condicional condicionan ingresos y duración de estancia. La población reclusa sigue siendo población del país, no una segunda demografía. Incorporar la reincidencia, saturación, reinserción, garantías efectivas y confianza mediante efectos acotados, sin individuos ficticios ordinarios. Los asuntos individuales de personalidades no se cuentan dos veces en los agregados.

Los resultados sostenidos se atribuyen al Gobierno de acuerdo con el modelo compartido, considerando la situación heredada. No penalizar directamente la popularidad presidencial por una condena de una persona ajena al Gobierno.

## 6. Casos judiciales individuales

Un caso es una unidad independiente con identidad estable. Conservar solo los datos necesarios: identificación, fecha, implicado(s) y cargo en aquel momento, categoría y gravedad, referencia al hecho o indicio, estado, información conocida, resultado y fechas pertinentes. Evidencia y conocimiento se abstraen en un registro compacto, sin documentos procesales, testigos individuales, abogados, apelaciones ni porcentajes de riesgo visibles. Diferenciar hecho, investigación y conocimiento público. Una acusación sin acreditar no es un hecho real de corrupción.

Exactamente tres fases visibles:

1. **Instrucción:** apertura, motivo e identificación de personas.
2. **Investigación:** evolución autónoma según indicios, capacidad, competencia, independencia, garantías y tiempo.
3. **Sentencia judicial:** resolución y aplicación de la consecuencia. Una resolución de libertad puede representar archivo o absolución sin añadir fases.

La aparición de un caso debe estar fundada en una conducta o indicios pertinentes, no en condenas puramente aleatorias. Una personalidad de baja integridad no es culpable por ese solo atributo. Usar pocos factores: integridad, ambición, circunstancias y oportunidad efectiva de actuar, gravedad/indicios, independencia judicial y libertad de prensa; presupuesto y competencia judicial condicionan capacidad y duración. La situación económica personal será un factor adicional cuando exista patrimonio. La semilla decide variación y momento, no sustituye a la causalidad. Investigación periodística y judicial pueden iniciarse por separado, cruzar información y generar cobertura sobre el mismo caso sin duplicarlo. Los jueces y medios actúan según sus competencias y libertades, no con acceso omnisciente a hechos secretos.

Los casos pueden afectar al presidente, ministros, antiguos cargos, oposición, sindicalistas, empresarios, representantes, medios y otras personalidades. Catálogo breve orientativo: corrupción pública, fraude y otros delitos económicos, delitos contra las personas, patrimonio, drogas y otros ilícitos ligados al ordenamiento. No generar una biografía delictiva diaria de cada persona. Si se incorporan conductas autónomas antes del motor definitivo de corrupción, registrar un hecho coherente y dejar una referencia común reutilizable, no inventar una corrupción paralela.

### Sentencia y consecuencias

| Resolución | Efecto |
| --- | --- |
| Libertad | Continúa su trayectoria; puede recuperar confianza judicial y reducir la percepción de corrupción asociada al caso público. No borra hechos reales ni memoria anterior. |
| Prisión | Privación de libertad durante un plazo según gravedad y severidad legal, con holgura acotada reproducible. Pasa a la sección de encarceladas, pierde cargos incompatibles y se registra su fecha de salida. |
| Multa | Importe determinado según gravedad, beneficio cuando corresponda y ley. Descontar del patrimonio y registrar en Hacienda solo lo efectivamente cobrado. Si no alcanza el patrimonio, una obligación pendiente sencilla, sin endeudamiento personal complejo. |
| Pena de muerte | Solo para hechos de máxima gravedad, como homicidios graves, y cuando el marco constitucional y legal lo permita. No es una consecuencia normal de la corrupción económica. Registrar sentencia, oportunidad de petición de indulto y resolución efectiva; al ejecutarse, la personalidad fallece y deja de actuar, conservando su identidad histórica. |

No crear más clases visibles de sentencia. Vacantes, incompatibilidades, restituciones y otras consecuencias que procedan se derivan de la resolución y el marco jurídico, no constituyen una quinta fase o sentencia. Para cadena perpetua, la ficha debe representar ausencia de fecha ordinaria de salida y solo los mecanismos legales disponibles.

El jugador condenado a multa conserva la partida y paga con su patrimonio. La prisión efectiva o la ejecución del personaje jugable **terminan la partida**. No se termina por una mera investigación, acusación o arresto provisional. Una derrota electoral tampoco equivale a ese final (continuidad desde la oposición prevista en su fase). La pantalla de final de partida puede reutilizar un resumen narrativo de trayectoria, sin requerir estadísticas nuevas.

## 7. Consulta e interacción

**Casos judiciales:** consultar los abiertos que el jugador puede conocer, tanto del Gobierno como de otras personalidades. No mostrar información reservada inaccesible por el cargo. Ficha con motivo, persona, fecha, fase y última información; filtros simples Gobierno/otros/todos si resultan útiles. Los resueltos significativos se conservan en el historial personal, accesible desde referencias existentes. No mostrar barras de probabilidad de condena ni pruebas secretas.

**Personalidades encarceladas:** lista de detenidos o encarcelados relevantes, diferenciando prisión provisional y condena. Consultar ficha personal, motivo, estado, duración, tiempo restante y salida prevista cuando se conozca. Posibilidad de encuentros y comunicaciones por el motor común; petición de indulto, conmutación o liberación y demás actuaciones solo cuando la autoridad y el marco vigente las habiliten. Una intervención excepcional del Ejecutivo no equivale a una sentencia judicial independiente. No representar gráficamente ejecuciones ni violencia. El arresto individual reservado en Interior se conecta aquí cuando se implemente, con garantías, competencias y efectos propios. Detener no equivale a condenar. Los privados de libertad conservan identidad, patrimonio, relaciones y conocimiento, pero no pueden ejercer cargos ni compromisos que requieran su libertad o potestad perdida.

## 8. Noticias, pausas, respuesta política e iniciativa

Los medios narran aperturas, revelaciones, cambios significativos y sentencias que puedan conocer y publicar. El grado de cobertura depende de relevancia, gravedad, libertad de prensa y hechos disponibles. No publicar cada cambio rutinario. Noticias, mensajes, avisos, agenda y repercusiones deben compartir referencias; un hecho repetido en distintos canales no multiplica artificialmente su impacto.

Reutilizar los avisos bloqueantes y la pausa del reloj normal y acelerado para investigación contra el jugador, escándalo grave de un miembro del Gobierno, sentencia del jugador y peticiones relevantes de indulto por pena de muerte. No pausar por cada cambio de fase ni por liberaciones rutinarias. Una sentencia capital siempre origina oposición y petición de indulto antes de su ejecución, con expresión y canales condicionados por libertades y competencias. Garantizar margen de decisión y evitar saltar el aviso con avance acelerado. Si el presidente no tiene competencia, no ofrecer una acción ejecutable ficticia. Las reacciones pueden ser privadas o públicas, no necesariamente protestas visibles donde estén restringidas.

Los casos ajenos al Gobierno no afectan directamente a su popularidad, corrupción atribuida ni evaluación de gestión por defecto. Sí pueden desencadenar noticias, sustituciones, peticiones, reuniones, demandas de reforma, indultos o reacciones sociales de manera contextual y no obligatoria. Por ejemplo, la condena de un representante sindical puede generar una petición de transparencia sindical o una solicitud de ayuda de sus allegados. Puede no ocurrir nada más. Si aparece una vinculación real con el Gobierno o una decisión gubernamental relevante, aplicar su repercusión propia.

Destituir a un ministro implicado puede calmar parte de la percepción pública y preocupación por el Gobierno; no borra su caso, hechos previos ni responsabilidades conocidas del presidente. La convocatoria de elecciones anticipadas, si el marco la permite, puede aliviar parte de la crisis al buscar un mandato renovado, pero ni la convocatoria ni una victoria extinguen investigaciones o garantizan recuperar apoyo. Las decisiones y reacciones se basan en conocimiento y contexto; no usar recompensas repetibles por la misma medida.

## 9. Relevos y retorno de las personalidades

Cuando una personalidad con representación es encarcelada, deja de ejercerla. Usar el motor común de sucesión para que la organización tenga otro representante con identidad, rasgos, patrimonio y relaciones propios. Conservar la identidad, intereses e influencia de la organización. Cargos electivos, judiciales, ministeriales y empresariales siguen sus procedimientos y competencias; no generar titulares dobles. La identidad anterior y el cargo histórico se conservan. Cancelar o reconciliar compromisos y citas incompatibles sin borrar su historia.

Al recuperar libertad, decidir una sola vez (semilla e identificador estable) entre retirada de la vida pública, reserva sin cargo o reincorporación a su antigua representación si es posible. Factores: edad, ambición, gravedad de la condena, relaciones e influencia. **50 % retirada, 35 % reserva y 15 % recuperación** son pesos de partida orientativos para no ministros, no cuotas ni probabilidades finales. Si el cargo no puede recuperarse conforme a las reglas, redistribuir entre resultados válidos. Si la organización acepta recuperar al anterior representante y existe un titular, resolver el relevo de éste mediante el mismo motor, sin duplicación ni sustitución automática de cargos reservados al jugador.

Los exministros **nunca recuperan automáticamente** su ministerio. Pueden retirarse o quedar en reserva. Un nuevo nombramiento requiere la decisión explícita del jugador y elegibilidad. Recuperar a un exministro con condena o escándalo relevante tiene coste político contextual: críticas, noticias, recuperación de memoria, posible aumento de percepción de corrupción y pérdida de apoyo, moderados por gravedad, publicidad, tiempo y eventual exoneración. Un exministro saliente por remodelación normal no recibe un castigo automático; nombrar a una persona con antecedentes no constituye por sí solo nueva corrupción real. La interfaz avisa del historial conocido y de la posible polémica.

D-168 exige una actuación registrada para atribuir un hecho nuevo al jugador. D-169 conserva los antecedentes públicos relevantes tras el archivo ordinario y calcula la reacción al nombramiento según gravedad, resolución, tiempo y contexto. La exoneración queda consignada con peso político cero para ese nombramiento. [Implementación vigente](justicia-casos.md#memoria-pública-y-nombramientos)

Reutilizar retención y archivo de personas: activos, reserva y archivados. Mantener detenidos y casos/obligaciones pendientes; conservar familia, relaciones significativas y referencias históricas. Un exrecluso sin relevancia ni asuntos pendientes puede retirarse inmediatamente por su resultado probabilístico o archivarse tras un periodo orientativo de dos años en reserva sin actividad. Los archivados conservan identidad e historial mínimo, sin simulación diaria ni población activa creciente. No borrar referencias a casos, transacciones, noticias persistentes o nombramientos. El crecimiento activo depende de cargos y entidades existentes, no simplemente del paso de los años.

## 10. Calibración y autonomía

No iniciar cada campaña con una oleada de 15 casos o encarcelamientos. En condiciones ordinarias, **2–5 nuevos casos individuales al año** es una primera referencia de calibración del ritmo, no una cuota, mínimo ni máximo rígido. Es posible un año sin casos. Una crisis fundada o conductas repetidas pueden superar el rango. Usar relevancia, intervalos y deduplicación, con variación entre semillas y sin bloquear hechos graves del jugador por un límite artificial. No garantizar una proporción fija de condenas; deben existir resoluciones distintas conforme a hechos y capacidad. Las penas capitales son excepcionales cuando estén habilitadas. Limitar noticias y peticiones secundarias; la oposición a una sentencia capital es la excepción narrativa acordada.

Validar campañas normales y escenarios de estrés de 5, 10 y 30 años con varias semillas, incluyendo primeros meses, periodos sin casos, frecuencia, casos simultáneos, duración, resoluciones, relevos, reincorporaciones y tamaño activo/archivado del elenco. Registrar los resultados obtenidos, ajustar parámetros y no prometer cifras exactas no comprobadas.

## 11. Organizaciones, indicadores y capas

Propuesta de alcance aceptada para la cartera: presidente del máximo órgano judicial y fiscal general como interlocutores institucionales, y representante de profesionales de Justicia. Reutilizar organizaciones existentes, especialmente derechos civiles, víctimas y empleados públicos; no crear una asociación por cada problema. Las personalidades y portavoces se generan con el motor de nombres y cargos compartido.

Indicadores → Justicia consulta las mismas magnitudes e históricos que la cartera. Las capas regionales de eficacia judicial y ocupación penitenciaria reutilizan el registro temático, escalas absolutas, leyenda y control territorial. [Interfaz implementada](justicia.md#cartera-e-indicadores)

**D-160.** La ilegalización individual podrá afectar a partidos, sindicatos, asociaciones, entidades religiosas y colectivos compatibles. El artículo 12 conserva la pluralidad general. Una organización afectada conservará identidad, apoyos, afiliaciones y relaciones históricas. Su actividad podrá cesar, transformarse, pasar a la clandestinidad o reintegrarse según circunstancias verificables. El procedimiento, su resolución y la evolución posterior esperan al desarrollo de casos y organizaciones.

**D-161.** El terrorismo es una futura categoría judicial grave en el procedimiento común. Los casos podrán dar lugar a sentencias, prisión, indultos y reacciones según hechos, autoridad y garantías. La ilegalización de una organización o la sola afiliación carecen de efectos automáticos sobre esa categoría. Esta etapa agrega el marco de competencias y conserva como futuro el desarrollo de los casos.

## 12. Conexiones aprobadas para los siguientes bloques

El diseño transversal completo se conserva en [poder, corrupción y patrimonio](poder-corrupcion-y-patrimonio.md), que se actualiza junto a esta página:

- Corrupción real y percibida separadas; memoria de escándalos hasta elecciones y legislaturas, efectos materiales y sociales, incluyendo incidencia criminal acotada por desconfianza/menor cooperación. Atribución personal, no culpa automática por pertenencia a un gobierno.
- Interlocución bidireccional: favores legítimos e incentivos privados, solicitudes, apoyo legislativo o público, apoyo a partido, movilizaciones, relaciones y compromisos; consecuencias condicionadas, no compra automática de votos ni resultados. No ejecutar transacciones ficticias.
- Patrimonio neto concreto para todas las personalidades; propiedades individuales y adquisiciones solo del jugador, consultables desde su ficha. Situación económica como factor contextual de predisposición a incentivos económicos. USD completos para importes personales y escala de cuentas públicas habitual, conversión correcta.
- Libertad y Felicidad como dos nuevos indicadores globales sintéticos. Derechos efectivos, garantías, aplicación real de normas y bienestar material/social; no equivalen a popularidad ni estabilidad. Libertad y felicidad afectan cooperación, denuncias, confianza e iniciativa, no determinan culpabilidad judicial.

## 13. Orden del trabajo y verificación

Jorge solicita empezar por la cartera de Justicia y después conectar los demás sistemas. Este diseño recoge el objetivo completo, no un encargo monolítico. Primera etapa: modelo ministerial, legislación, presupuesto, dotación, obras y funcionamiento agregado; preparar la navegación y contratos de integración de casos. Las etapas siguientes concretan y activan casos, relevos y actuaciones individuales, corrupción, patrimonio e interlocución, y Libertad/Felicidad. Si un encargo posterior agrupa bloques, seguir su alcance explícito. No declarar acabada una pestaña o una ley dependiente de un motor aún no realizado; no simular multas sin saldos reales ni declarar condenas materiales sin ejecución.

Verificar tipos, compilación, pruebas pertinentes, normal/rápido, pausas, guardado sin duplicaciones, competencias y constitucionalidad, fines de partida efectivos, integración de Interior, Hacienda, obras, noticias, indicadores y relevos según el bloque autorizado. Comprobar interfaz de escritorio a 1920 × 1080 y 1366 × 768. Documentar fórmulas calibradas y limitaciones reales; conservar los datos, estados y procedimientos de las carteras previas. Mantener la sencillez: pocas magnitudes útiles, tres fases, cuatro resultados, historias emergentes y consecuencias verificables.

[Decisiones](decisiones.md) · [Roadmap](roadmap.md) · [Poder, corrupción y patrimonio](poder-corrupcion-y-patrimonio.md)
