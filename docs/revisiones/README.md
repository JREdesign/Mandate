# Registro de revisiones de Mandate

Inaugurado el 21/12/2026. Registro de observaciones de partidas, dudas de equilibrio, problemas de presentación e hipótesis pendientes. No sustituye roadmap, decisiones, documentación de sistemas ni handoff. No autoriza implementación ni altera el orden de desarrollo.

## Método

Registrar por ministerio o sistema, con identificador estable, fecha, versión/semilla/guardado si se conocen, escenario de referencia, medidas, resultados, interpretación, hipótesis, propuesta y pruebas pendientes. Distinguir observación comunicada, reproducción independiente, defecto confirmado y decisión aprobada. No inventar datos ausentes. Conservar evidencia original al actualizar. Crear documentos solo cuando haya contenido.

Estados: pendiente, en revisión (encargo explícito), decisión aprobada, resuelta (con commit y validación), descartada (con motivo). Prioridad orientativa: crítica (bloqueo, pérdida de partida, corrupción de datos), alta (mecánica esencial rota o presentación gravemente engañosa), normal (equilibrio/usabilidad), baja (pulido). Prioridad no equivale a autorización.

Jorge puede probar cualquier sistema mientras Codex trabaja en otro. Registrar hallazgos sin interrumpir el encargo activo. Revisar por lotes al terminar hitos o antes de una dependencia relevante. Solo elevar de inmediato un bloqueo grave tras comunicarlo y acordar alcance. Al aprobar una solución, trasladar la decisión al documento normativo correspondiente y enlazarla desde aquí; no duplicar especificaciones. No recalibrar por una sola partida ni exigir a Jorge pruebas exhaustivas para registrar una observación.

## Índice

| ID | Tema | Estado | Prioridad orientativa |
| --- | --- | --- | --- |
| REV-INT-001 | [Incidencia estimada frente a delitos registrados](#seccion-interior-rev-int-001--incidencia-y-registro) | Pendiente | Alta de presentación |
| REV-INT-002 | [Presupuesto, agentes y comisarías](#seccion-interior-rev-int-002--eficacia-y-complementariedad) | Pendiente | Normal |
| REV-PAT-001 | [Diversidad económica NPC a largo plazo](#seccion-patrimonio) | Pendiente | Normal |
| REV-PAT-002 | [Mercado y progresión patrimonial](#seccion-patrimonio) | Pendiente | Normal |
| REV-PAT-003 | [Liquidez NPC antes de transferencias](#seccion-patrimonio-rev-pat-003--liquidez-npc) | Atendida en D-185 | Validada en transferencias y vencimientos |
| REV-UI-001 | [Continuidad de borradores legislativos](#seccion-interfaz-rev-ui-001--continuidad-de-borradores-legislativos) | Pendiente (flujos originales IVA 18 % validados) | Normal (antes de negociación legislativa) |
| REV-UI-002 | [Revisión integral de comunicación y experiencia jugable](#rev-ui-002) | Fases 1 a 6 aprobadas y publicadas; Fase 7 validada, ciclo cerrado | Alta de usabilidad y comprensión |
| REV-SOC-001 | [Recorrido y recuperación de popularidad](#rev-soc-001) | Comprobada dentro de D-185 | Calibración general abierta |
| REV-SOC-002 | [Acumulación de reacciones y memoria](#rev-soc-002) | Pendiente | Normal |
| REV-SOC-003 | [Valoración contextual y repercusión de las decisiones](#rev-soc-003) | Pendiente de investigación | Normal |
| REV-TEC-001 | [Hallazgos arquitectónicos y deuda técnica no crítica (auditoría `7ad635a`)](#rev-tec-001) | Pendiente | Baja / mantenimiento |
| REV-EXT-001 | [Vigencia de aranceles y periodo contabilizado](#rev-ext-001) | Pendiente (desfase reproducido; confirmar criterio temporal) | Alta de coherencia temporal |
| REV-JUS-001 | [Financiación operativa y capacidad judicial](#rev-jus-001) | Pendiente de investigación de equilibrio | Normal |
| REV-SOC-004 | [Repercusiones de cambios presupuestarios revertidos](#rev-soc-004) | Pendiente (comportamiento reproducido) | Normal |
| REV-ECO-001 | [Calibración económica y popularidad al inicio](#rev-eco-001) | Pendiente de investigación | Normal |

Las prioridades son propuestas organizativas, no cambios de roadmap. La etapa de bienestar y la secuencia de negociación conservan su planificación vigente.

---

<a name="seccion-interior"></a>
<a name="seccion-interior-revisiones--interior"></a>
# Revisiones — Interior

Fecha: 21/12/2026. Fuente: resultados comunicados por Jorge durante pruebas de Madrid, mientras se desarrollaba bienestar personal. Versión exacta, semilla, fechas de partida, guardados y datos brutos no aportados. No se han reproducido ni auditado las fórmulas en esta revisión documental. Referencias de diseño: [decisiones](../decisiones.md), [gestión territorial](../mapa.md#seccion-gestion-territorial).

<a name="seccion-interior-rev-int-001--incidencia-y-registro"></a>
## REV-INT-001 — Incidencia y registro

Estado: pendiente. Prioridad propuesta: alta de presentación, no bloqueo.

<a name="seccion-interior-observación"></a>
### Observación

Seguridad pública nivel 25 a 50, comparación tras 12 meses con escenario sin cambio: cobertura 77,4 → 85,5 (+8,1 puntos), incidencia estimada −1,8%, delitos registrados +2,9%. Refuerzo operativo solo en Madrid produjo resultado parecido sin aumentar plantilla nacional. El mapa de registrados puede aparentar deterioro cuando la incidencia estimada mejora. Jorge propone mostrar juntos Registrados e Incidencia estimada en ficha regional, como en Indicadores → Seguridad ciudadana nacional.

<a name="seccion-interior-interpretación-e-hipótesis"></a>
### Interpretación e hipótesis

Una mejor detección o denuncia puede elevar el registro aunque baje la incidencia. También podría ocurrir lo contrario al reducir recursos. No es por sí mismo un fallo del motor. Verificar causalidad y definiciones reales antes de modificar. No confundir estimación con verdad observada ni deducir automáticamente cambios de detección de dos tendencias.

<a name="seccion-interior-propuestas-pendientes-de-aprobación"></a>
### Propuestas pendientes de aprobación

- Conservar ambas magnitudes; priorizar incidencia estimada para valorar delincuencia, registrados como complemento. Valores absolutos, tasas por 100.000 habitantes y variaciones con mismo periodo y denominador claramente identificado.
- Estudiar modalidad predeterminada estimada en mapa, con alternativa registrada dentro de la misma capa; conservar escalas comparables, leyenda, periodo y tooltip. Verificar que la estimación es información legítimamente disponible al jugador, no un dato oculto del motor.
- No colorear automáticamente de rojo todo aumento del registro. Explicar prevención, denuncia y detección mediante factores reales; si estimada baja y registrados suben, posible mejora de detección; ambas bajan, posible mejora; ambas suben, posible deterioro; estimada sube y registrados bajan, posible deterioro de detección. Son hipótesis, no diagnósticos automáticos.
- No añadir un tercer índice sintético ni eliminar profundidad para resolver presentación. Mantener coherencia ficha regional, indicadores nacionales y mapa, una fuente de verdad. Integrar con futura revisión de capas sin adelantarla.

<a name="seccion-interior-rev-int-002--eficacia-y-complementariedad"></a>
## REV-INT-002 — Eficacia y complementariedad

Estado: pendiente. Prioridad propuesta: normal de equilibrio.

<a name="seccion-interior-resultados-comunicados"></a>
### Resultados comunicados

| Medida | Resultado |
| --- | --- |
| Prioridad Madrid «Muy prioritaria» | +8.515 agentes respecto a base, plantilla nacional sin cambio; esclarecimiento 37,7% → 43,2% (+5,5 puntos); cobertura apenas cambia. |
| Objetivo nacional de plantilla +10% | Funciona según Jorge; sin nuevas incorporaciones en los tres primeros cierres. |
| Dos comisarías nuevas | Entrada en servicio mes 11. |
| Diez comisarías nuevas | Entrada en servicio mes 25; cobertura +0,4 puntos tras entrega; base 248 comisarías, incremento de infraestructura 4,03%. |

<a name="seccion-interior-preguntas-de-revisión"></a>
### Preguntas de revisión

Presupuesto, agentes e instalaciones deben aportar funciones distintas y complementarias. Auditar prevención, cobertura, esclarecimiento, capacidad operativa, formación, dotación y conservación. El pequeño efecto de diez comisarías en Madrid puede ser razonable si ya está bien dotada; comprobar región deficitaria antes de recalibrar. Investigar si instalaciones sin personal/presupuesto y agentes sin instalaciones suficientes tienen eficacia limitada. Verificar rendimientos decrecientes, conservación de plantilla nacional y perjuicios en regiones donantes; evitar concentración ilimitada con beneficios sin coste. No son defectos confirmados.

<a name="seccion-interior-plan-de-pruebas-conjunto"></a>
### Plan de pruebas conjunto

Comparar misma semilla, estado inicial y decisiones restantes, a 1, 3 y 5 años, incluyendo entregas efectivas y cierres posteriores. Escenarios: base Madrid; presupuesto máximo; refuerzo operativo local; prioridad máxima; plantilla nacional +10%; dos y diez comisarías; construcción en región deficitaria; combinación de presupuesto, agentes y obras; reducción fuerte de recursos. Repetir con otras semillas si hay variabilidad.

Registrar incidencia estimada y registrada (absoluta y tasa comparable), cobertura, esclarecimiento, agentes efectivos y en formación, instalaciones operativas, gasto efectivamente pagado, población, distribución nacional y efectos en donantes. Comparar tendencias y diferencias frente a base, no solo antes/después. Auditar fórmulas y fuentes de UI, probar ambas resoluciones y coherencia mapa/ficha/indicadores. No modificar coeficientes sin resultados y aprobación. No interrumpir el encargo de bienestar ni la secuencia de negociación.

---

<a name="seccion-interfaz"></a>
<a name="seccion-interfaz-revisiones--interfaz"></a>
# Revisiones — Interfaz

<a name="seccion-interfaz-rev-ui-001--continuidad-de-borradores-legislativos"></a>
## REV-UI-001 — Continuidad de borradores legislativos

Fecha: 22/12/2026. Estado: pendiente. Prioridad propuesta: normal, revisar antes de integrar negociación legislativa. Fuente: prueba de Jorge en navegador sobre commit [07932ef](https://github.com/JREdesign/Mandate/commit/07932ef47aca7c4253063c9e552325a2fca74e4e). Resoluciones 1366×768 y 1920×1080. Semilla y guardado no comunicados.

<a name="seccion-interfaz-reproducción-comunicada"></a>
### Reproducción comunicada

1. Hacienda → Legislación → IVA general.
2. Preparar una reducción al 18%, sin presentar la ley.
3. Abrir ficha del representante del PSOE para consultar apoyos.
4. Cerrar ficha y volver a modificar IVA.
5. Resultado observado: borrador vuelve al 22% en ambas resoluciones. Esperado: conservar 18%.

La agenda permite seleccionar el turno mediante teclado según Jorge; conservar ese comportamiento. No se presentó ninguna ley, concertó cita ni modificó repositorio durante la prueba. La pérdida al abrir agenda es una situación a comprobar, no un segundo fallo reproducido.

<a name="seccion-interfaz-indicio-técnico"></a>
### Indicio técnico

[LegislativeWindow.tsx, línea 167 en versión probada](https://github.com/JREdesign/Mandate/blob/07932ef47aca7c4253063c9e552325a2fca74e4e/src/components/LegislativeWindow.tsx#L167): `const meet = (id: string) => { onClose(); onMeet(id); };`. Lectura de código confirma cierre explícito antes de abrir interlocución por esa ruta; investigar desmontaje, estado local y rutas de ficha/agenda antes de atribuir causa definitiva. No se ha reproducido independientemente en navegador.

<a name="seccion-interfaz-propuesta-de-jorge-y-criterios-para-revisión"></a>
### Propuesta de Jorge y criterios para revisión

Conservar borrador al consultar representantes, apoyos o agenda, siguiendo el precedente de trazados de Transporte. Permitir volver sin rehacer decisiones. Alcance transversal del dossier legislativo compartido, no parche exclusivo del IVA. Separar borrador de ley vigente y propuesta formal. Estudiar conservación temporal por identidad de ley y campaña, sin contaminación entre leyes ni partidas. Definir descarte explícito, presentación efectiva y revalidación si cambia la situación vigente; no conservar indefinidamente borradores obsoletos ni exigir persistencia tras recarga sin decisión específica. Reutilizar patrón existente cuando sea adecuado.

<a name="seccion-interfaz-validación-pendiente"></a>
### Validación pendiente

Repetir pasos en ambas resoluciones; comprobar ficha, agenda, regreso y navegación por teclado. Probar otras leyes numéricas y compuestas, cambio de ley, descarte, presentación, actualización de ley vigente, cambio de campaña y ausencia de modificaciones reales antes de presentar. Verificar previsión parlamentaria y consecuencias coherentes con borrador conservado; no congelar datos vivos. Mantener reglas, plazos, votaciones, efectos legislativos y agenda sin cambios. No implementar por este registro; revisar en hito oportuno con autorización explícita.

### Validación comunicada (24/12/2026)

Jorge confirmó en navegador que los dos flujos originales con el borrador del **IVA general al 18 %** conservan el borrador correctamente:
1. Abrir y cerrar la ficha del representante del PSOE desde el expediente legislativo conserva el IVA en el 18 %.
2. Abrir y cerrar la agenda sin formalizar una cita conserva también el IVA en el 18 %.

No se ha reimplementado ninguna corrección adicional sobre este punto. Quedan pendientes únicamente las comprobaciones ampliadas descritas arriba (otras leyes numéricas y compuestas, cambio de ley o campaña, descarte y revalidación tras cambios de la ley vigente) cuando proceda cerrar definitivamente el registro.

<a name="rev-ui-002"></a>
## REV-UI-002 — Revisión integral de comunicación, armonización conceptual y experiencia jugable

Fecha de inicio: 25/12/2026. Las fases 1, 1B, 2, 3 y 4 originales están publicadas en `eb1f568`, `5c4d7ba`, `f4b2e9c`, `81f2dc0` y `8c44297`. La corrección editorial de Fase 4 se publicó en `831096d`; las fases 5 y 6 se aprobaron y publicaron en `93c638b` y `87fcb8a`. La Fase 7 completa el ciclo con una validación de integración en local, sin incidencias bloqueantes identificadas. [D-216](../decisiones.md#d-216) · [Principios de diseño](../principios-diseno.md#comprensión-de-la-simulación-y-capacidad-de-actuación).

### Origen y evidencia inicial comunicada por Jorge

- En **Mensajes privados**, «Capacidad de tramitación de asilo» mostraba `85.626` expedientes pendientes de resolución (1 de abril de 2027) y `80.009` en la revisión del 2 de mayo, con frases genéricas como *«Le propongo que estudiemos esta opción»* y el botón *«Consultar expediente»*, que abría el Ministerio del Interior de forma genérica sin conducir al control concreto.
- También se observaron expresiones internas del motor como *«al cierre»*, *«en el cierre»* o *«media de tres cierres»* en comunicaciones y noticias, y falta de alineación entre las etiquetas de iniciativas, ministerios, *Estado de la nación* y prensa.
- Criterio acordado: abordar la revisión por fases verificables sin sustituciones masivas ciegas, sin crear motores paralelos, sin alterar fórmulas ni equilibrio y sin inventar datos; probar cada recorrido como jugador novel en escritorio (`1920 × 1080` y `1366 × 768`), documentando ejemplos antes/después, cobertura y pendientes. Esta revisión no autoriza cambios ilimitados fuera de cada encargo aprobado y no da por completada la armonización global tras las fases de Interior.

### Sistemas revisados (Fase 1 y Fase 1B)

- **Fundamentos comunes de comunicación, formato y navegación contextual:** `src/game/concepts.ts`, `src/game/types.ts`, `src/game/news.ts`, `src/game/navigation.ts`, `src/game/privateInboxLayout.ts`, `src/game/nationState.ts`, `src/components/FactorBreakdownCard.tsx`, `src/components/IndicatorCharts.tsx`, `src/components/ConstructionEstimate.tsx`, `src/components/MinistryPortfolioWindow.tsx`, `src/components/NationStateWindow.tsx` y `src/App.tsx`.
- **Fuente única de verdad en el motor de Interior (sin cambios de cálculo):** `src/game/interior/migration.ts` (`asylumAdminCapacity`, `ASYLUM_ADMIN_WEIGHTS`) y `src/game/interior/security.ts` (`CRIME_CLEARANCE_WEIGHTS`, `EMERGENCY_SERVICE_WEIGHTS`, `EMERGENCY_FACILITY_WEIGHTS`).
- **Iniciativas y comunicaciones del Ministerio del Interior:** `src/game/interior/initiatives.ts`, `src/game/interior/interlocution.ts`, `src/game/initiatives.ts`, `src/game/territory/initiatives.ts`, `src/game/initiativeEditorial.ts`, `src/components/InitiativeDetails.tsx`, `src/components/privateInbox.css` y `src/game/interlocution.ts`.
- **Cartera del Ministerio del Interior:** `src/game/interior/portfolio.ts`, `src/game/interior/laws.ts`, `src/components/InteriorWindow.tsx`, `src/components/InteriorBudget.tsx`, `src/components/InteriorCapacityNotes.tsx`, `src/components/FinanceLegislation.tsx`, `src/components/ServiceWorks.tsx` y `src/components/interior.css`.
- **Armonización de conceptos de Interior en otras vistas:** `src/components/NationPeopleSocietyViews.tsx`, `src/components/InteriorIndicators.tsx`, `src/game/thematicLayers.ts` y `src/components/nationState.css`.
- **Noticias de Interior:** `src/game/interior/model.ts`, `src/game/interior/emergency.ts`, `src/game/interior/security.ts`, `src/game/territory/outcomes.ts` y `src/game/finance/news.ts`.

### Deficiencias corregidas en Fase 1 y Fase 1B

- **Separación entre el mundo simulado y la interfaz del videojuego (Fase 1B):** los ministros y periodistas ya no recitan porcentajes de fórmulas ni notas técnicas (`65 % / 21 % / 14 %`, *«referencia ordinaria»*, *«bolsa equivalente»*, *«volumen acumulado»*, *«potestad extraordinaria»*). Las iniciativas hablan con voz ministerial natural adaptada al estado y tendencia reales, y los desgloses de factores (`¿De qué depende la capacidad de tramitación?`, cobertura, resolución de delitos, emergencias) viven en la interfaz mediante el componente visual `FactorBreakdownCard` (barra segmentada proporcional, leyenda interactiva, advertencia sobre pesos de cálculo y bloque visible **Dónde actuar**).
- **Segunda revisión lingüística y periodística de Interior (Fase 1B):** sustituidas expresiones administrativas o poco naturales (*«esclarecimiento»* → **Delitos resueltos**, *«potestades extraordinarias»* → **Estado de emergencia**, *«fricción con la población»*, *«resoluciones favorables»*, *«hasta el entorno del 19 abr 2027»* → fecha larga española *«aproximadamente hasta el 19 de abril de 2027»*). Las noticias de asilo ya no sugieren un plazo de espera estimado (*«Más de 91.000 solicitudes de asilo continúan pendientes de respuesta»*) y las de seguridad distinguen con claridad delitos registrados frente a criminalidad estimada.
- **Fuente única de verdad técnica (Fase 1B):** eliminadas las duplicaciones de la fórmula `asylumAdminCapacity` y de los pesos de asilo (`65 / 21 / 14`), resolución de delitos (`54 / 30 / 16`) y emergencias (`55 / 25 / 20` y `53 / 47`), que ahora se exportan desde `migration.ts` y `security.ts` y son consumidos por `model.ts`, `concepts.ts`, `initiatives.ts` y los componentes de interfaz con paridad exacta bit a bit.
- **Formato numérico español, fechas y unidades (Fase 1B):** separación de miles consistente en números de cuatro cifras (`6.221`, `2.768`, `useGrouping: 'always'`) en `concepts.ts`, `security.ts`, `nationState.ts`, `IndicatorCharts.tsx` y `ConstructionEstimate.tsx`; fechas completas (`19 de abril de 2027`) en prosa narrativa y periodística frente a fechas compactas (`19 abr 2027`) en tablas y cabeceras densas.
- **Navegación contextual tipada y clasificada con precisión (Fase 1 + 1B):** referencias `ministry-budget`, `ministry-tab` y `nation-subject` con foco directo (`ministryFocus` y `data-nation-subfocus`), retorno al contexto y preservación de borradores legislativos; en Fase 1B se afina `referenceActionKind` para distinguir pestañas informativas (`interior/resumen`) de pestañas actuables (`presupuestos`, `legislacion`, `construccion`) y explicar claramente la indisponibilidad fuera del Gobierno en partidas, pestañas ejecutivas y servicios territoriales.
- **Armonización terminológica efectiva sobre `src/game/concepts.ts`:** las etiquetas de `INTERIOR_CONCEPTS` se reutilizan en iniciativas, interlocución, Interior, *Estado de la nación*, ficha regional y capas temáticas (*Solicitudes de asilo pendientes*, *Delitos resueltos*, *Capacidad de tramitación*, *Delitos registrados* frente a *Incidencia estimada*).

### Fundamentos comunes reutilizables consolidados

- Diccionario conceptual, formateadores españoles (`formatSpanishInteger`, `formatSpanishNumber`, `formatSpanishDateLong`, `formatSpanishDateShort`, `formatDataPeriod`) y desgloses estructurados (`INTERIOR_FACTOR_BREAKDOWNS`) en `src/game/concepts.ts`.
- Componente visual reutilizable `FactorBreakdownCard` (`src/components/FactorBreakdownCard.tsx`) para explicar en la interfaz de qué depende una capacidad o resultado y dónde actuar sin contaminar los textos de personajes.
- Referencias tipadas `ministry-budget`, `ministry-tab` y `nation-subject` integradas en `NewsReference`, `newsReferenceLabel`, `linkEntityText`/`EntityLinkedText`, `newsReferenceDestination`, `referenceActionKind`, `referenceActionLabel`, `referenceUnavailableReason` y `referenceTagTone`.
- Soporte común `ministryFocus` (`tab`, `budgetArea`, `lawId`) en `App.tsx` y `MinistryPortfolioWindow`, y desplazamiento a subsecciones (`data-nation-subfocus`) en `NationStateWindow`.

### Recorridos verificados

- Pruebas automatizadas (`src/game/interior/communication.test.ts` y suites relacionadas): paridad exacta de simulación, pesos y relojes normal/acelerado; voz ministerial natural sin jerga ni fórmulas; desgloses visuales derivados del motor; formato español de cuatro cifras y fechas largas; clasificación informativo/actuable y razones fuera de Gobierno; recorrido real de asilo con descenso efectivo al reforzar *Policía migratoria*; noticias periodísticas de Interior sin jerga ni fechas ISO; y compatibilidad con partidas guardadas previas.
- Verificación visual e interactiva en Chromium a `1920 × 1080` y `1366 × 768` cubriendo iniciativas de Interior, `FactorBreakdownCard` en diagnóstico y en diálogo de Presupuestos, navegación directa a partidas/leyes/Estado de la nación con preservación de borradores y retorno, pestañas de Interior (*Resumen*, *Presupuestos*, *Legislación* con *Estado de emergencia*) y *Crónica Nacional y Mundial*.

### Limitaciones conocidas

- Ni la Fase 1 ni la Fase 1B modifican fórmulas, pesos (`0,65 / 0,21 / 0,14` en asilo, `0,54 / 0,30 / 0,16` en resolución de delitos, `0,55 / 0,25 / 0,20` y `0,53 / 0,47` en emergencias), umbrales, prioridades ni probabilidades de simulación; tampoco reescriben textos históricos almacenados en partidas guardadas.
- Las noticias y carteras fuera de Interior (Hacienda, Economía, Comercio, Industria, Transporte, Justicia, Exteriores, Sociedad, Parlamento) conservan sus textos anteriores a la espera de las fases siguientes.
- Los dos trabajos de AI Studio se publicaron posteriormente en `main`. Su árbol en `5c4d7ba` es la referencia de la validación independiente de Fase 2.

<a name="rev-ui-002-fase-2"></a>
### Fase 2 — Mensajes privados, iniciativas e informes

Se contrastaron los dos commits con sus consumidores. El multiplicador de tramitación de asilo conserva operaciones y límites. Las fórmulas de investigación y emergencias siguen usando los mismos coeficientes en el mismo orden. Las cuotas visibles se derivan ahora de `interior/coefficients.ts`, que aloja los pesos sin porcentajes redundantes y deja el diccionario conceptual sin dependencia de los módulos de cálculo. La auditoría de Interior comprobó asilo, cobertura policial, supervisión, delitos resueltos, emergencias e interlocución. La suite base encontró dos expectativas anticuadas, la fecha ISO de un aviso de Debug y el destino del IVA anterior al foco de Legislación.

La lectura usa datos y referencias del registro original. Los informes pueden guardar instantáneas de cifras con unidad, periodo y explicación. La observación de una iniciativa conserva los criterios del motor y `initiativeReading` resuelve dónde consultarla a partir de su objetivo. **Marcar en consideración** es una decisión explícita. Los acuerdos y el procedimiento legislativo llevan a la condición exacta, con acceso de consulta durante las restricciones aplicables. El lector de la bandeja mantiene selección, filtro y desplazamiento al abrir otra ventana. Los borradores legislativos conservan su caché de sesión y los de propuestas, su registro de negociación.

#### Matriz de cobertura

| Familia y emisor | Generador, condición y datos | Revisión, presentación y destino | Estado y evidencia |
| --- | --- | --- | --- |
| Informes de Jefatura de Gabinete y Presidencia | `privateMessages.ts`. Informe periódico con opinión, encuestas, vacantes, aplicación legislativa, pactos, mociones, agenda y crónica | Prosa de gabinete y cifras fechadas. Distingue apoyo personal, encuesta y preocupación. Abre Opinión pública, expediente legislativo, agenda o agrupación correspondiente. Conserva la comparación que espacia los informes, incluida la lectura de partidas anteriores. | Corregido. Pruebas de cadencia, guardado y enlaces. |
| Peticiones e invitaciones ordinarias | `privateMessages.ts`, `appointments.ts`. Movilizaciones, votaciones con efectos empresariales, ruptura de pactos, dificultades de una cartera, despachos exteriores y ausencia familiar | Voces y motivos diferenciados. Fichas de organización, ley, partido, cartera o país. El turno se comprueba al aceptar o elegir otra fecha. La cita aceptada abre su ficha de Agenda. | Corregido. Pruebas de invitación, disponibilidad y continuidad. |
| Advertencias ministeriales privadas | `management/communication.ts` y `privateMessages.ts`. Vigilancia de cuentas, empleo, precios, actividad, transporte, seguridad y justicia. Aviso de suministro basado en la crónica cuando falta iniciativa equivalente | Conserva medidas observadas y añade la consulta del informe, materia o balance existente. | Corregido. Campañas comparadas y pruebas de gestión. |
| Presidencia y Constitución | `initiatives.ts`, `privateMessages.ts`. Vacante de jefatura, fin de mandato y reforma pendiente | Los avisos de cargo conservan su texto y artículo. El informe de reforma distingue votos previstos, umbral y resultado, con acceso a la reforma exacta. | Avisos de cargo revisados y correctos. Informe corregido. Pruebas constitucionales y de destinos. |
| Hacienda, acreedores, portavoces y organizaciones | `finance/signals.ts`. Atrasos, vencimientos, saldo, amortización, financiación de carteras y peticiones sobre IVA, Sociedades o prioridades de gasto | Separa caja, saldo del periodo, pagos vencidos y tipos legales. Abre el calendario, las cuentas, el gasto, la partida de gestión de cartera, la ley o la ficha del acreedor según el caso. La negociación sigue en la reunión. | Corregido. Pruebas de saldos, registros, competencias y navegación. |
| Consejos y cuentas a demanda | `finance/treasuryAdvice.ts`, `finance/reports.ts`, `transport/portfolio.ts`, `interior/portfolio.ts`, `justice/observations.ts` y `MinisterAdviceWindow`. Lectura de la cartera y del libro de Hacienda | Conserva los informes detallados de cuentas y los consejos de Interior y Transporte. La recomendación fiscal de gasto selecciona la cartera citada. Justicia comparte diagnóstico con sus iniciativas. | Revisado. Corregidos el foco de gasto y el diagnóstico de Justicia. |
| Economía, Exteriores y Ciencia | `exchange/signals.ts`. Dependencia, concentración, ventas, mercados accesibles, insumos tecnológicos y presión turística | Distingue importaciones, consumo para producir y ventas a precios de referencia. Abre producto o actividad seleccionada en Comercio y región seleccionada en Turismo. | Corregido. Pruebas de producto real y de destino inválido. |
| Trabajo e Industria territorial | `exchange/signals.ts`. Escasez por cualificación y prospecciones | Compara vacantes y paro del mismo perfil. Abre Empleo de la región o el yacimiento exacto. Los hallazgos siguen siendo reservas estimadas. | Corregido. Pruebas de referencias y balances. |
| Industria y recursos | `industryInitiatives.ts`. Déficit, dependencia, capacidad eléctrica, materiales, reservas, conservación y modernización | Distingue suministro servido, demanda y existencias. Usa el balance, la ficha física o el borrador de obra calculado por el motor. | Corregido. Pruebas de estrés eléctrico, obras y resolución por recuperación. |
| Transporte y obras de varias carteras | `transportInitiatives.ts`, `constructionWork.ts`. Deterioro, rehabilitación, modernización, utilización, accesos, corredores, obras suspendidas o retrasadas | Separa demanda anual equivalente, capacidad, avance y coste efectivo. Abre terminal, ruta en evaluación u obra concreta. Fechas de entrega condicionadas al ritmo. | Corregido. Pruebas de infraestructura, estimación, seguimiento y ambos relojes. |
| Servicios territoriales | `territory/initiatives.ts`, `territory/outcomes.ts`. Necesidades de conservación, seguridad, emergencias, tribunales y prisiones del registro territorial | Consulta la medida del periodo y el expediente de ese servicio en esa región. Disponibilidad según jurisdicción y competencia. Los resultados acreditan el pago y la evolución cuando corresponda. | Corregido. Pruebas territoriales de pago y ejecución. |
| Interior | `interior/initiatives.ts`, `interior/interlocution.ts`, `interior/emergency.ts`. Presiones de asilo, policía y emergencias, convocatoria extraordinaria | Conserva los desgloses y la cobertura de Fase 1B. El parte urgente separa la estimación y el recuento inicial, y enlaza el control concreto de estado de emergencia. | Fundamentos verificados. Convocatoria corregida. Pruebas de capacidad, rutas, reloj y cita. |
| Justicia agregada e individual | `justice/observations.ts`, `justice/cases/{model,actions,publicity}.ts`. Carga, dotación, prisiones, confianza, asistencia, reinserción y pagos. Avisos conocidos de instrucción, sentencia, cobertura y clemencia | Distingue asuntos, plazas, porcentaje de ocupación y días estimados. Consulta la partida y los indicadores de Justicia. Los avisos individuales conservan datos conocidos y el expediente exacto o su antecedente. | Corregido. Pruebas de casos, privacidad, partidas y aviso crítico. |
| Empresas, sindicatos de actividad y carteras productivas | `enterprises/initiatives.ts`, `enterprises/publicity.ts`, `exchange/world.ts`. Implantación, continuidad, liquidez, crecimiento, abastecimiento, empleo y cambios relevantes | Da voz a la dirección o al sindicato. Separa presupuesto, inversión ejecutada, caja, resultado mensual y valor añadido. Abre empresa, actividad y región u organización. Cita por agenda cuando sea elegible. | Corregido. Pruebas de empresas, iniciativas y conservación del emisor. |
| Interlocución social e institucional | `interlocution.ts`, `interior/interlocution.ts`, `justice/interlocution.ts`. Interés, competencia, asunto, historial y canal elegible | Mantiene los canales y plazos. Una oferta privada enlaza su condición y el compromiso conservado. Las declaraciones públicas mantienen el circuito de prensa. | Corregidos mensaje y reunión. Probados los límites, la aceptación y la agenda. |
| Compromisos, revisiones y cierres | `commitments.ts`, `initiatives.ts`, `initiativeEditorial.ts`. Avisos al acercarse el plazo e incumplirse, evaluación vigente y estados de resolución, rechazo, retirada y caducidad | El aviso agrupado abre cada acuerdo. La iniciativa conserva original, revisiones, motivo de cierre y vínculos consultables. La ficha y el historial usan la misma evidencia. | Corregido. Pruebas de acuerdo, archivo, continuidad, estados y retención. |
| Bienestar y allegados | `wellbeing/{model,activities}.ts`, `privateMessages.ts`. Umbrales de aviso, reconocimiento y encuentro familiar | Resultados con lecturas del reconocimiento y acceso a la cita registrada. Los niveles y el aviso crítico usan el modelo personal. | Corregido en informe y contexto. Pruebas de bienestar y persistencia. |
| Interrupciones y recordatorios | `interruptions.ts`, `agendaNotes.ts`, `governance.ts`, `simulation.ts` y registros de Justicia e Interior. Turnos, plenos, cambios electorales y avisos críticos | Se conserva su presentación obligatoria y su vínculo con el hecho conocido, expediente o agenda. Mensajes importantes conservan su filtro y siguen el tiempo ordinario. | Revisado y correcto. Pruebas de agenda, transición y de ambos relojes. |
| Crónica Nacional y Mundial | `news.ts`, noticias de sistemas, repercusiones y simulación mundial | La crónica conserva publicación, efectos y redacción. Comparte las mejoras del encaminamiento. | Revisión editorial fuera de alcance. Fase 3. |

#### Ejemplos y validación

- **Hacienda.** «Riesgo de impago» remitía al ministerio. El aviso distingue obligaciones atrasadas de próximos pagos y abre el **Calendario de pagos** desde la bandeja.
- **Comercio.** El aviso de abastecimiento pedía revisar alternativas en Comercio y abría el inventario de recursos. Ahora selecciona el producto citado, por ejemplo gas natural, y distingue dependencia de las importaciones y cuota del proveedor principal.
- **Empresas.** La petición de financiación atribuía pérdidas a toda empresa en dificultades. Ahora el texto depende del resultado observado y permite consultar la ficha de la empresa o pedir audiencia a quien firma.
- **Procedimiento legislativo.** Una referencia a Sociedades podía abrir la norma vigente aunque el asunto fuera un proyecto presentado. El mensaje distingue **Expediente · Impuesto de sociedades** y **Impuesto de sociedades**.

La suite completa pasó 429 pruebas, incluido Debug. Pasaron TypeScript y las compilaciones pública e interna. La comparación previa y posterior tomó 77 pasos en cada una de tres campañas con semillas 42, 731 y 193. Incluyó reloj normal, avance por mes, una campaña con obras y otra en oposición. Fechas, cifras de simulación, efectos, estados, retención y orden de envíos coincidieron en 231 observaciones. La comparación excluyó los textos y referencias de presentación y las cifras diagnósticas añadidas a los mensajes e iniciativas. Las pruebas específicas comprueban esas cifras contra su fuente.

En Chrome a 1920 × 1080 y 1366 × 768 se recorrieron Gabinete, compromiso individual, expediente presentado, aceptación y acceso a la cita, calendario de pagos, producto de Comercio y ficha de empresa. Se comprobó el retorno por Escape, la posición de lectura, el filtro, el borrador del IVA y el paso explícito a **En consideración**. La regresión de negociación verificó oferta, partida de destino, ejecución y pago acreditado en Hacienda en ambos tamaños. A 1366 × 768 se comprobó también la consulta de Tribunales desde la oposición, con financiación visible y sin controles para proponer cambios, y se leyó un informe original en una partida guardada antes de la Fase 2. Las comprobaciones de Fase 2 capturaron la consola sin errores.

En el cierre técnico del 26/12/2026, sobre el árbol final con base `5c4d7ba`, se repitieron TypeScript, las 429 pruebas de 51 archivos (sin fallos, omisiones ni cancelaciones), las compilaciones pública e interna y la comparación determinista de 231 observaciones (77 pasos por semilla 42, 731 y 193). Debug está excluido de la pública (0 archivos de Debug frente a 3 en la interna). Se repitió también el recorrido de navegador en ambas resoluciones, la consulta de Tribunales y juzgados en oposición a 1366 × 768 (675,6 M USD anuales, nivel 25/50, sin controles de modificación), la lectura de la campaña desechable anterior y las seis regresiones de negociación (presupuesto/pago, organización/ficha/borrador y ley/cita en ambos tamaños). No se detectaron errores de página ni se modificaron partidas reales. Las rutas interactivas siguen siendo representativas, no una prueba visual de cada generador.

Vite mantiene el aviso del tamaño del paquete principal y el aviso sobre la extensión de `prepare-flags` para un futuro cargador de configuración. Se registran para mantenimiento. Las validaciones en navegador seleccionaron recorridos representativos, y las pruebas de cada motor y la matriz acreditan las demás familias.

#### Continuidad

La Fase 3 aborda la presentación y los generadores de Crónica Nacional y Mundial. Puede reutilizar el significado de las magnitudes y los destinos exactos ya resueltos. La revisión completa de cada cartera, de las fichas y de los gráficos queda para sus fases específicas. Los informes antiguos conservan su redacción y muestran las referencias que el registro aún permite resolver. Cuando un destinatario ya no puede dar cita o se ha retirado una herramienta, la consulta restante depende del registro disponible.

<a name="rev-ui-002-fase-3"></a>
### Fase 3 — Crónica Nacional y Mundial

La intervención recorre los generadores de prensa nacionales e internacionales sobre la Fase 2 publicada. Los despachos nuevos ganan contexto y accesos exactos. El teletipo y la portada comparten la lectura editorial de cada entrada. Los artículos conservan el dato de su publicación y pueden recuperar antecedentes, consultas y documentos todavía disponibles. El informe de entrega recoge los circuitos, la matriz por familia, ejemplos, comprobaciones y límites. [Informe de Fase 3](rev-ui-002-fase-3.md)

### Fase 4 — Modelo ministerial

Consolidación del modelo ministerial, revisión de Hacienda, Interior y Justicia, auditoría de Transporte y preparación de la transformación progresiva de las restantes carteras. La auditoría distingue las herramientas especializadas de las competencias y accesos heredados. [Informe y matrices](rev-ui-002-fase-4.md) · [Guía de incorporación](../arquitectura.md#incorporar-una-cartera-especializada)

<a name="rev-ui-002-fase-4-retorno-contextual"></a>
#### Hallazgo de navegación — Escape inmediato al volver a Crónica (corregido en Fase 7)

**Fecha:** 27/12/2026. **Estado inicial:** defecto reproducido; no corregido en la intervención editorial. **Estado actual:** corregido y validado en Fase 7; publicación autorizada por Jorge. **Prioridad orientativa:** normal (continuidad contextual, con alternativa disponible). Evidencia: navegador a 1366 × 768, campaña desechable en oposición, compilación y fixture de prueba originales del commit publicado `8c44297ef75476964c40967b041fdb2309ae91b6` y versión local de corrección editorial. Se reprodujo dos veces de dos en la versión corregida y también en la compilación original sin cambios.

1. En oposición, abrir una noticia que enlace a la partida «Tribunales y juzgados» de Justicia.
2. Seguir el enlace contextual, consultar el presupuesto en modo de solo lectura y pulsar «Cerrar cartera» para retornar al artículo.
3. Pulsar Escape inmediatamente tras el retorno, sin esperar al próximo repintado.

**Resultado esperado:** Escape cierra el artículo al que se acaba de volver, respetando la navegación contextual. **Resultado observado:** se abre Inicio en su lugar. Si se esperan dos fotogramas de navegador (`requestAnimationFrame`) antes de pulsar Escape, o se cierra explícitamente el artículo con su X, el recorrido pasa. No se detectaron pérdida de datos ni modificaciones de partidas reales. La incidencia antecede a la corrección editorial; no implica una causa interna confirmada ni autoriza modificar la navegación. **Resolución en Fase 7.** Sobre `87fcb8a` el fallo persistía en ambas resoluciones, al pulsar Escape por teclado y al primer cambio del DOM tras cerrar Justicia. La consulta de origen permanecía oculta hasta el repintado siguiente. Se cambió únicamente el efecto que restaura Crónica y Mensajes privados en `src/App.tsx` por un efecto de disposición (`useLayoutEffect`), sin reconstruir el gestor de ventanas. Sobre la compilación pública corregida pasaron las cuatro variantes (teclado y primer cambio del DOM en 1366 × 768 y 1920 × 1080): se recupera el artículo, el foco en «Tribunales y juzgados» y Escape no abre Inicio. La prueba de navegador temporal reproduce el fallo y valida la solución.

### Fases 5 y 6 — Estado de la nación, territorio y fichas

Aprobadas y publicadas en `93c638b` y `87fcb8a`. La Fase 6 unifica el PIB y explica el crecimiento económico según [D-218](../decisiones.md#d-218), con patrimonio, fichas y retornos compartidos. [Entregas y validaciones anteriores](../handoff.md#entrega-publicada--rev-ui-002--fase-6).

<a name="rev-ui-002-fase-7"></a>
### Fase 7 — Integración, estabilidad y cierre

Base publicada `87fcb8aa1364cf82e74bb07f6df7e6112d570243`; validación sobre su árbol local con la corrección de Escape. Se comprobó a ambas resoluciones, en campañas desechables independientes:

- Gobierno de inicio: población → partida Policía migratoria (consulta sin efecto y ajuste explícito de un nivel) → retorno con foco; Hacienda → borrador IVA al 18 % → ficha → presentación; nota de Agenda → avance de un día → aviso → recarga con propuesta, nota y financiación conservadas.
- Gobierno con varios balances y oposición: PIB único y ayuda coincidentes entre HUD y Estado de la nación, ingresos, gastos, saldo, caja y relación deuda/PIB según el libro; empleo de Andalucía y retorno con desplazamiento y foco; servicio de Justicia y dotación territorial sin refuerzo involuntario, restricciones de oposición; Vivienda → colectivo y representante → recuperación del asunto, filtro y foco.
- Gobierno con balances: informe de Gabinete → remitente → Agenda → ficha → turno y discreción del borrador conservados; Mi dinero → automóvil inventariado → mapa → retorno a la propiedad y filtro, sin movimiento patrimonial.
- Crónica: diligencias públicas de caso controlado → expediente → protagonista → expediente → retorno al mismo artículo y filtro, casos judiciales intactos.
- Guardado anterior de Fase 3: carga, avance y nueva recarga con continuidad de fecha y país. Cuatro comprobaciones de Escape documentadas arriba.

**Validación técnica:** en la sesión original, 442/442 pruebas automatizadas (0 fallos, cancelaciones, omisiones o pendientes), compilaciones pública e interna correctas, 0 archivos Debug en la pública y 3 en la interna; las diez sesiones de navegador pasaron sin errores de aplicación tras completar los recorridos. Lumbre verificó el registro de resultados y la coincidencia temporal con la única modificación de código, ejecutó `tsc --noEmit --strict` con éxito y repitió las diez sesiones y las cuatro regresiones de Escape sobre la compilación pública final: 14/14 superadas. No se repitieron auditorías exhaustivas ni comparaciones deterministas de estados: la única corrección es de presentación y retorno contextual; no cambia motores, reglas, permisos, dependencias ni formato de guardado. Las 635 comparaciones deterministas son de Fase 6, no de esta entrega.

**Límites:** se probaron recorridos representativos, no todas las leyes, infraestructuras, citas, posibilidades de actuación ni combinaciones de ventanas; la oposición se comprobó como escenario controlado, no como una campaña política completa. No se tocaron partidas de Jorge. El equilibrio, la calibración y la riqueza narrativa quedan fuera de alcance. Se conserva [REV-SOC-003](#rev-soc-003) como investigación futura, junto con las demás revisiones abiertas.

Cierre técnico de REV-UI-002, sin incidencias bloqueantes identificadas. Jorge autorizó la publicación el 27/12/2026; D-217 y, posteriormente, D-185 son los siguientes desarrollos previstos, sin implementación anticipada.

---

<a name="seccion-patrimonio"></a>
<a name="seccion-patrimonio-revisiones--patrimonio-personal"></a>
# Revisiones — Patrimonio personal

Registro de pendientes ya recogidos en [bienestar personal, sección 9](../bienestar-personal.md). No sustituye dicho diseño ni autoriza cambios.

<a name="seccion-patrimonio-rev-pat-001--diversidad-económica-npc"></a>
## REV-PAT-001 — Diversidad económica NPC

Pendiente. En simulaciones de 30 años casi desaparecen niveles bajo y muy bajo. España, semilla 42: cinco bandas 15/28/80/43/5 → 1/13/145/83/9; semilla 731: 17/31/79/41/3 → 1/11/125/76/4. Revisar ahorro, pérdidas, inflación, umbrales, contexto nacional y relevo. No imponer cuotas artificiales. Comparar distribución, medianas y cohortes a 5/10/30 años. Resultados previos, no nueva reproducción.

<a name="seccion-patrimonio-rev-pat-002--mercado-y-progresión"></a>
## REV-PAT-002 — Mercado y progresión

Pendiente. Observar variedad, precios, renovación, atractivo, apreciación inmobiliaria, depreciación móvil, consecuencias políticas/sociales de remuneración, usabilidad del mapa y diversión de progresión. No son fallos confirmados. Recoger pruebas antes de proponer ajustes.

<a name="seccion-patrimonio-rev-pat-003--liquidez-npc"></a>
## REV-PAT-003 — Liquidez NPC

Atendida en D-185. El efectivo de otras personalidades se estima por perfil económico y se separa de la parte ilíquida al realizar su primer movimiento negociado. Esto conserva el patrimonio agregado. Las pruebas verifican saldos insuficientes, transferencias recíprocas, multas, vencimientos y guardados anteriores. La distribución patrimonial de largo plazo sigue su revisión propia. [Modelo y validación](../patrimonio-y-negociacion.md) · [REV-PAT-001](#seccion-patrimonio-rev-pat-001--diversidad-económica-npc)

# Revisiones — Dinámica política y social

<a name="rev-soc-001"></a>
## REV-SOC-001 — Recorrido y recuperación de popularidad

Observación del 24/12/2026. Jorge planteó que incluso una gestión excelente podría quedarse lejos de las cifras más altas. D-185 conservó la base de 40 % de economía y estabilidad, 35 % de organizaciones y 25 % de inquietudes. Se comprobó un máximo de 100 % tras seis respaldos públicos en condiciones excepcionales, un mínimo de 15,5 % en una crisis controlada y la recuperación posterior a un 53,6 %. El motor calculó las cifras. Las campañas ordinarias y sus variantes con redes de acuerdos muestran rangos más estrechos. La frecuencia de los extremos en juego abierto y el equilibrio general de las áreas de gestión quedan por revisar. [D-208](../decisiones.md#d-208) · [Comparativa y escenarios de D-185](../handoff.md#entrega-de-d-185--el-arte-de-negociar)

<a name="rev-soc-002"></a>
## REV-SOC-002 — Acumulación de reacciones y memoria

Fecha: 24/12/2026. Pendiente. Prioridad orientativa: normal. Hipótesis de diseño, no defecto confirmado: transformaciones próximas pueden generar reacciones encadenadas que el motor actual quizá no represente suficientemente. Auditar reacciones temporales, memoria, inquietudes, movilización y acontecimientos; comparar cambios de distinta magnitud y contexto, apoyo y oposición, persistencia de efectos y ausencia de duplicidades. Determinar si basta reutilizar mecanismos existentes o se necesita acumulador compartido. No fijar decay, umbrales ni nuevos índices antes de acordar solución. [D-207](../decisiones.md#d-207) · [D-209](../decisiones.md#d-209).

<a name="rev-soc-003"></a>
## REV-SOC-003 — Valoración contextual y repercusión de las decisiones

Pendiente de investigación. Durante sus partidas, Jorge observó cambios de la remuneración presidencial con una repercusión mostrada de 0,0 puntos porcentuales sobre la popularidad, y noticias legislativas que describían sobre todo el trámite. Son observaciones de juego. Conviene comprobar el efecto registrado, el redondeo y las reacciones que llegan con el tiempo antes de atribuirles una causa.

Investigar decisiones de distinta naturaleza y magnitud en varios contextos económicos, sociales e institucionales. Comparar quién gana y quién pierde, los intereses de los actores, los antecedentes, los compromisos y los resultados posteriores. Buscar reacciones favorables y desfavorables sin prescribir una opción política. Revisar cómo la prensa puede contar mejor las reacciones que la partida realmente genera. [Acumulación y memoria](#rev-soc-002) · [Recorrido de la popularidad](#rev-soc-001) · [Veracidad informativa](../principios-diseno.md#veracidad-trazabilidad-y-acceso-contextual-a-la-información)

La investigación determinará qué mecanismos existentes sirven y qué lagunas quedan. El sueldo es un caso de prueba para esa revisión. La Fase 7 registra la observación como trabajo futuro, sin aprobar fórmulas, coeficientes ni arquitectura.

---

# Revisiones — Mantenimiento técnico y arquitectura

<a name="rev-tec-001"></a>
## REV-TEC-001 — Hallazgos arquitectónicos y deuda técnica no crítica (auditoría sobre `7ad635a`)

Fecha: 25/12/2026. Estado: pendiente. Prioridad orientativa: baja (mantenimiento aplazable; no bloquea el desarrollo jugable ni autoriza refactorizaciones sin encargo). Fuente: auditoría de código y mantenimiento técnico ejecutada sobre la versión basada en `7ad635a66f23150184c27d136f4f8d3f7d9274b7`.

### Defectos confirmados

- Ninguno pendiente tras la auditoría. Durante la línea base inicial se confirmó una prueba desactualizada (`src/game/ministries.test.ts`, que comprobaba el antiguo menú de *Indicadores* previo a D-201/D-202/D-204), corregida dentro del alcance de la intervención (405/405 pruebas superadas).

### Posibles redundancias

- Ninguna crítica pendiente tras consolidar `semanticEffectTone` (`src/game/newsEditorial.ts`) sobre `semanticModifierTone` (`src/game/publicOpinion.ts`).

### Mejoras de arquitectura (Categoría C — no modificadas)

- **Identificación heurística de protagonista en prensa (`resolveNewsProtagonist` en `src/game/newsEditorial.ts`):** cuando un despacho incluye varias referencias `{ kind: 'person' }`, la selección de protagonista depende de heurísticas sobre titular, resumen y rol. Como mejora futura cuando se amplíe el motor de acontecimientos, convendría emitir metadatos explícitos de protagonista en el propio despacho.
- **Módulos extensos con responsabilidades concentradas:** `src/App.tsx` (~1.605 líneas), `src/components/CalendarAgendaPanel.tsx` (~1.642 líneas) y `src/components/NationPeopleSocietyViews.tsx` concentran coordinación o subvistas extensas. Funcionan correctamente y no requieren reconstrucción inmediata; valorar descomposición gradual solo cuando un encargo funcional actúe sobre esas áreas.
- **Clasificación de paquetes de tipos en `package.json`:** `@types/d3-geo` y `@types/topojson-client` figuran en `dependencies` en lugar de `devDependencies`. No afecta al cliente compilado en `dist/`, pero conviene reubicarlos en una limpieza de dependencias de producción.
- **Aviso de configuración en Vite (`vite.config.ts:5`):** `import "./scripts/prepare-flags"` omite la extensión `.mjs`/`.ts` explícita, generando un aviso no bloqueante durante la carga de configuración de Vite.

### Hipótesis pendientes

- **Exportaciones internas de `src/game/` sin consumidores actuales:** existen funciones y constantes exportadas en módulos de dominio (`politics.ts`, `regions.ts`, `opinions.ts`, `constitution/rules.ts`, entre otros) sin llamadas externas detectadas en la interfaz actual. Se han conservado de forma preventiva porque podrían actuar como API del motor para futuras fases (sistema electoral, expansión territorial o nuevas carteras) o requerir revisión específica por dominio antes de retirarse.

---

<a name="auditoria-campana-d225-2026-12-30"></a>
# Revisiones — Auditoría de campaña D-225 (30/12/2026)

**Origen:** prueba independiente de Lumbre solicitada por Jorge. **Versión:** [`f6c466174c0c3c1109e4d6ce32a002ec62830b96`](https://github.com/JREdesign/Mandate/tree/f6c466174c0c3c1109e4d6ce32a002ec62830b96) (D-225). Informe remitido a Jorge el 30/12/2026. **Estado:** evidencia registrada para futuras revisiones; ninguna corrección ni decisión de diseño aprobada en este informe.

## Metodología y alcance

Se ejecutaron 22 recorridos de simulación, con las semillas 42 y 731, en campañas desechables iniciadas el 01/01/2027. Se compararon escenarios base sin intervención, decisiones de Gobierno y pruebas aisladas de aranceles, financiación judicial y reversión de presupuestos, a horizontes de 12, 48 y 60 meses según el ensayo; algunos llegan a enero de 2032. Las ramas comparables partieron del mismo estado inicial por semilla. Se utilizaron las funciones de decisión y el calendario del propio juego, sin alterar directamente los valores internos para forzar los resultados.

La prueba aporta evidencia sobre el motor y sus consecuencias, no certifica la usabilidad visual: el navegador de la nube no consiguió conectar con el servidor de pruebas. No se modificaron código, repositorio ni partidas reales durante la simulación. No se trata de una auditoría exhaustiva de todas las mecánicas; distinguir los resultados reproducidos de las hipótesis y volver a comprobarlos sobre la versión vigente antes de decidir una solución. No confundir estas pruebas con las comprobaciones técnicas y visuales de la [entrega D-225](../handoff.md#consolidación-visual-y-preparación-de-economía-d-225).

<a name="rev-ext-001"></a>
## REV-EXT-001 — Vigencia de aranceles y periodo contabilizado

**Estado:** pendiente. **Clasificación:** incoherencia temporal reproducible; confirmar la semántica prevista antes de atribuir un defecto de implementación. **Prioridad orientativa:** alta de coherencia temporal. Referencias: [Exteriores](../asuntos-exteriores.md), [Comercio y economía mundial](../comercio-y-economia-mundial.md).

### Reproducción

1. Iniciar una campaña nueva con semilla 42 o 731 y avanzar al 01/02/2027, tras el primer cierre mensual.
2. Proponer un arancel del 15 % al petróleo estadounidense. El expediente indica entrada en vigor el 01/05/2027 y vencimiento el 01/05/2030.
3. Avanzar al 01/05/2027 y comparar el balance identificado como abril con el de la campaña de control de la misma semilla, sin arancel.
4. Avanzar al vencimiento y repetir la comparación para el balance identificado como abril de 2030.

**Esperado para una lectura de periodos vencidos:** las operaciones de abril no incorporan una medida que entra en vigor el 1 de mayo, ni dejan de incorporar una vigente hasta esa fecha. **Observado:** el cierre del 01/05/2027 atribuye los efectos del arancel al balance de abril. En semilla 42, los ingresos arancelarios del balance de abril pasan de 384,1 a 554,0 M USD frente al control; el precio medio del petróleo importado, de 739,2 a 769 USD por tonelada. Las compras estadounidenses pasan de unos 2,163 a 2,000 millones de toneladas. En el cierre del 01/05/2030 se observa el desfase inverso: el arancel deja de operar en el balance de abril, aunque vence el 1 de mayo. El comportamiento temporal se reproduce con ambas semillas. En ambos casos se trata de un efecto en el balance mensual, no de una prueba de compras diarias.

**Indicio técnico:** `src/game/exchange/pricing.ts` consulta vigencia respecto de `state.currentDate`; `tradeReadings.ts` presenta el periodo mensual anterior. Contrastar límites del periodo y orden de cierre con el diseño, no sustituir fechas ni alterar cálculos sin verificar. Distinguir las repercusiones diplomáticas inmediatas del anuncio (deliberadamente anteriores a la vigencia) de las consecuencias materiales del arancel. El arancel demostró efectos sobre precios, sustitución de proveedores y relación bilateral sin provocar automáticamente desabastecimiento cuando existían alternativas.

**Pruebas pendientes:** intervalos en fechas de vigencia y vencimiento, distintos modos de avance del calendario, conservación de vencimiento único y coherencia de periodo, ingresos y condiciones comerciales; verificar en navegador la lectura del expediente y del balance. No presupone cambio de política comercial ni nuevas mecánicas.

<a name="rev-jus-001"></a>
## REV-JUS-001 — Financiación operativa y capacidad judicial

**Estado:** pendiente de investigación. **Clasificación:** hipótesis de desequilibrio importante, no defecto confirmado. **Prioridad orientativa:** normal de equilibrio. Referencia: [Justicia](../justicia.md).

### Reproducción y resultados

1. Iniciar campañas nuevas con la misma semilla (42 y, como réplica independiente, 731).
2. Cambiar exclusivamente la financiación de «Tribunales y juzgados» a nivel 25 (base), 30, 35, 40 o 50. Mantener los 5.650 jueces iniciales, sin contratar ni construir instalaciones.
3. Comparar asuntos pendientes, espera estimada y gastos al mismo cierre tras 48 meses. Extender los recorridos aislados hasta 60 meses para comprobar evolución posterior.

| Nivel | Pendientes (42) | Espera estimada (42, días) | Pendientes (731) | Espera estimada (731, días) |
| --- | ---: | ---: | ---: | ---: |
| 25 (base) | 3.709.206 | 170,71 | 3.688.577 | 170,01 |
| 30 | 2.408.183 | 106,09 | 2.387.356 | 105,24 |
| 35 | 853.998 | 36,00 | 833.173 | 34,98 |
| 40 | 0 | 0 | 0 | 0 |
| 50 | 0 | 0 | 0 | 0 |

El nivel 40 vacía la bolsa de asuntos pendientes en 44 meses en ambas semillas. El nivel 50 adelanta ese resultado entre dos y cuatro meses (42 y 40 meses respectivamente). El incremento previsto al inicio al pasar de 25 a 40 es de unos 201 M USD anuales; el gasto efectivo adicional acumulado en cuatro años es de aproximadamente 1.065 M USD (semilla 42; 1.064 M USD en 731), alrededor del 1,8 % del gasto total de Justicia en el escenario base.

**Interpretación:** reducir una acumulación judicial no es necesariamente erróneo. Cero días representa la espera estimada a partir de la cola (no la duración real de los juicios). La hipótesis es que vaciar por completo esa bolsa resulta demasiado accesible con financiación operativa aislada, y que puede restar importancia a las dotaciones complementarias. Antes de tocar coeficientes, contrastar los límites de capacidad efectiva por juez, personal, instalaciones, mantenimiento, carga de entrada y rendimientos de financiación con el diseño previsto.

**Pruebas pendientes:** replicar en la versión vigente, comparar presupuesto aislado, contratación, obras y combinaciones a igual gasto efectivo y en regiones con dotaciones iniciales diferentes; conservar la diferenciación entre espera, asuntos entrantes, resueltos y pendientes. No aprobar reequilibrio por este informe.

<a name="rev-soc-004"></a>
## REV-SOC-004 — Repercusiones de cambios presupuestarios revertidos

**Estado:** pendiente. **Clasificación:** comportamiento reproducido; abuso narrativo de impacto pequeño. **Prioridad orientativa:** normal. Relacionado con [REV-SOC-002](#rev-soc-002), [REV-SOC-003](#rev-soc-003), [Hacienda](../hacienda-publica.md), [Interior](../interior.md) y [Justicia](../justicia.md).

### Reproducción

1. Iniciar campaña y conservar un escenario de control de igual semilla sin intervención.
2. El 01/01/2027 subir «Seguridad pública» y «Tribunales y juzgados» del nivel 25 al 50.
3. Devolver las dos partidas al 25 ese mismo día, sin avanzar el reloj entre decisiones.
4. Avanzar al cierre y comparar las cuentas y los resultados de servicios.
5. Repetir mensualmente durante un año, comparando también popularidad y noticias con el control.

**Observado:** permanecen noticias del incremento anunciado y repercusiones favorables, pese a revertir la asignación antes de que se ejecute. Las cuentas de Hacienda, Seguridad y Justicia al cierre coinciden con la partida sin intervención (igualdad de los datos comparados). Tras repetir durante un año, la popularidad es 0,2 puntos superior al control en la semilla 42 y 0,1 en la 731.

**Interpretación:** no es una estrategia dominante, pero permite obtener rédito narrativo sin realizar el gasto. Anunciar y rectificar pueden ser decisiones legítimas y no tienen por qué carecer de reacción pública. Investigar si el registro refleja la rectificación o si conviene consolidar cambios previos a su ejecución y limitar la acumulación de valoraciones incoherentes, preservando la diferencia entre anuncio, compromiso, ejecución y resultado.

**Pruebas pendientes:** comparar reversión el mismo día y en días distintos, reacción en ambos sentidos, umbrales y periodos de recuperación, presupuesto realmente ejecutado y relato de Crónica. Evitar eliminar repercusiones legítimas; no fijar una solución sin aprobación.

<a name="rev-eco-001"></a>
## REV-ECO-001 — Calibración económica y popularidad al inicio

**Estado:** pendiente de investigación. **Clasificación:** posible problema de calibración, no fallo demostrado; verificar si el arranque difícil es deliberado. **Prioridad orientativa:** normal. Relacionado con [REV-SOC-001](#rev-soc-001) y [D-218](../decisiones.md#d-218).

### Reproducción y resultados

Iniciar campaña con semillas 42 y 731, no intervenir durante seis meses y registrar PIB real, crecimiento anualizado, desempleo y popularidad en apertura y tras los cierres mensuales.

| Fecha | Resultado de ambas semillas |
| --- | --- |
| Enero de 2027 | Popularidad 54 %, paro 10,18 %, referencia de crecimiento +4,1 %. |
| 01/02/2027 | Paro ≈12,3 %; crecimiento anualizado del PIB ≈−20,8 %. |
| 01/03/2027 | Popularidad 25,5 % en ambas. |
| 01/07/2027 | Popularidad ≈46 %. |

El PIB real cae alrededor del 1,9 % en el primer cierre, pero la extrapolación anual lleva a cero el componente económico de la aprobación. Puede ser un arranque deliberadamente difícil; si no lo es, la transición entre los valores iniciales y los primeros balances simulados podría castigar al jugador de forma desproporcionada.

**Hipótesis y pruebas pendientes:** contrastar datos de apertura, referencia y ventana temporal del crecimiento y su uso en la valoración de la economía. Separar un salto causado por la inicialización de una crisis genuina que deba trasladarse a la opinión pública. Repetir con más semillas y acciones de inicio, comprobar coherencia de series y no suavizar indiscriminadamente todas las crisis. No alterar la fórmula ni el equilibrio sin validar el diseño.

## Resultados positivos y recomendaciones

- En las partidas sin intervención el paro desciende a aproximadamente el 6 % y la deuda/PIB al 69 % tras cuatro años; en las elecciones de 2031 una semilla conserva el Gobierno y la otra lo pierde. No hay victoria electoral asegurada por la economía.
- La actuación policial muestra consecuencias diferenciadas en el escenario activo: mejor cobertura y menor incidencia estimada, aunque aumenta el registro. Es coherente con la distinción de [REV-INT-001](#seccion-interior-rev-int-001--incidencia-y-registro); la campaña activa combina medidas y no permite atribuir de forma aislada todo el cambio a una sola partida.
- El arancel encarece el petróleo, desplaza parte de las compras a otros proveedores y deteriora la relación bilateral. No provoca automáticamente desabastecimiento cuando existen alternativas.
- Las campañas continuaron tras guardar y cargar; las cuentas públicas y el comercio conservaron los datos comprobados en el control de recarga a 12 meses.

Propuesta de orden de revisión: primero REV-EXT-001 y REV-JUS-001, después REV-SOC-004 y REV-ECO-001. Son cuestiones acotadas para la fase de revisión; no justifican adelantar funcionalidades, alterar roadmap ni añadir nuevas mecánicas. Registrar cualquier reproducción posterior con la versión realmente probada y no presentar una hipótesis como defecto confirmado o decisión aprobada.

<a name="resolucion-auditoria-d225"></a>
## Resolución de los hallazgos de D-225

La copia de trabajo partió de `a505b76`. Ese commit solo añade el informe y su enlace. El código reproducido antes de intervenir es el de `f6c4661`. Las comparaciones utilizan las semillas 42 y 731, las decisiones ordinarias del juego y el calendario común. Los datos que siguen corresponden a una revisión posterior y complementan la auditoría original.

| Hallazgo | Estado de esta revisión |
| --- | --- |
| REV-EXT-001 | Corregido y verificado. El cierre aplica las medidas comerciales del mes que está contabilizando. |
| REV-JUS-001 | Reproducido. La capacidad sigue el diseño vigente. El peso de la financiación frente a plantilla y obras queda pendiente de una decisión de equilibrio. La ayuda ya distingue cola y duración del expediente. |
| REV-SOC-004 | Corregido y verificado. El anuncio y su rectificación quedan en la Crónica. La repercusión del ajuste corresponde a la asignación mantenida al cierre. |
| REV-ECO-001 | Reproducido. La ayuda ya distingue el cambio observado de su tasa anualizada. La coherencia económica de la apertura y la sensibilidad de la aprobación quedan pendientes de calibración. |

### REV-EXT-001 · Vigencia de las medidas comerciales

`advanceEconomyAndConstruction` cierra el mes al llegar al día 1 del siguiente. Las compras, los precios, las entregas y el cobro arancelario salen de una sola liquidación. La consulta de precios de los bienes físicos y agregados usaba el día de contabilización para comprobar la vigencia. El embargo se volvía a consultar con ese mismo día al adjudicar entregas y al planificar viajes.

El mercado usa ahora la vigencia del último día incluido en el balance para aranceles, embargos y acuerdos comerciales o de suministro sujetos a esa consulta. También se usa al comprobar el embargo de una entrega y al excluir socios en viajes. La fecha de retiro sigue siendo efectiva cuando el Gobierno lo decide. Una retirada el 15 de octubre se refleja en el balance de octubre con la regla vigente el día 31. Los contratos precisos conservan su propio criterio mensual de entrega y las sanciones siguen mostrando su condición institucional en la fecha actual. La valoración diplomática se aplica al aprobar o retirar la medida. Se conserva el aviso único de vencimiento. Los asientos históricos de campañas previas conservan sus importes.

| Periodo y semilla | Recaudación arancelaria antes → después (M USD) | Precio medio del petróleo antes → después (USD/t) | Compras a EE. UU. antes → después (millones de t) |
| --- | ---: | ---: | ---: |
| Abril 2027 · 42 | 554,0 → 382,4 | 769,0 → 739,1 | 2,000 → 2,131 |
| Abril 2027 · 731 | 541,3 → 365,8 | 767,4 → 736,8 | 2,051 → 2,183 |
| Mayo 2027 · 42 | 586,0 → 585,9 | 777,4 → 777,2 | 2,067 → 2,067 |
| Abril 2030 · 42 | 543,5 → 724,4 | 774,2 → 805,4 | 2,146 → 2,014 |
| Abril 2030 · 731 | 485,2 → 628,3 | 758,8 → 798,1 | 1,681 → 1,566 |
| Mayo 2030 · 42 | 560,8 → 560,9 | 773,6 → 773,7 | 2,216 → 2,216 |

La recaudación de la tabla abarca todos los productos. Los controles de abril de 2027 cobraron 384,1 y 367,4 M USD. El intercambio de la campaña con el anuncio ya incorpora el cambio diplomático, de −6,32 y −6,37 puntos respectivamente, de modo que sus rutas pueden diferir del control aun bajo el arancel general. La prueba concilia los cobros de Hacienda con el comercio y verifica el tipo sobre las compras efectivas. Se revisaron el mes intermedio, la retirada anticipada, el guardado con la medida pendiente y vigente y ambos relojes. La agregación mensual conserva una sola situación comercial al terminar el periodo. Repartir una vigencia que cubra parte del mes requeriría decidir cómo representar sus compras y precios. Las perturbaciones comerciales del extranjero pertenecen al registro mundial, con su propio ciclo de vida. [Exteriores](../asuntos-exteriores.md#sanciones-y-asesoramiento) · [Comercio](../comercio-y-economia-mundial.md#gobierno-y-fiscalidad-provisional)

### REV-JUS-001 · Financiación, jueces e instalaciones

Se reprodujeron los cinco niveles de financiación de los tribunales con 5.650 jueces y el inventario inicial de 3.900 juzgados. La tabla compara cierres después de 48 meses. El gasto adicional incluye el efecto en el gasto total de Justicia respecto al control de la misma semilla. Las cifras se presentan en el orden 42 / 731.

| Actuación | Asuntos pendientes a 48 meses | Jueces a 48 meses | Gasto adicional a 48 meses (M USD) | Primer mes con la cola vacía |
| --- | ---: | ---: | ---: | ---: |
| Control · nivel 25 | 3.709.206 / 3.688.577 | 5.650 / 5.650 | 0 / 0 | Por encima de 60 meses |
| Financiación · nivel 30 | 2.408.183 / 2.387.356 | 5.650 / 5.650 | 351 / 351 | Por encima de 60 meses |
| Financiación · nivel 35 | 853.998 / 833.173 | 5.650 / 5.650 | 710 / 711 | Por encima de 60 meses |
| Financiación · nivel 40 | 0 / 0 | 5.650 / 5.650 | 1.065 / 1.064 | 44 / 44 |
| Financiación · nivel 50 | 0 / 0 | 5.650 / 5.650 | 1.112 / 1.155 | 42 / 40 |
| Objetivo de 8.500 jueces · nivel 25 | 9.487 / 6.381 | 7.604 / 7.604 | 387 / 387 | 49 / 49 |
| Obras nacionales · 112 juzgados · nivel 25 | 3.709.225 / 3.688.595 | 5.650 / 5.650 | 570 / 584 | Por encima de 60 meses |
| Nivel 35, objetivo de 6.225 jueces y 43 juzgados | 0 / 0 | 6.225 / 6.225 | 1.270 / 1.273 | 40 / 40 |

Las primeras incorporaciones del objetivo de 8.500 llegan en el mes 10. En el mes 60 se alcanzan 8.174 jueces y una capacidad mensual cercana a 903.000 asuntos, frente a unos 756.000 con el nivel 40 aislado. A cuatro años, la diferencia de nómina respecto al control es de 282–283 M USD. Los 112 juzgados tienen un coste adjudicado de 952 M USD, comparable al aumento de financiación aislado. Su gasto se reparte según avance de obra y el proyecto sigue en ejecución al mes 60. La combinación tiene un coste adjudicado de 365,5 M USD en obras y una nómina adicional de 142 M USD en cuatro años. Los 43 juzgados se entregan en los meses 49 y 48. A partir de la entrega se abonan la operación y la conservación.

En el ensayo focalizado, 10 juzgados de Madrid cuestan 85 M USD y entran en servicio en los meses 25 y 24. En la semilla 42, la capacidad nacional del mes 48 sube de 651.712 a 651.963. Madrid tiene 573 juzgados en ese cierre y el conjunto del país conserva los 5.650 jueces. El refuerzo operativo 40 vacía la cola en Madrid, Andalucía y Galicia en el corte de 48 meses. El contraste con la obra focalizada muestra por qué a largo plazo conviene mirar la capacidad y los asuntos que entran además de la cola.

**Causa.** La ocupación de salas, la plantilla desplegada, la productividad de referencia y el funcionamiento pagado multiplican la capacidad. Los fondos efectivos de Tribunales y juzgados aportan el 55 % del factor operativo. La capacidad entregada sube aproximadamente de 1,00 a 1,28 al pasar de 25 a 40. Se respeta el techo operativo, se cubre el flujo de nuevos asuntos y el excedente reduce la cola. A igualdad de jueces, añadir instalaciones aporta un factor más pequeño y depende de la entrega efectiva. Interior aporta el flujo penal a partir de los delitos atendidos. La cola, el flujo resuelto y la capacidad se concilian. La espera nacional pondera por los asuntos resueltos en cada región. Un valor de cero indica una cola agotada y los procedimientos siguen sus plazos propios.

**Propuesta para aprobación.** Si se busca que la ampliación de plantilla y salas compita mejor con la subida aislada, ensayar un rendimiento del 60 % sobre el excedente de financiación efectiva de Tribunales y juzgados por encima del 100 %, solo en su aportación al factor operativo. Mantener el tramo hasta el 100 %, la formación y el resto de partidas. Con los demás factores fijos, el refuerzo 40 observado en la semilla 42 pasaría de unas 752.000 a 712.000 resoluciones potenciales al mes 48. Esta es una sensibilidad de un cierre, todavía sin proyectar las trayectorias nacionales ni el reparto territorial de la cola. Antes de aprobar la cifra definitiva conviene contrastar asignaciones regionales, plazos, asimetrías de plantilla y el rendimiento de obras entregadas con ambas semillas. La alternativa de conservar el modelo vigente mantiene una vía de mejora rápida, con la contratación como mayor expansión estructural. Un techo físico estricto por salas reforzaría la construcción, a cambio de exigir una revisión de inventarios, turnos y modelos regionales. [Justicia](../justicia.md#cierre-judicial-y-penitenciario)

### REV-SOC-004 · Rectificación de partidas presupuestarias

Interior y Justicia publicaban y encolaban la reacción del primer ajuste relevante. Los intervalos de recuperación silenciaban el siguiente anuncio, incluidas las rectificaciones. Tras una reversión ya se había encolado una reacción que podía aumentar la satisfacción, modificar las relaciones y repercutir en la aprobación. El mismo patrón existía en el aviso de Transporte. El ajuste general de Hacienda publicaba ambos movimientos, cada uno con su propia repercusión.

El anuncio sigue llegando a la Crónica en el momento de la decisión. Si se revisa antes del cierre, el artículo de rectificación enlaza al anuncio y a la partida. Se conserva una actualización por partida y periodo. La cola común guarda el nivel de partida mientras ese cierre está pendiente. Calcula la repercusión sobre el cambio mantenido y conserva los umbrales de relevancia. Cuando se restablece el nivel anterior, la Crónica conserva lo ocurrido y ese ajuste deja de tener un efecto político. Las modificaciones discretas conservan el nivel de partida para que el fin del intervalo de recuperación no convierta una vuelta al valor anterior en un recorte ficticio. Las reacciones de otros hechos de Hacienda mantienen su calendario habitual.

La primera comparación mes a mes encontró un segundo acoplamiento. Los anuncios presupuestarios ocupaban huecos en la lista de 40 titulares usada para evitar repeticiones. En la semilla 42, el 1 de julio reapareció un suceso sobre el coste de transporte en China que había desplazado el anuncio de actualidad previsto sobre India. La cobertura de asignaciones conserva su frecuencia propia y queda fuera de ese cupo. Así, la Crónica conserva el relato y la selección de los sucesos de la campaña sigue sus condiciones habituales.

| Repetición durante 12 meses | Control antes y después | Reversiones antes de corregir | Reversiones tras corregir |
| --- | ---: | ---: | ---: |
| Semilla 42 · popularidad | 50,7 % | 50,9 % | 50,7 % |
| Semilla 731 · popularidad | 49,1 % | 49,2 % | 49,1 % |

Se compararon reversión el mismo día, al día siguiente y una semana más tarde, por debajo y por encima del intervalo original de reacción. Las cuentas, los indicadores de seguridad, los asuntos pendientes, la satisfacción y la popularidad coincidieron con el control en los doce cierres de las dos repeticiones anuales en ambas semillas. Los aumentos, reducciones y cambios sucesivos mantenidos conservan su reacción una vez llegada la liquidación y el gasto efectivo sigue sus vías ordinarias. La Crónica utiliza un anuncio y una actualización por partida y cierre. La resolución utiliza el mismo guardado, cola de efectos y cálculo de opinión. Los guardados que ya traen repercusiones encoladas por versiones anteriores conservan sus hechos y sus efectos tal como estaban registrados. [Hacienda](../hacienda-publica.md) · [Repercusión pública](../presidencia-y-sociedad.md#repercusión-pública-y-mediática)

### REV-ECO-001 · Apertura, crecimiento y aprobación

La referencia de apertura asigna al escenario 1.750 mil M USD de PIB real, un crecimiento de referencia del 4,1 %, 22,91 millones de ocupados y un paro del 10,18 %. En el primer cierre se produce una contracción medida, con 22,35–22,36 millones de ocupados y un paro del 12,30–12,31 %. La tasa anualizada usa la comparación desde la apertura hasta disponer de doce meses. La primera comparación de un año es con el nivel de apertura. Los cierres posteriores usan el mes equivalente. La tasa del primer mes reproduce correctamente la capitalización de la caída mensual a doce meses.

| Fecha | PIB real (mil M USD, 42 / 731) | Variación desde el cierre anterior (42 / 731) | Crecimiento publicado (42 / 731) | Popularidad (42 / 731) |
| --- | ---: | ---: | ---: | ---: |
| Apertura | 1.750,0 / 1.750,0 | Referencia inicial | +4,1 % de referencia | 54,0 / 54,0 % |
| 1 feb 2027 | 1.716,3 / 1.716,5 | −1,93 / −1,91 % | −20,83 / −20,70 % a ritmo anual | 50,6 / 50,5 % |
| 1 mar 2027 | 1.710,7 / 1.715,5 | −0,33 / −0,06 % | −12,75 / −11,25 % a ritmo anual | 25,5 / 25,5 % |
| 1 jul 2027 | 1.759,3 / 1.760,5 | +0,77 / +0,76 % | +1,07 / +1,20 % a ritmo anual | 45,7 / 45,8 % |
| 1 ene 2028 | 1.774,6 / 1.775,9 | −0,26 / −0,25 % | +1,41 / +1,48 % interanual | 50,7 / 49,1 % |
| 1 feb 2028 | 1.773,0 / 1.774,0 | −0,09 / −0,11 % | +3,30 / +3,35 % interanual | 49,6 / 48,1 % |

La reducción aparece antes de la liquidación definitiva. En la semilla 42, una comprobación diagnóstica que aplica el cierre productivo y físico sin el contexto comercial da 1.732,6 mil M USD de PIB real y 22,65 millones de ocupados. Con el contexto y los pedidos ordinarios se obtienen 1.716,3 mil M USD y 22,35 millones de ocupados. La apertura asigna los puestos iniciales como cubiertos y la contratación ordinaria introduce rotación y vacantes desde el primer cierre. El turismo aplica a ramas como alojamiento y restauración una estacionalidad explícita. Los servicios aportan unos 26,4 mil M USD de los 30,5 mil M USD de caída del valor añadido real en la primera semilla. El alojamiento pierde unos 111.000 empleos y el comercio minorista, unos 100.000. El balance no registra déficit eléctrico en ese mes. La rama diagnóstica acota el efecto conjunto del contexto de mercado y las órdenes. Sus diferencias no se atribuyen a una sola actividad ni se usan para reemplazar un cierre real.

En la semilla 42, el objetivo de aprobación baja de 52,8 a 25,6 puntos entre la apertura y el cierre de enero. El bloque de situación económica y estabilidad pasa de 23,2 a 0 puntos, el de organizaciones de 17,2 a 13,4 y el de inquietudes de 12,4 a 12,2. Para el 1 de marzo, el objetivo es 28,5 y la popularidad, que se ajusta cada día, es 25,5. En ese momento el primer bloque recupera 7,3 puntos y el de inquietudes baja a 7,8. El desempleo influye en la opinión sobre empleo y en la valoración de la gestión. Inflación, estabilidad, organizaciones e inquietudes también intervienen, y su aportación se calcula en el sistema común. Reforzar Seguridad pública al nivel 35 o contratar obras de Justicia desde enero mantiene el mínimo de marzo en ambos ensayos.

**Corrección aplicada.** El crecimiento y su ayuda usan la misma referencia temporal. La consulta muestra el cambio observado durante el periodo que se extrapola. El escenario inicial y los coeficientes económicos y políticos conservan los valores aprobados mientras se decide su calibración.

**Propuesta para aprobación.** Primero, hacer coherentes los stocks de apertura con el cierre ordinario. Preparar una apertura de referencia que asigne empleo y vacantes compatibles con la rotación inicial, y que valore alojamiento, comercio y transporte con un perfil estacional explícito. Usar los motores existentes para proyectar ese estado, sin publicar cierres ficticios. El corte reproducido debe conservar las magnitudes aprobadas como objetivos de calibración y mostrar qué parte de la caída persiste con una base comparable. Contrastar enero, julio, un año y cuatro años en ambas semillas y una tercera, conciliando empleo, producción y turismo. El beneficio esperado es una transición atribuible a hechos del escenario. El riesgo es desplazar el equilibrio de ramas y la dificultad inicial si se retocan las referencias de demanda. Como alternativa, se puede mantener un comienzo difícil y valorar la reacción al PIB con el indicador de tendencia trimestral existente una vez acumulados tres cierres comparables. Esa opción conserva la caída material y cambia la sensibilidad política. Requiere acordar la respuesta durante los primeros meses y comprobar que las crisis posteriores sigan teniendo consecuencias. [Economía territorial](../economia-territorial.md) · [Opinión y gestión](../presidencia-y-sociedad.md#gestión-y-opinión-pública)

### Comprobaciones de la revisión

Pasaron TypeScript, las 521 pruebas de regresión y las compilaciones pública e interna. Las pruebas nuevas cubren el primer y último balance afectado, la retirada, la recuperación de partidas, los ajustes sucesivos, los intervalos entre anuncios y la igualdad de las cuentas cuando se revierte. También comprueban la referencia del PIB en el primer cierre y al disponer de una comparación interanual. Las pruebas del calendario verifican el aviso único en ambos modos de avance. Los recorridos comparativos usaron controles de la misma semilla y llegaron a 60 meses en Justicia, 12 meses de reversiones y 13 balances en Economía. Los cálculos de sensibilidad de las propuestas son estimaciones, pendientes de ensayo si se aprueba su diseño.

Se revisaron las ventanas afectadas en Chromium a 1366 × 768 y 1920 × 1080. El expediente vigente del 1 de mayo conservó el balance de abril a 739,097 USD/t. La noticia del vencimiento abrió el expediente y permitió consultar el último balance afectado, a 805,376 USD/t en la semilla 42. En Justicia se verificaron los cero días de espera, los 5.650 jueces y el enlace a la partida en nivel 40. La rectificación de Seguridad pública abrió el nivel 25 y conservó el retorno a la noticia. En Economía se leyeron la referencia de apertura de +4,1 % y el contraste entre el −1,93 % del mes y el −20,8 % a ritmo anual. El navegador abrió la versión pública y la consola quedó limpia en los recorridos comprobados. Debug aparece solo en la distribución interna. Los registros y las capturas locales se conservaron en `tmp/d225-*`.

<a name="cierre-auditoria-d225"></a>
## Cierre de la auditoría D-225 y calibración previa a Economía

La copia local y el remoto coincidían en `b6a01b1`, que publicó las correcciones anteriores. Esta intervención aplica el encargo de calibración de Jorge. La comparación conserva las pruebas históricas de arriba y usa nuevas campañas sin intervención y con decisiones equivalentes. Todos los valores de equilibrio son revisables cuando se amplíen las carteras y los sistemas de gestión.

### REV-JUS-001 · Se conserva el rendimiento operativo

El ensayo mantuvo el funcionamiento ordinario hasta el 100 % de financiación efectiva de Tribunales y juzgados. Por encima, aplicó el 60 % del excedente exclusivamente a su aportación al factor operativo. La capacidad humana, las garantías, la formación, la entrada de asuntos y la entrega de instalaciones siguieron sus reglas ordinarias. Cada par de cifras sigue el orden de las semillas 42 y 731. Las comparaciones utilizan la apertura anterior para aislar el coeficiente.

| Actuación | Capacidad mensual a 48 meses, vigente → ensayo | Pendientes a 48 meses, vigente → ensayo | Primer mes con cola nacional vacía, vigente → ensayo |
| --- | ---: | ---: | ---: |
| Control · nivel 25 | 651.712 / 651.195 en ambos | 3.709.206 / 3.688.577 en ambos | Más de 60 en ambos |
| Financiación · nivel 40 | 752.110 / 751.479 → 711.939 / 711.365 | 0 / 0 → 1.040.731 / 1.020.888 | 44 / 44 → más de 60 |
| Objetivo de 8.500 jueces · nivel 25 | 843.284 / 842.606 en ambos | 9.487 / 6.381 en ambos | 49 / 49 en ambos |
| 112 juzgados · nivel 25 | 651.704 / 651.192 en ambos | 3.709.225 / 3.688.595 en ambos | Más de 60 en ambos |
| Nivel 35, objetivo de 6.225 jueces y 43 juzgados | 778.180 / 778.747 → 750.139 / 750.688 | 0 / 0 → 64.845 / 54.864 | 40 / 40 → 51 / 50 |

Con el 60 % y el nivel 40 aún quedaban 388.806 y 359.700 asuntos al mes 60. Durante cuatro años el pago adicional de Justicia para esa actuación pasó de alrededor de 1.065 a 1.002 M USD frente al control. La contratación ya costaba 387 M USD adicionales y daba mayor capacidad al quinto año. La estrategia combinada perdía su ventaja de plazo sobre la contratación aislada. Los 32 cortes comparativos de las actuaciones con financiación ordinaria o insuficiente coincidieron con el modelo vigente, incluidos los resultados territoriales y el gasto. El resultado favorece conservar el rendimiento operativo vigente y la financiación como vía de actuación rápida.

#### Comprobación con la nueva apertura económica

| Actuación | Asuntos entrantes, resueltos y capacidad mensual al mes 48, semilla 42 | Pendientes al mes 48, 42 / 731 | Capacidad mensual al mes 60, 42 / 731 | Pago adicional a 48 meses, M USD, 42 / 731 |
| --- | ---: | ---: | ---: | ---: |
| Control | 663.304 · 654.894 · 654.894 | 3.867.298 / 3.847.951 | 657.795 / 657.562 | 0 / 0 |
| Nivel 40 | 663.433 · 663.433 · 755.745 | 0 / 0 | 759.103 / 758.829 | 1.068 / 1.069 |
| Objetivo de 8.500 jueces | 663.446 · 774.610 · 847.391 | 65.760 / 57.531 | 907.558 / 907.228 | 382 / 383 |
| 112 juzgados | 663.286 · 654.879 · 654.879 | 3.867.290 / 3.847.889 | 657.778 / 657.552 | 558 / 571 |
| Combinada | 663.430 · 663.430 · 781.972 | 0 / 0 | 786.639 / 786.356 | 1.264 / 1.273 |

Con 5.650 jueces, el nivel 40 vació la cola en el mes 45 en ambas semillas. La contratación llegó a 7.604 jueces en el mes 48 y 8.174 en el mes 60. Vació la cola en los meses 50 y 49. La estrategia combinada la vació en el mes 41 en ambas semillas. Los 43 juzgados, adjudicados por 365,5 M USD, entraron en servicio en los meses 50 y 49. El proyecto de 112 juzgados comprometió 952 M USD. Al mes 60 se habían pagado unos 693 y 708 M USD de obra y seguía en ejecución.

Al mes 48, con la semilla 42, los 680.417 asuntos pendientes de Madrid, 588.461 de Andalucía y 192.211 de Galicia quedaron en cero con el nivel 40. La espera nacional del control era de 177,28 días, frente a cero con el nivel 40 y 2,68 con la contratación. Un nivel 10 sostenido redujo la prestación de Tribunales y juzgados al 72 % de referencia y elevó la espera nacional a 451,11 días. Con el nivel 40, Madrid tenía capacidad para 123.125 asuntos y atendía los 109.979 que entraban. Esa reserva permite absorber un aumento de carga. Con 1.273 jueces y 563 juzgados en Madrid, la capacidad era de 139.598. Tras construir 10 juzgados por 85 M USD y con la misma plantilla, alcanzó 139.850. Con la plantilla de control esos mismos juzgados también aportaron capacidad, con un incremento de 251 asuntos al mes. El motor representa un efecto gradual de los espacios disponibles. El detalle de turnos, salas y ocupación efectiva queda para un diseño futuro si resulta necesario.

**Estado.** Resuelto como equilibrio funcional vigente. La financiación sostiene el rendimiento de los medios disponibles, la contratación amplía la capacidad estructural y la construcción aporta cuando entra en servicio. [Justicia](../justicia.md#referencias-de-apertura-calibración-y-límites)

### REV-ECO-001 · Apertura compatible con el primer cierre

El perfil colocaba a los ocupados en una plantilla de puestos totalmente cubierta. El primer mes introducía simultáneamente la rotación ordinaria y la demanda estacional de los visitantes sobre un reparto de actividad que aún carecía de esa estacionalidad. Antes de añadir señales de comercio y turismo, la proyección de la semilla 42 ya perdía en torno al 1 % de PIB y 254.000 ocupados. Con el cierre completo, 26,4 de los 30,5 mil millones USD de caída del valor añadido se concentraban en servicios. Alojamiento y comercio minorista perdían 111.000 y 100.000 ocupados en un mes. La electricidad cubría su demanda en ese primer cierre.

Los ensayos separaron la preparación laboral y la demanda de apertura. Con vacantes de reposición y el perfil estacional anterior, el PIB de enero quedaba en 1.739,22 mil millones USD en la semilla 42. Aplicar los pedidos de enero a la referencia media sin conciliar sus pesos reducía el PIB de apertura a 1.736,38. La calibración elegida concilia por región y sector los pedidos de apertura con sus pesos de referencia. Conserva los 1.750 mil millones USD de PIB, 22.905.427 ocupados, 25.502.465 activos, el 10,18 % de paro y el crecimiento de referencia del 4,1 %. También conserva las cohortes y cualificaciones por región y las capacidades físicas y reservas heredadas.

Las actividades ordinarias parten de 578.509 vacantes. La estimación usa la rotación mensual del 1,2 % y la cobertura ordinaria del 48 % de las plazas abiertas cuando hay candidatos. Por cada cien ocupados supone aproximadamente 2,53 plazas abiertas antes de redondear por cualificación exigida. El plan de comercio para enero aporta las señales de demanda, costes, transporte y temporada de cada actividad. La calibración ajusta en cada región y sector el reparto de demanda activa y capacidad económica teórica a su valor añadido inicial. La referencia de pedidos se conserva en `baseDemand`. El cierre sigue aplicando a esa referencia las condiciones reales de cada mes. Las instalaciones conservan la dotación exigida por su perfil físico. La previsión inicial de recursos y la cesta de comercio se obtienen con los motores comunes sobre esa apertura. Enero todavía debe transcurrir para que existan viajes realizados, ventas, impuestos y un balance efectivo.

| Fecha del dato | PIB real a ritmo anual, mil M USD, antes → después | Paro, antes → después | Popularidad, antes → después |
| --- | ---: | ---: | ---: |
| Apertura, 1 ene 2027 | 1.750,00 → 1.750,00 | 10,18 % → 10,18 % | 54,0 % → 54,0 % |
| 1 feb 2027 | 1.716,12–1.716,50 → 1.753,40–1.753,68 | 12,30–12,33 % → 10,06–10,08 % | 50,5–50,6 % → 52,5–52,6 % |
| 1 mar 2027 | 1.710,63–1.715,54 → 1.759,09–1.762,86 | 12,38–12,40 % → 9,65–9,67 % | 25,4–25,5 % → 50,3–50,8 % |
| 1 jul 2027 | 1.758,94–1.760,50 → 1.812,86–1.813,84 | 9,82–9,86 % → 7,07 % | 45,1–45,8 % → 56,9–57,5 % |
| 1 ene 2028 | 1.773,44–1.775,86 → 1.832,99–1.834,92 | 9,97–10,01 % → 7,42–7,45 % | 49,1–51,1 % → 54,7–56,6 % |
| 1 ene 2031 | 1.953,96–1.963,81 → 2.012,06–2.020,25 | 6,06–6,33 % → 4,15–4,37 % | 40,4–51,2 % → 40,6–51,5 % |

La tabla muestra rangos de las semillas 42, 731 y 2027. En el primer cierre se pasa de una contracción mensual del 1,91–1,94 % a un avance del 0,19–0,21 %. A ritmo anual, la tasa pasa de un intervalo entre −20,91 % y −20,70 % a otro entre +2,36 % y +2,55 %. La ocupación del mes pasa de 22,35 a 22,93 millones de personas y las vacantes de 341.000–344.000 a 601.000–606.000. Al cuarto año el nivel de producción queda alrededor de un 3 % por encima del anterior. El crecimiento interanual de ese cierre converge a valores comparables, 2,35–2,71 % frente a 2,52–2,97 %.

En la semilla 42, el VAB anualizado de los servicios durante enero pasó de 1.129,66 a 1.158,50 mil M USD. Alojamiento conservó 1,48 millones de ocupados y el comercio minorista 2,06 millones. El uso de capacidad de alojamiento fue 86,9 % en la apertura, 87,3 % en enero y 94,7 % en junio. Las pernoctaciones pasaron de 90,47 millones en enero a 117,94 millones en junio y 96,39 millones en diciembre. El paro de Baleares, que antes saltaba al 15,06 % en enero, quedó en el 4,19 % y osciló entre el 1,20 % de junio y el 3,09 % de diciembre. En Canarias la comparación de enero fue 10,76 % frente a 10,79 %. En Andalucía y Galicia se corrigió la caída inicial y persistió el ciclo regional de servicios. El mínimo del 1,20 % de Baleares y el crecimiento acumulado de los servicios son referencias para el futuro equilibrio global.

En enero, el consumo y la demanda intermedia de bienes y servicios transados pasaron de 115,65 y 75,48 a 115,97 y 75,59 mil M USD. Las importaciones y exportaciones de bienes fueron 19,98 y 10,49 mil M USD, frente a 20,50 y 10,39. Hacienda concilió 65,23 mil M USD de ingresos y 67,31 de gasto, frente a 64,36 y 67,73. En el primer ejercicio completo el saldo pasó de −27,93 a −3,06 mil M USD en esa semilla. Al autorizar 10 juzgados en Madrid, el primer mes se registraron 3,58 M USD adicionales por la obra y 45 ocupados más en Madrid frente al control calibrado. La obra se entregó en el mes 25 y el inventario subió en diez unidades.

La popularidad sigue la fórmula vigente. En enero, la aportación de la situación económica y la estabilidad al objetivo pasa de 0 a 21,8 puntos en la semilla 42, la de organizaciones de 13,4 a 16,7 y la de inquietudes queda en 12,2. En un ensayo adverso con un impulso negativo de demanda aplicado en la apertura calibrada, el crecimiento de enero bajó de +2,42 % a −0,90 % a ritmo anual y la popularidad de marzo pasó de 50,8 % a 46,4 %. Los ciudadanos aportaron 19,0 puntos en vez de 22,6, y también bajaron el apoyo de organizaciones y la valoración de inquietudes. Se conserva la reacción a una contracción observada. [Economía](../economia-territorial.md) · [Opinión](../presidencia-y-sociedad.md#gestión-y-opinión-pública)

**Estado.** Corregido y verificado. La incoherencia de inicialización queda resuelta y se mantienen la estacionalidad, las restricciones de producción y la respuesta política ordinaria. El ajuste futuro del ritmo de crecimiento por ramas y del suelo de desempleo corresponde al equilibrio global.

### Validación y estado de los cuatro hallazgos

Pasaron TypeScript, siete pruebas dirigidas de apertura, lectura, guardado, empresas, Justicia y calendario, las 521 pruebas de regresión y las compilaciones interna y pública. Las nueve pruebas dirigidas de aranceles y rectificaciones presupuestarias confirmaron REV-EXT-001 y REV-SOC-004. Ambos modos de avance y el cambio de año se comprobaron con la suite común. Se recuperó un guardado de febrero de 2027 de la revisión anterior y se comprobaron sus series de Economía, Comercio y Hacienda. Debug se incluyó únicamente en la compilación interna.

En Chromium a 1920 × 1080 y 1366 × 768 se comprobó una campaña nueva pública, los 22.905.427 ocupados y las 578.509 vacantes de apertura, la ayuda de vacantes de Madrid, el contraste entre el crecimiento de enero y su variación mensual, los primeros doce meses desde la apertura y la comparación entre los balances de enero de 2027 y 2028. Justicia mostró cero días de espera, 5.650 jueces y la partida en nivel 40. Las consolas de las dos versiones quedaron limpias. Los registros de las campañas y las capturas se conservaron en `tmp/d225-cierre-*`.

Quedan resueltos los cuatro hallazgos dentro de su alcance. Las limitaciones del detalle físico judicial y la calibración global de la economía permanecen como líneas de revisión futura. La auditoría deja una base funcional para comenzar el desarrollo del Ministerio de Economía. [Decisión](../decisiones.md#d-225) · [Continuidad](../handoff.md#cierre-y-calibración-de-la-auditoría-d-225)
