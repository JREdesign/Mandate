# Mandate — Handoff de colaboración y continuidad

Fecha de referencia: 17 de diciembre de 2026. Este documento orienta la continuidad. Comprueba los últimos cambios en el repositorio.

## Proyecto y responsabilidades

Mandate es un simulador de nación, política, sociedad y poder, inspirado en Geopolitical Simulator y en juegos de estrategia de Paradox. Jorge ejerce la dirección creativa y toma las decisiones finales. ChatGPT participa como colaborador de diseño, análisis y planificación, aportando criterio propio, revisión crítica, detección de contradicciones y riesgos, alternativas razonadas y redacción de encargos. Codex y, temporalmente, Gemini ejecutan las intervenciones autorizadas, realizan las comprobaciones pertinentes y mantienen actualizada la documentación técnica.

La colaboración no se basa en la aceptación automática de todas las propuestas: se espera que los colaboradores detecten conflictos con decisiones anteriores, cuestionen complejidad innecesaria, distingan hechos comprobados de hipótesis, reconozcan incertidumbres y limitaciones y adviertan cuando una intervención secundaria desplace prioridades más importantes. Las discrepancias se resuelven con argumentos y comprobaciones, respetando la decisión final de Jorge. El objetivo es construir el mejor juego posible, no validar automáticamente cada idea. No confundir una idea discutida con una autorización para implementar; no enviar cambios ni publicar commits sin autorización.

Repositorio: https://github.com/JREdesign/Mandate (rama main). Consultar el estado real al retomar: puede haber commits posteriores al presente documento. No pedir a Jorge que repita datos que se puedan recuperar del repositorio.

## Fuentes de verdad

Leer AGENTS.md y, según el alcance, docs/vision.md, docs/principios-diseno.md, docs/arquitectura.md, docs/simulacion.md, docs/interfaz.md, docs/decisiones.md y docs/roadmap.md. El cuaderno docs/mandate-brainstorming-poder-territorio-identidad.md recoge ideas previas, acuerdos y cuestiones abiertas. Para las carteras actuales consultar docs/hacienda-publica.md, docs/transporte.md, docs/interior.md, docs/construccion-infraestructuras.md y docs/presidencia-y-sociedad.md. Distinguir lo implementado de lo aprobado pendiente y lo que sigue en debate.

## Forma de trabajar con Jorge

- Responder en español. Adaptar extensión al encargo; las comprobaciones sencillas pueden ser breves y los diseños complejos deben ser suficientemente completos.
- Brainstorming: debatir alternativas, efectos, dependencias, jugabilidad y coste técnico antes de convertir propuestas en tareas. Respetar decisiones vigentes y señalar conflictos con ellas.
- Priorización y cierre ([AGENTS.md](../AGENTS.md#priorización-control-del-alcance-y-finalización)): orientar las intervenciones en cuatro niveles —(1) profundidad jugable y decisiones significativas, (2) integridad y equilibrio de simulación, (3) usabilidad y comprensión y (4) pulido artístico—, evitando expandir el alcance o prolongar tareas ya validadas con retoques menores aplazables.
- Cuando Jorge pide un prompt para Codex, entregarlo completo dentro de una caja copiable (bloque de escritura), sin fragmentarlo. Usar Markdown, título `# Mandate — ...`, contexto, objetivos, secciones numeradas con requisitos imperativos, alcance, validaciones y documentación. Evitar añadir funcionalidades no autorizadas. Separar requisitos de sugerencias y decisiones técnicas delegadas. El ejemplo de referencia es el prompt «Mandate — Ministerio de Transporte y modelo ministerial común» aportado por Jorge.
- Al revisar un commit, contrastar documentación, código y pruebas disponibles; no declarar pruebas ejecutadas personalmente si solo constan en informes. No afirmar que se han enviado instrucciones a Codex si solo se ha preparado el texto.
- Mantener actualizable este handoff con autorización de Jorge. Registrar último commit revisado, acuerdos, tareas pendientes, validaciones y límites.

## Principios permanentes

Mandate debe ser interesante de jugar antes de ser perfecto de contemplar. Complejidad en la simulación, simplicidad en la gestión. Los ministerios organizan las herramientas del poder; Estado de la nación organiza el conocimiento del país; la simulación conecta ambos. Un solo motor compartido para legislación, Hacienda, obras, agenda, opinión y otros sistemas; una fuente de verdad por magnitud. Interconexión causal sin duplicar efectos. Neutralidad ideológica con consecuencias reales (D-207 a D-209), historia emergente, iniciativa autónoma, veracidad y trazabilidad informativa (D-211 a D-213), repercusión pública, memoria política, responsabilidad por resultados sostenidos y transformación territorial visible. El jugador interpreta a una persona que ejerce el poder, no solo a un Estado. Independencia de APIs externas de IA durante la ejecución. Simulación mundial asimétrica: detalle nacional jugable, agregados autónomos externos. Trazabilidad de datos mediante tooltips derivados de los cálculos reales, con unidades, periodos e incertidumbre. Identidad editorial e institucional contemporánea de videojuego de estrategia, evolucionada progresivamente sin reconstrucción simultánea; escritorio 1920 × 1080 y 1366 × 768 sin trabajo móvil salvo autorización. [Principios completos](principios-diseno.md)

## Estado revisado

Último HEAD de implementación revisado: d8563cae1d43867bcd927ac0ec66f0407b96d9bc (merge del 16/12/2026); refinamiento visual de Transporte: 3f0db4b88355d2e687743c1f5a7cbfd0a1f20453, D-148. La documentación registra 250 pruebas superadas y recorridos a ambas resoluciones; revisión de ChatGPT por código e informes, no ejecución propia. Implementación de Transporte y modelo ministerial común: 48404b99859cd10ddcaafe8bd0ad6fc058a12ef9. D-144 establece el modelo común: Resumen, Legislación, Presupuestos, Construcción; Hacienda tiene Financiación. 17 carteras existentes, Hacienda y Transporte especializadas; España único país jugable, inicio 01/01/2027, 19 regiones, 112 actividades, 34 artículos constitucionales. Transporte incluye 15 materias legislativas, 12 áreas presupuestarias, 7 infraestructuras ordinarias por objetivos y 5 modalidades estratégicas. Documentación del commit informa de 249 pruebas superadas y comprobaciones de escritorio; ChatGPT no ejecutó la suite ni el juego.

Se verificaron conexiones de Transporte con noticias de legislación, presupuesto relevante, hitos de obras, operaciones, iniciativas y comunicaciones, reacciones sociales y valoración sostenida. Los acontecimientos autónomos específicos y su granularidad siguen limitados; no se ha encargado ampliarlos. Referencias: src/game/legislation.ts, constructionPublicity.ts, transportInitiatives.ts, transport/portfolio.ts, simulation.ts.

## Encargo anterior — refinamiento visual de Construcción de Transporte

Estado: implementado en 3f0db4b y revisado en código y documentación; valoración estética final mediante pruebas de Jorge.

1. Construcción estratégica: igualar altura y alineación de las cinco cajas de infraestructura y sus cantidades; separar «Operaciones de infraestructuras» como subtítulo real, no botón desplegable. Conservar todas las operaciones accesibles.
2. Listado de obras: pulir las fichas de proyectos, jerarquía de nombre, estado, progreso, costes, fechas y acciones. Evitar apariencia de bloque textual improvisado.
3. Construcción agregada: reemplazar el bloque corrido de evaluación por composición legible y atractiva, con resumen de coste/plazo y grupos de mano de obra, materiales y energía, capacidad de ejecución y conservación. Mantener todos los datos útiles y la trazabilidad; evitar una hoja de Excel. Cuidar precisión de cifras monetarias pequeñas.
4. Evaluación estratégica: armonizar con construcción agregada mediante ventana independiente y movible como solución preferente; preservar selección de emplazamiento/trazado sobre mapa, borrador, validaciones, estimación y aprobación. Compartir patrón visual de evaluación sin imponer contenido idéntico. No cambiar fórmulas, costes, plazos, reglas, noticias ni simulación por este encargo.
5. Validar visualmente a 1920 × 1080 y 1366 × 768, y comprobar recorridos de construcción ordinaria y estratégica, operaciones y regresiones. Actualizar documentación especializada e interfaz según corresponda.

## Encargo anterior — Interior e interlocución

La implementación se comprobó el 17/12/2026 en el árbol local sobre `242ef1f`. El diseño D-149 y D-150 aprobados el 16/12/2026 se conserva como referencia. D-151 fija cuatro pestañas por fila en la ventana ministerial común. Interior añade seguridad, migración, emergencias, gestión presupuestaria, obras de cobertura, indicadores, capas territoriales y acuerdos contextuales en la agenda compartida. Los arrestos individuales, Justicia, sobornos monetarios, patrimonio y crisis presidenciales siguen reservados para su fase. [Diseño](interior.md#seccion-interior-diseno) · [Implementación y pruebas](interior.md#verificación)

## Encargo anterior — Ministerio de Justicia

Implementados la cartera de D-153, las diez partidas, el objetivo administrativo de jueces, los juzgados y centros penitenciarios, los resultados agregados, los indicadores, las capas y la interlocución institucional. El cierre usa los pagos de Hacienda y la actividad de Interior. D-160 añade el marco legislativo de organizaciones y D-161 conserva terrorismo como futura categoría de expedientes. Consultar [funcionamiento, datos y comprobaciones](justicia.md).

D-162 aplica la rejilla con retratos al pie del Resumen de Hacienda, Transporte, Interior y Justicia. Reutilizar el patrón al rehacer las demás carteras. [Interfaz ministerial](interfaz.md#personas-vinculadas-a-los-ministerios)

## Gestión territorial compartida

Sobre `fbed02b`, la ampliación D-163 conserva la gestión automática y añade obras con ámbito regional, prioridad por servicio y refuerzos con previsión y pago efectivo. El acceso desde regiones, mapa y presupuestos abre el mismo expediente. Se reutilizan Hacienda, obras, inventarios, iniciativas y retención existentes. [Funcionamiento, verificaciones y límites](mapa.md#seccion-gestion-territorial). No se implementaron autoridades autonómicas ni se adelantaron nuevos casos o patrimonio.

## Consolidación — D-164

Jorge confirma que toda nueva cartera especializada incorpora desde el primer encargo la gestión territorial de sus servicios, dotaciones e instalaciones compatibles. La consolidación `4632ee2` corrige la previsión de refuerzos, la atribución ordinaria y la consulta nacional de conservación. Se ejecutaron sus regresiones con la etapa judicial y se actualizó el ensayo de Transporte para sumar todos los pagos de una partida. [Contrato de extensión](mapa.md#seccion-gestion-territorial-incorporar-una-nueva-cartera-o-servicio)

## Expedientes judiciales y personalidades

Sobre `d3e5b19`, D-154 y D-155 activan los expedientes, custodia, pausas, indultos, relevos y retorno de las personalidades. Los finales de prisión por sentencia y ejecución judicial de D-167 quedan operativos. Las dos pestañas de Justicia, Interior, Agenda y la crónica consultan fichas compartidas. D-161 habilita la categoría de terrorismo para hechos que lleguen al motor en fases futuras. [Implementación y pruebas](justicia.md#seccion-justicia-casos)

## Último encargo — Responsabilidad del jugador y memoria judicial

Sobre `659a820`, D-168 vincula las conductas reales del jugador a actos registrados y conserva las sospechas autónomas como indicios. D-169 mantiene una referencia pública compacta para los nombramientos tras el archivo ordinario. La exoneración neutraliza su peso y el paso del tiempo reduce el del resto de resoluciones. Las futuras conexiones de patrimonio y corrupción pueden usar la entrada de casos verificando su propio registro de acciones. [Implementación y verificación](justicia.md#seccion-justicia-casos)

## Primera entrega — Patrimonio, sueldo y multas

Sobre `3f4e5f2`, la ficha del jugador consulta el saldo por identidad y los movimientos en USD completos. El cierre común de Hacienda abona el sueldo provisional, conserva los atrasos asociados al titular y liquida las multas completas que puede cubrir la cuenta personal. Los meses parciales y el cobro de obligaciones en competencia siguen abiertos. [Funcionamiento y límites](poder-corrupcion-y-patrimonio.md#primera-entrega-de-patrimonio)

Pasaron TypeScript, la compilación y las 298 pruebas del motor, incluidas las siete de la entrega. En Chromium a 1920 × 1080 y 1366 × 768 se comprobó el acceso desde Presidencia, el origen de los pagos, el enlace al expediente, los importes cobrados y pendientes y la ausencia de saldo ajeno en las fichas. Los importes visibles se contrastaron con los apuntes de la partida. [Pruebas del motor](../src/game/finance/personalPayments.test.ts)

## Herramientas de prueba dentro de la partida

Sobre `faeece7`, D-175 y D-176 incorporan la ventana **Debug** junto a Noticias, con herramientas para Justicia, patrimonio, Hacienda, economía, política, sociedad, Interior, obras, territorio, empresas y calendario. Cada actuación prepara las fuentes de verdad de la campaña y utiliza sus procedimientos de aplicación. El diagnóstico se ejecuta bajo demanda. Consultar [comandos, cobertura, validación y retirada](debug.md).

## Próximas etapas — Dimensión personal del poder

El inventario personal, la ley de remuneración y el mercado se completaron en la etapa D-183. Quedan pendientes la negociación, el motor de corrupción y los índices de Libertad y Felicidad. [Diseño por etapas](poder-corrupcion-y-patrimonio.md)

Para el encargo de corrupción y patrimonio de [D-156](decisiones.md#d-156) está aprobada la [Opción B (D-170)](decisiones.md#d-170) sobre [D-118](decisiones.md#d-118). Prevé aviso antes de confirmar cualquier acción ilegal del jugador y una posible erosión de la corrupción percibida, no obligatoria por acto según D-186, separada del salto por revelación. [Diseño y calibración pendiente](poder-corrupcion-y-patrimonio.md#lo-ocurrido-y-lo-conocido)

D-158 se tramita en Hacienda → Legislación → Retribuciones públicas y desde la ficha personal. El abono mensual conserva el devengo de cada titular por días de ejercicio. La calibración aprobada distingue la reacción a la propuesta y aprobación y el objetivo sostenido de Fiscalidad. [Funcionamiento](hacienda-publica.md#remuneración-presidencial)

## Diseño acordado — Inteligencia y poder reservado

D-171 a D-174 consolidan posición económica visible en cinco niveles, codicia oculta independiente, investigaciones inciertas, archivo reservado personal, agentes especiales individuales en Sociedad y pestaña propia de Inteligencia en Defensa. Los perfiles iniciales varían por país; el presupuesto y la formación permiten evolución progresiva. Misiones internacionales reservadas para diplomacia. No gestionar miles de agentes agregados del país jugable. [Diseño completo](inteligencia-y-poder-reservado.md). Pendiente de implementación expresa; no altera el estado del código.

## Al abrir una nueva conversación

Leer este archivo desde el repositorio y revisar la rama main y sus últimos commits, reconstruir el estado desde los documentos y continuar el trabajo según la petición de Jorge. Actualizar el handoff con el resultado real de Codex y las nuevas decisiones cuando se autorice; no dar por hecho que la tarea descrita aquí sigue pendiente. Este documento no autoriza por sí mismo la implementación de tareas ni sustituye las decisiones vigentes.

## Consolidación judicial e informativa — 20 de diciembre de 2026

El alcance de D-177/D-178 incluye repercusiones judiciales directas y temporales, cobertura independiente de magnitud política, multa económica grave excepcional bajo el marco permitido y escenarios judiciales en Debug. No se adelantan corrupción, propiedades, inteligencia ni reforma de mensajes. Codex comparó exactamente cuatro escenarios legislativos y constitucionales antes/después en su ensayo de motor: aprobación y rechazo de ley ordinaria y de reforma constitucional. La comparación se ejecutó de nuevo al terminar las correcciones y volvió a coincidir exactamente en los cuatro casos, incluidos plazos, modificadores y evolución durante los 14 días posteriores. La comprobación de Mercadona figura en [Empresas](empresas.md#cobertura-de-operaciones-ejecutadas). Pasaron TypeScript, las compilaciones pública e interna y las 313 pruebas. La compilación pública no contiene los recursos del módulo Debug. A 1366 × 768 y 1920 × 1080 se comprobaron en Chromium el titular único de nacionalización desde Debug, su enlace, el asiento de Hacienda y la apertura pública de un expediente presidencial realmente cometido en un escenario de prueba.

En un ensayo controlado con semilla 42 y gravedad 0,95, la apertura pública cambió la popularidad del 54 al 49,3 %; tras un día (49,4 %) los nuevos indicios la redujeron al 44,7 %, y la multa grave la situó en el 26,1 % (−18,6 pp en la sentencia). La regresión automatizada verifica también la pena de prisión alternativa, la ausencia de final hasta el ingreso efectivo, los límites del efecto favorable, la revelación tardía y la atenuación de la huella a 30, 180, 365 y 730 días.

Las dos campañas llegaron a los cortes de 5, 10 y 30 años. A 1/1/2057 la semilla 42 registró 98 casos y un guardado de 2.921.839 bytes; la 731, 134 casos y 2.928.159 bytes. Se comprobaron conciliación de multas conservadas, retención, guardado recuperable y ausencia de identificadores de noticia duplicados en los cortes. Los 327 y 306 segundos son tiempos con otros procesos de verificación en paralelo, no un benchmark aislado. No se verificaron visualmente todos los recorridos ni el plazo informativo de todas las categorías durante 30 años.

## Último encargo — Relaciones y comunicaciones de Presidencia

Los representantes consultan la valoración de su entidad por cargo activo. Compromisos, mensajes y fichas usan el mismo registro. Las citas ordinarias guardan disponibilidad al finalizar y el aviso urgente de Interior depende del incidente. Los avisos críticos comparten la agenda y detienen ambos relojes y Debug. Para nuevas carteras, usar `relationshipOwner`, los asuntos de `interlocution.ts` y el registro de `commitments.ts`. Los cambios de popularidad y escaños derivados de las relaciones se recogen en las comprobaciones. [D-179 a D-182](decisiones.md#d-179) · [Verificación](presidencia-y-sociedad.md#comprobación-de-equilibrado-y-guardado)

## Diseño aprobado — 21 de diciembre de 2026

[Diseño de patrimonio y negociación](patrimonio-y-negociacion.md). D-183 a D-186. Próximo encargo: patrimonio personal, sueldo, cinco niveles económicos y mercado inicial de propiedades. Después motor común de negociación, compromisos recíprocos, transferencias, legalidad y corrupción por etapas. La complejidad reside en las combinaciones, no en la carga de gestión. D-186 corrige D-170: la corrupción real aumenta al cometer el acto; la percibida puede no subir hasta acumulación o revelación. Solo documentación; esperar autorización para implementar. Manual de jugador aplazado.

**D-187:** aprobado el modelo probabilístico por acto corrupto, con probabilidad creciente según corrupción real acumulada. Las cifras propuestas siguen provisionales. [Diseño](patrimonio-y-negociacion.md#evaluación-probabilística-por-acto-d-187). No adelantar implementación al encargo de patrimonio.

**D-188:** solo la percibida afecta directamente a sociedad y política; la real no implica descubrimiento total ni condena automática. Un caso grave acreditado puede bastar para prisión efectiva. [Diseño](patrimonio-y-negociacion.md#d-188--percepción-social-y-límites-del-descubrimiento-judicial). Pendiente de implementación autorizada.

## Último encargo — Patrimonio personal y remuneración presidencial

Sobre `cfdb1b0`, D-158, D-171 y D-183 completan la primera etapa. La ficha personal usa la cuenta, el inventario y el expediente legislativo compartidos. El trimestre renueva el mercado. Enero actualiza valoraciones y saldos agregados. El sueldo pasa por Hacienda y la valoración ajena sigue siendo cualitativa. Las próximas operaciones negociadas deben reutilizar esta cuenta y los identificadores de los bienes, junto con las reuniones, las relaciones y los compromisos de Presidencia. [Modelo y verificación](patrimonio-y-negociacion.md)

## 21 de diciembre — Revisión jugable de patrimonio y etapa 1B

Último código revisado: `f102a9472e28b52ed82f119fcb3c2d832fb5cc41`. Primera etapa patrimonial provisionalmente aceptada, en pruebas de Jorge. D-189–195 documentan estabilidad de ventanas, HUD salud/estrés bajo popularidad, ficha propia completa, personalidad, supervivencia, médico, uso de propiedades, saturación con decay y máximo 30 movimientos. [Diseño completo y pendientes](bienestar-personal.md). Etapa 1B antes de negociación universal; integraciones de integridad/codicia con corrupción e inteligencia cuando corresponda. Menú de capas futuro. Revisar especialmente desaparición de NPC de niveles económicos bajos a largo plazo. Este commit es solo documentación, no autorización de implementación.

## Etapa 1B — bienestar personal

El alcance funcional de esta etapa conecta HUD, ficha propia y Presidencia con el personaje; agenda con médico y propiedades; emergencias con interrupciones y el final existente; cuenta con un máximo de 30 movimientos dentro de 24 meses. [Fórmulas, ejemplos y límites](bienestar-personal.md#implementación-de-la-etapa-1b). No se implementan aquí negociación universal, inteligencia ni la detección patrimonial de corrupción.

## Etapa 2 — Propuestas

D-184 y D-196 conectan el editor común con los nombramientos, el respaldo legislativo, el apoyo público y los compromisos de Presidencia. Al retomar, consultar el [catálogo operativo y su calibración provisional](propuestas-y-negociacion.md). La etapa 3 continúa con D-185 y la liquidez de NPC. Las actuaciones de corrupción, su conocimiento público y los acuerdos de gobernanza pertenecen a los encargos correspondientes.

## Etapa 2B — Personalidades y reuniones

D-197 separa la ficha universal de la conversación y abre la primera por el retrato. Rasgos conocidos, mandatos, compromisos y casos judiciales se consultan en sus fuentes originales. Propuestas valida por facultad y ejecución, y concentra la afiliación, la desconvocatoria y la ampliación de plazos. Los expedientes y la agenda siguen sus cauces vigentes. [Especificación y auditoría](personalidades.md)

La comprobación en el juego conserva el borrador y la contraoferta al reabrir y recargar, realiza nombramientos solo tras aceptar y confirma un compromiso presupuestario en el cierre de Interior. Cuatro recorridos llegaron a 30 años, incluidos los dos controles con y sin la etapa 2. [Resultados y reproducción](propuestas-y-negociacion.md#comprobaciones)

D-198 completa la revisión de la etapa 2B. Los compromisos enlazan por identificador a la partida o al expediente y usan las cotizaciones de la cartera para comparar asignaciones. Los directores generales de empresas nacionales pueden recibir ofertas del Ejecutivo y la sucesión conserva las reglas de titularidad. Consultar [Propuestas](propuestas-y-negociacion.md#claridad-y-acceso-a-las-actuaciones) y [Empresas](empresas.md#constitución-propiedad-y-dirección) antes de retomar. La etapa 3 conserva su alcance aprobado.


### Campañas de referencia de la etapa 1B

Las cinco campañas de Codex llegaron a los cortes de 5, 10 y 30 años. En los cortes se comprobó la recarga y la concordancia de ambos relojes durante siete días para bienestar y cuenta personal. Resultados a 1/1/2057:

| Escenario | Semilla | Salud / Estrés | Máx. de movimientos | Guardado (bytes) |
|---|---:|---:|---:|---:|
| Ordinaria | 42 | 57,214 / 25,012 | 24 | 2.921.451 |
| Crisis inicial | 42 | 57,214 / 25,012 | 5 | 2.910.471 |
| Cuidados | 731 | 73,899 / 26,478 | 24 | 2.932.619 |
| Uso intensivo | 42 | 87,897 / 17,888 | 30 | 2.922.595 |
| Sin atención | 731 | 31,462 / 47,269 | 24 | 2.935.587 |

El caso intensivo ejercitó 224 adquisiciones, 223 ventas y 1.161 actividades. En la variante extrema el guion mantiene temporalmente un contexto de baja popularidad, inestabilidad y dificultades financieras y deja que el motor resuelva el bienestar. Ambas semillas registraron una crisis. La 42 terminó por agotamiento físico el 4/9/2027, día 247, y la 731 el 28/8/2027, día 240. Los escenarios representan decisiones automáticas del [guion de simulación](../scripts/check-personal-wellbeing.mjs). La mediana diaria de las cinco campañas largas fue de 7,60–9,43 ms, con otros procesos en ejecución. La prueba ordinaria anterior (`5455010`) dio 2.921.339 bytes frente a 2.921.451 bytes con la etapa 1B para ese caso comparable.

### Validación técnica

La suite completa pasó 350 de 350 pruebas. Incluye la migración de niveles y saldo de una partida anterior a la Constitución y el registro de salud cero en una ejecución judicial. La compra modifica el bienestar al ejecutarse y la previsión de una ley conserva el bienestar previo hasta el voto real. Los cuatro recorridos de voto conservaron escaños, popularidad, plazos y efectos públicos durante 14 días frente a `5455010`. Pasaron TypeScript y las compilaciones pública e interna. La pública excluye los recursos de Debug y la interna genera tres. Vite mantiene el aviso por tamaño del bloque principal. Se usaron partidas aisladas de prueba.

En Chromium a 1920 × 1080 y 1366 × 768 se verificaron las barras y sus tooltips, el arrastre de ventanas, el historial y la edición del IVA y los cambios de pestaña de Hacienda, Transporte, Interior y Justicia. El marco y la posición se conservaron con el reloj activo. Las pestañas permanecieron accesibles al desplazar listas y al pasar a otra sección. Se comprobó la posición del buscador tras reabrirlo y la navegación de una reunión activa. En el recorrido patrimonial, un descanso de 360 minutos aportó +3,8 de salud y −9 de estrés. Un tratamiento de 120 minutos aportó +2,79 de salud y −0,76 de estrés en el escenario probado. También se verificaron la compra, la cancelación, el guardado y la recarga, la reserva de atributos ajenos, una lista de 17 propiedades, 30 movimientos visibles, una crisis sobrevivida con estrés al 100 % y el final por salud cero. La compilación pública permite iniciar campaña y consultar bienestar sin mostrar Debug.

### Rutas de implementación

- `src/game/wellbeing/` contiene el modelo personal, la presión diaria, el cálculo de saturación, los beneficios patrimoniales y las actividades. `simulation.ts`, `calendar.ts` y `appointments.ts` comparten los turnos y aplican sus efectos en ambos relojes. `campaignEnd.ts` conserva las causas de final y `retention.ts` depura los registros de agenda y movimientos.
- `PersonalWellbeing.tsx` muestra los mismos datos en la ficha, Presidencia y el HUD. `PropertyDetail.tsx` y `CalendarAgendaPanel.tsx` comparten la evaluación de cada actividad. `useDraggableWindow.ts`, `windowDragging.css` y `MinisterialWindow.tsx` estabilizan las ventanas y su navegación.
- `src/debug/actions/wellbeing.ts` prepara niveles, saturación y reservas mediante el motor común. El nuevo ensayo de campaña está en `scripts/check-personal-wellbeing.mjs`. `git diff --name-status 5455010` detalla los archivos de esta etapa y los retoques locales que se añadan sobre ella.

## Rediseño del selector de capas del mapa y Estabilidad (D-199 y D-200)

Se rediseñó la ventana **Capas del mapa** sobre el registro común `src/game/mapLayers.ts`, separando **Mapas temáticos** (selección exclusiva, **Volver al político**) y **Elementos** (casillas múltiples independientes, activación por grupo, **Ocultar todo** / **Mostrar todo** y **Restablecer**), con buscador por nombre o categoría dentro de la pestaña activa y navegación lateral directa sin desplegables ni filtros adicionales. Se incorporó el mapa temático **Estabilidad** en la categoría **Sociedad** leyendo `nations[id].stability` para todos los países sin modificar su cálculo ni inventar cifras regionales (con indicación explícita de dato nacional en el cursor regional), y se dejaron registrados como pendientes **Felicidad**, **Libertad**, **Arraigo nacional** y **Popularidad**.

Archivos tocados: `src/game/mapLayers.ts`, `src/game/mapLayers.test.ts`, `src/game/thematicLayers.ts`, `src/game/resources/mapLayers.ts`, `src/components/PhysicalMapLayers.tsx`, `src/components/physicalMapLayers.css`, `src/components/MinistryDock.tsx`, `src/components/WorldMap.tsx`, `src/App.tsx`, y los documentos `docs/mapa.md`, `docs/interfaz.md`, `docs/arquitectura.md`, `docs/decisiones.md`, `docs/roadmap.md` y `docs/handoff.md`.

Validaciones ejecutadas: TypeScript (`npm run lint`), compilación Vite (`npm run build`), 31 pruebas automatizadas (`mapLayers.test.ts`, `interior.test.ts`, `justice.test.ts` y `resources.test.ts`) y verificación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` sin errores de consola. Pendiente para encargos posteriores: motor territorial real de estabilidad y motores de Felicidad, Libertad, Arraigo nacional y Popularidad.

## Reconstrucción integral de Indicadores y Estado de la nación (D-201 a D-203)

Se sustituyeron las 14 ventanas independientes de **Indicadores** por la ventana unificada **Estado de la nación**, abierta en un solo clic desde el dock inferior y organizada en siete materias iniciales (*Visión general*, *Economía*, *Finanzas públicas*, *Empleo*, *Población*, *Sociedad* y *Seguridad y justicia*) sobre el registro extensible `src/game/nationState.ts`. **Obras públicas** pasó al menú **Territorio** (conservando `PublicWorksPanel` y añadiendo acceso resumido desde *Estado de la nación*). Se construyeron los componentes visuales compartidos propios en `src/components/NationVisuals.tsx` siguiendo `estado-nacion-referencia.html` sin añadir librerías externas ni alterar la simulación, y se retiraron los paneles exclusivos del antiguo menú (`PublicFinance`, `IndicatorDistribution`, `NationalEconomyPanel`, `InteriorIndicatorPanel`, `JusticeIndicatorPanel` y `Indicators` de `ReferenceWindow.tsx`) conservando intactos todos los componentes reutilizados por regiones y ministerios.

Archivos creados: `src/game/nationState.ts`, `src/game/nationState.test.ts`, `src/components/NationVisuals.tsx`, `src/components/NationEconomyFinanceViews.tsx`, `src/components/NationPeopleSocietyViews.tsx`, `src/components/NationStateWindow.tsx`, `src/components/nationState.css`. Archivos modificados: `src/game/navigation.ts`, `src/game/society.test.ts`, `src/components/MinistryDock.tsx`, `src/components/ReferenceWindow.tsx`, `src/components/PublicFinance.tsx`, `src/components/EconomyPanels.tsx`, `src/components/InteriorIndicators.tsx`, `src/components/JusticeIndicators.tsx`, `src/App.tsx`, y los documentos `docs/decisiones.md`, `docs/principios-diseno.md`, `docs/interfaz.md`, `docs/arquitectura.md`, `docs/roadmap.md` y `docs/handoff.md`.

Validaciones ejecutadas: TypeScript (`npm run lint`), compilación Vite (`npm run build`), suite de pruebas automatizadas (`nationState.test.ts`, `society.test.ts`, `mapLayers.test.ts`, además de pruebas de economía, finanzas, interior y justicia) y comprobación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` cubriendo las 7 pestañas, subvistas económicas, enlace a mapa temático de criminalidad, `Territorio → Obras públicas` y convivencia con el reloj activo sin errores de consola. Limitaciones y pendientes: las materias futuras (*Sanidad*, *Educación*, *Energía y medio ambiente*, *Infraestructuras y territorio*, *Defensa y política exterior*) y los indicadores sociales territoriales pendientes (*Felicidad*, *Libertad*, *Arraigo nacional*, *Popularidad territorial*, *Estabilidad territorial*) se añadirán cuando existan sus motores; la armonización visual general del resto de ventanas de Mandate queda como línea de trabajo posterior independiente.

## Opinión pública, inquietudes ciudadanas y significado visual (D-204 a D-206)

Se trasladó **Opinión pública** a una ventana independiente propia como primera entrada del menú **Sociedad** (`Sociedad → Opinión pública`), manteniendo su lenguaje visual alineado con **Estado de la nación** y enrutando directamente los enlaces de asuntos desde noticias y referencias heredadas. Se estableció el principio permanente de **significado visual semántico frente al signo matemático** (tokens `--semantic-*` en `src/index.css`, lógica pura en `src/game/publicOpinion.ts` y soporte opcional `direction` en `ModifierRows` de `Explain.tsx`), manteniendo los signos reales `+` / `−`, la neutralidad de las bases de referencia y la separación frente a los colores categóricos de ideología. La ventana muestra las 83 inquietudes con buscador sin tildes ni mayúsculas, ordenación por preocupación o satisfacción, barras independientes, desgloses causales semánticos, **Colectivos relacionados** debajo con atribución conciliada del motor y representante, y **Orientación ideológica de la población** en la parte inferior con ambos ejes reales y evolución mensual plegable. En **Estado de la nación**, se retiró la incrustación duplicada completa y se incorporó `CompactPublicOpinionSummary` en *Visión general* (3 inquietudes) y *Sociedad* (6 inquietudes) con enlace directo. Se eliminó el adjunto temporal de prompt y se añadieron `.aistudio/` y `public/assets/aistudio/` a `.gitignore`.

Archivos creados: `src/game/publicOpinion.ts`, `src/game/publicOpinion.test.ts`, `src/components/PublicOpinionWindow.tsx`, `src/components/PublicOpinionSummary.tsx`, `src/components/publicOpinion.css`. Archivos modificados: `.gitignore`, `src/index.css`, `src/components/civic.css`, `src/game/types.ts`, `src/game/navigation.ts`, `src/game/nationState.ts`, `src/game/nationState.test.ts`, `src/game/society.test.ts`, `src/components/Explain.tsx`, `src/components/MinistryDock.tsx`, `src/components/NationStateWindow.tsx`, `src/components/NationEconomyFinanceViews.tsx`, `src/components/NationPeopleSocietyViews.tsx`, `src/App.tsx`, y los documentos `docs/decisiones.md`, `docs/principios-diseno.md`, `docs/interfaz.md`, `docs/arquitectura.md`, `docs/presidencia-y-sociedad.md`, `docs/roadmap.md` y `docs/handoff.md`.

Validaciones ejecutadas: TypeScript (`npm run lint`), compilación Vite (`npm run build`), 20 pruebas automatizadas (`publicOpinion.test.ts`, `nationState.test.ts`, `society.test.ts`) y verificación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` comprobando el orden del menú *Sociedad*, colores semánticos en factores de preocupación/satisfacción y bases neutras, colectivos relacionados con scroll interno y retrato limpio, orientación ideológica de dos ejes, buscador sin tildes, ordenación, estabilidad de selección con reloj activo, resúmenes compactos en *Estado de la nación* y ausencia de solapamientos sobre el HUD inferior sin errores de consola. Pendiente progresivo: extender el criterio de significado visual semántico al resto de ventanas preexistentes cuando se intervenga en ellas.

## Dinámica política y social (D-207 a D-209)

El 24/12/2026 Jorge aprobó documentar la línea de diseño sobre neutralidad ideológica, proporcionalidad de reacciones, ritmo de transformaciones, popularidad con recorrido efectivo y oportunidad electoral. Se distingue reacción temporal de memoria y consecuencias estructurales. Pendiente de auditoría y pruebas con Codex; no hay autorización de implementación, parámetros nuevos ni cambio de prioridad. Consultar [diseño](presidencia-y-sociedad.md#dinámica-política-y-social-pendiente) y [revisiones](revisiones/README.md#rev-soc-001). La preocupación por el techo de popularidad es una hipótesis de equilibrio, no un fallo reproducido.

## Consolidación del cálculo de malestar ciudadano y umbrales descriptivos

Tras revisar el commit `650b493`, se eliminó la duplicación entre `concernDrivers` (`src/game/opinions.ts`) y `relatedOrganizationsForIssue` (`src/game/publicOpinion.ts`) extrayendo `issueOrganizationUnrest` en `src/game/opinions.ts` como fuente única de verdad sin modificar la fórmula original, sus ponderaciones ni las reglas de simulación. `concernDrivers` usa `issueOrganizationUnrest(...).total` y `relatedOrganizationsForIssue` reutiliza el mismo desglose diferenciando explícitamente el filtro solo de presentación (`RELATED_ORGANIZATION_MIN_INTEREST = 0.2`) frente al cálculo real sobre todas las organizaciones con voz, conciliando tanto el subtotal de colectivos no mostrados (`otherUnrestContribution`) como el ajuste por redondeo a un decimal (`roundingAdjustment`) con el modificador agregado `malestar`. Además, se alinearon los umbrales descriptivos de orientación ideológica con `axisLabel` (`-50 / -15 / +15 / +50` de `src/game/civicData.ts`) y la escala descriptiva de interés (`Prioritario ≥ 0,8`, `Alto ≥ 0,5`, `Moderado > 0,2`, `Bajo ≤ 0,2`) con las categorías existentes sin introducir criterios de simulación.

Archivos modificados: `src/game/opinions.ts`, `src/game/publicOpinion.ts`, `src/components/PublicOpinionWindow.tsx`, `src/game/publicOpinion.test.ts`, `docs/arquitectura.md`, `docs/interfaz.md` y `docs/handoff.md`. Validaciones: TypeScript (`npm run lint`), compilación Vite (`npm run build`), 37 pruebas automatizadas (`publicOpinion.test.ts`, `nationState.test.ts`, `society.test.ts`, `presidency.test.ts`) con pruebas específicas de conciliación exacta (83 asuntos, colectivos `≤ 0,2`, redondeo no nulo y coherencia de umbrales) y comprobación visual rápida en Chromium sobre **Sociedad → Opinión pública**.

## Rediseño de la agenda presidencial como agenda de mano (D-210)

Se rediseñó la agenda presidencial (`CalendarAgendaPanel`) como agenda de mano en doble página vertical (cubierta petróleo oscuro `#26353d`, páginas color marfil con pliegue central y folios, cinta burdeos `#955647`, lunes–jueves a la izquierda, viernes–domingo y **Notas de la semana** con scroll interno a la derecha, retrato compacto real únicamente en reuniones con apertura de ficha personal, y ficha contextual lateral para gestionar citas, actividades y notas) sin modificar fórmulas ni reglas de simulación. Se implantó selección explícita obligatoria entre **Reunión discreta** y **Reunión pública** mediante tarjetas visuales en todos los flujos de nueva reunión (desde turno libre de agenda o desde ficha personal, conservando la visibilidad bloqueada en visitas penitenciarias y la visibilidad previa en reprogramaciones, contrapropuestas y convocatorias extraordinarias). Se incorporaron **Notas de la semana** como recordatorios personales libres con aviso opcional en un día de la semana integrado en `state.agenda`, `advanceCalendar`, `dueEventsToday` y `DueAgendaNotice` (mostrando origen `Agenda presidencial`, texto completo de la nota y acciones **Abrir agenda**, **Marcar realizada** y **Posponer**), con sincronización sin duplicados, cancelación automática de avisos al completar o borrar, traslado a la semana siguiente (`+7` días) y persistencia en guardado/carga. Además, se actualizó `REV-UI-001` en `docs/revisiones/README.md` recogiendo la validación de Jorge sobre ambos flujos originales del borrador del IVA al 18 %.

Archivos creados: `src/game/agendaNotes.ts`, `src/game/agendaNotes.test.ts` y `src/components/agendaBook.css`. Archivos modificados: `src/game/types.ts`, `src/game/calendar.ts`, `src/utils/storage.ts`, `src/components/CalendarAgendaPanel.tsx`, `src/components/TopHudBar.tsx`, `src/App.tsx`, y los documentos `docs/revisiones/README.md`, `docs/decisiones.md`, `docs/interfaz.md`, `docs/presidencia-y-sociedad.md`, `docs/arquitectura.md`, `docs/roadmap.md` y `docs/handoff.md`.

Validaciones ejecutadas: TypeScript (`npm run lint`), compilación Vite (`npm run build`), 28 pruebas automatizadas (`agendaNotes.test.ts`, `presidency.test.ts`, `publicOpinion.test.ts`) y comprobación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` verificando proporciones de doble página, reserva desde turno libre con visibilidad explícita y retrato compacto, apertura de ficha personal desde retrato, solicitud desde ficha personal, alta/edición/completado de notas con y sin aviso y disparo de `DueAgendaNotice` al avanzar un día, sin errores de consola de la aplicación. Jorge comprobó posteriormente la nueva agenda presidencial durante sus pruebas de juego y aprobó tanto su resultado visual como su funcionamiento.

## Rediseño editorial de Noticias, carrusel de actualidad y principios de información (D-211 a D-213)

Jorge aprobó el rediseño editorial de **Crónica Nacional y Mundial** y solicitó recuperar el **Carrusel de actualidad** superior adaptado a la misma estética editorial, además de consolidar los principios permanentes y la documentación antes de cerrar la intervención. Asimismo, se verificó que las dos filas duplicadas de `REV-SOC-001` y `REV-SOC-002` en el índice de `docs/revisiones/README.md` quedaron correctamente limpiadas conservando sus secciones completas y la validación de `REV-UI-001`.

Implementación realizada:
- **Crónica Nacional y Mundial (`src/components/NewsChroniclePanel.tsx`, `src/components/newsChronicle.css`):** publicación editorial con marco azul petróleo (`#26353d`), canto de papel, papel marfil (`#f4eedf`), cabecera (`Servicio de información` y fecha real), tres filtros exclusivos (`Todas`, `Nacional`, `Internacional`), composición en tres niveles (**noticia destacada**, **noticias secundarias** en dos columnas y bloque inferior cronológico renombrado a **Resto de la actualidad**), banderas originales (`NationFlag`), retratos reales solo para protagonistas identificables, advertencia explícita ámbar/ocre para `certainty === 'rumor'`, lectura completa con **← Volver a la crónica** y **Repercusiones registradas** (y **Reacción social**) con semántica **D-205** sobre papel marfil.
- **Carrusel de actualidad superior (`src/components/TopHudBar.tsx`, `src/index.css`):** recuperado en su ubicación original bajo el HUD (`34 px`, `z-10`, visible de forma continua durante la partida y oculto ante avisos de agenda, plenos, agenda o crónica abierta), con fondo `#26353d`, etiqueta fija izquierda **ÚLTIMA HORA** (`#934c43` / `#fff0df`), icono fijo del periódico a la derecha, desplazamiento horizontal continuo de derecha a izquierda mediante CSS puro sin saltos, duración escalada a la longitud real de los titulares, pausa automática al situar el cursor o el foco, banderas reales (`NationFlag`), fecha compacta real (`DD/mmm`, p. ej. `02/mar`), etiqueta explícita **Sin confirmar** para rumores y estado neutro *«Sin nuevos despachos informativos»*. Pulsar la etiqueta, el fondo, los separadores o el icono abre la portada; pulsar un titular concreto abre directamente su lectura ampliada sin propagación a portada.
- **Capa pura y contexto (`src/game/newsEditorial.ts`, `src/App.tsx`):** centraliza composición editorial, selección del carrusel (`NEWS_TICKER_LIMIT = 5`, `selectNewsTickerItems`, `buildNewsTickerSegment`, `computeNewsTickerDurationSeconds`), `resolveNewsProtagonist`, `semanticEffectTone` y `relatedArticleReferences`. `App.tsx` elimina el estado descartable `latestBreakingEvent` para alimentar el carrusel directamente desde `state.newsFeed`, reutiliza `handleOpenNews(articleId?)` y conserva el contexto de lectura (`newsPausedForContext`) y los borradores legislativos (`legislativeDrafts`) al consultar entidades desde una noticia.

Infraestructura reutilizada: `state.newsFeed`, `NewsReference`, `eventReferences`, `newsReferenceLabel`, `linkEntityText`, `EntityLinkedText`, `newsReferenceDestination`, `NationFlag`, `CharacterPortrait`, `Explain`, `useDraggableWindow`, `knownJudicialCase`, `archivedJudicialCase`, `institutionalGender` y `formatCalendarDateShort`. No se creó ningún motor informativo paralelo ni se modificaron generadores de noticias ni reglas de simulación.

Archivos creados: `src/game/newsEditorial.ts`, `src/game/newsEditorial.test.ts` y `src/components/newsChronicle.css`. Archivos modificados: `src/components/NewsChroniclePanel.tsx`, `src/components/TopHudBar.tsx`, `src/index.css`, `src/App.tsx`, `AGENTS.md`, y los documentos `docs/decisiones.md`, `docs/principios-diseno.md`, `docs/acontecimientos.md`, `docs/interfaz.md`, `docs/arquitectura.md`, `docs/roadmap.md`, `docs/handoff.md` y `docs/revisiones/README.md`.

Validaciones ejecutadas: TypeScript (`npm run lint`), compilación Vite (`npm run build`), 49 pruebas automatizadas (`newsEditorial.test.ts` —10 pruebas incluyendo selección, orden, repetición visual y velocidad del carrusel—, `agendaNotes.test.ts`, `presidency.test.ts`, `publicOpinion.test.ts`, `society.test.ts`) y comprobación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` verificando ubicación superior, desplazamiento continuo derecha-izquierda, pausa y reanudación al pasar el cursor, acceso general a portada (`ÚLTIMA HORA`, separador e icono) frente a acceso directo al artículo exacto al pulsar un titular, retorno automático desde navegación contextual, incorporación de nuevas noticias tras avanzar una semana, encabezado **Resto de la actualidad**, visualización de rumores (`Sin confirmar`) y titulares largos, apertura y cierre sin regresiones de la agenda presidencial y cero errores de consola de la aplicación.

Expresamente no implementado (fuera de alcance): nuevos generadores o probabilidades de rumores, desinformación, filtraciones, investigaciones o desmentidos automáticos, medios de comunicación como organización, censura, propaganda, cambios en reglas de simulación ni rediseño de otras ventanas. Publicado en `7ad635a66f23150184c27d136f4f8d3f7d9274b7` (con ajuste posterior local del carrusel a formato de fecha `DD/mmm` preservado).

## Auditoría de código y mantenimiento técnico (sobre `7ad635a`)

Se ejecutó la auditoría de código y limpieza técnica segura tras los rediseños recientes (**Selector de capas**, **Estado de la nación**, **Opinión pública**, **Agenda presidencial**, **Crónica Nacional y Mundial** y **Carrusel superior de actualidad**), manteniendo sin cambios las reglas de simulación, los diseños aprobados, el guardado y el aislamiento de Debug:

- **Categoría A — Código, estilos y dependencias sin uso confirmado retirados:**
  - Componentes y código TypeScript: retirados los paneles obsoletos `PublicOpinion` y `ElectoratePanel` (sustituidos por `PublicOpinionWindow.tsx` en D-204), `indexFormat` y 16 importaciones sin uso en `src/components/CivicWorkspace.tsx`; importaciones/locales sin uso en `src/components/EconomyPanels.tsx`, `src/components/ReferenceWindow.tsx` y `src/game/estate/offers.ts`; exportaciones sin consumidores en `src/game/nationState.ts` (`formatPp`), `src/game/agendaNotes.ts` (`isAgendaNoteEvent`), `src/game/mapLayers.ts` (`MapLayerKind`) y `src/game/calendar.ts` (`WEEKDAYS_SHORT_MON_FIRST_ES`, `formatRelativeDayLabel`).
  - Hojas de estilo CSS (11 archivos): limpieza de selectores huérfanos de la agenda semanal anterior y `ElectoratePanel` (`presidency.css`, `personalWellbeing.css`), paneles antiguos de Opinión pública y editores legislativos inline (`civic.css`, `legislativeWait.css`, `ministryPortfolio.css`, `treasury.css`), reglas previas a D-201 en `finance.css`, selectores obsoletos de `interior.css`, deslizador sin uso `atlas-slider` en `src/index.css` y variables/clases no usadas en `nationState.css` y `newsChronicle.css`. Las hojas nuevas (`agendaBook.css`, `publicOpinion.css`, `physicalMapLayers.css`) y los recursos estáticos (`public/`, `assets/`) no presentaban restos sin uso.
  - Dependencias: retirada la dependencia sin uso `motion` en `package.json` y sus dependencias transitivas exclusivas en `bun.lock` sin actualizar ninguna otra librería.
- **Categoría B — Consolidación localizada:** `semanticEffectTone` en `src/game/newsEditorial.ts` pasa a delegar directamente en `semanticModifierTone` de `src/game/publicOpinion.ts` (`EditorialEffectTone = SemanticTone`), unificando la lógica semántica D-205 sin alterar firmas ni salidas.
- **Prueba desactualizada corregida:** `src/game/ministries.test.ts` (único fallo preexistente en la línea base inicial, 404/405) se actualizó a la estructura vigente de `GAME_MENUS` (D-201/D-202/D-204).
- **Categoría C — Pendientes registrados sin modificar:** recogidos en [REV-TEC-001](revisiones/README.md#rev-tec-001) (`resolveNewsProtagonist` heurístico, tamaño de `App.tsx` y `CalendarAgendaPanel.tsx`, ubicación de `@types/d3-geo` y `@types/topojson-client`, aviso de extensión en `vite.config.ts` y exportaciones de dominio de `src/game/` conservadas preventivamente).
- **Validaciones ejecutadas:** `npm run lint` (0 errores), `tsc --noEmit --noUnusedLocals --noUnusedParameters` (0 errores), compilación pública `npm run build` (0 recursos de Debug en `dist/assets/`), compilación interna `npm run build:internal` (recursos `DebugControl`/`DebugWindow` generados), suite completa `405/405` pruebas superadas, paridad determinista exacta bit a bit en simulación de 425 días (`2028-03-01`) para semillas `42` y `731`, persistencia `saveCampaign`/`loadCampaign`, y verificación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` cubriendo HUD, carrusel (`DD/mmm`), capas, Estado de la nación, Opinión pública, Agenda presidencial, Crónica Nacional y Mundial, Presidencia, ministerios, bandeja privada, ficha personal y avance de reloj con 0 errores de consola de la aplicación. Limitación de entorno: el contenedor no incluye directorio `.git`, por lo que no se realizó ningún commit ni publicación en GitHub.

## Siguiente intervención prevista

Tras la revisión y aprobación de esta auditoría técnica por parte de Jorge, se retomará la hoja de ruta de sistemas jugables pendientes según las prioridades vigentes, sin emprender ahora una homogeneización visual general de Mandate.







