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
| REV-PAT-003 | [Liquidez NPC antes de transferencias](#seccion-patrimonio) | Pendiente | Alta antes de transferencias |
| REV-UI-001 | [Continuidad de borradores legislativos](#seccion-interfaz-rev-ui-001--continuidad-de-borradores-legislativos) | Pendiente (flujos originales IVA 18 % validados) | Normal (antes de negociación legislativa) |
| REV-UI-002 | [Revisión integral de comunicación y experiencia jugable](#rev-ui-002) | En revisión (Fase 1 implementada: fundamentos comunes + Interior) | Alta de usabilidad y comprensión |
| REV-SOC-001 | [Recorrido y recuperación de popularidad](#rev-soc-001) | Pendiente | Normal |
| REV-SOC-002 | [Acumulación de reacciones y memoria](#rev-soc-002) | Pendiente | Normal |
| REV-TEC-001 | [Hallazgos arquitectónicos y deuda técnica no crítica (auditoría `7ad635a`)](#rev-tec-001) | Pendiente | Baja / mantenimiento |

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

Fecha de inicio: 25/12/2026. Estado: **en curso** (**Fase 1 y Fase 1B completadas y consolidadas**; pendientes las fases siguientes del resto de sistemas y carteras). Prioridad orientativa: alta de usabilidad y comprensión (sin cambios de simulación). Decisiones y principios de referencia: [D-216](../decisiones.md#d-216) · [Principios de diseño](../principios-diseno.md#comprensión-de-la-simulación-y-capacidad-de-actuación).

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
- El entorno de ejecución carece de directorio `.git`, por lo que no se realizó commit ni publicación en GitHub.

### Sistemas pendientes de fases siguientes de REV-UI-002 (Fase 2 y posteriores)

- **Ministerios especializados restantes:** Hacienda, Transporte y Justicia (iniciativas, descripciones de partidas, explicaciones integradas con el patrón `FactorBreakdownCard`, enlaces tipados y noticias propias).
- **Otras carteras y áreas transversales:** Economía, Comercio exterior, Turismo, Inversión extranjera, Empresas, Obras públicas, Territorio y Construcción estratégica.
- **Presidencia, Sociedad, Parlamento, Constitución y Justicia individual:** armonización de iniciativas sociales/empresariales, avisos importantes, reuniones, compromisos y fichas.
- **Armonización y riqueza narrativa global de Noticias (`Crónica Nacional y Mundial`):** ampliación del estilo periodístico natural, contexto y referencias tipadas exactas al resto de generadores de noticias del juego (economía, comercio, finanzas, obras, política, sociedad, diplomacia y justicia).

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

Pendiente antes de transferencias negociadas. Auditar diferencia entre patrimonio agregado y liquidez disponible; no permitir gastar toda riqueza como efectivo. Resolver al diseñar transferencias, sin adelantar implementación ni fijar porcentajes ahora.

# Revisiones — Dinámica política y social

<a name="rev-soc-001"></a>
## REV-SOC-001 — Recorrido y recuperación de popularidad

Fecha: 24/12/2026. Pendiente. Prioridad orientativa: normal. Jorge plantea que incluso una gestión excelente podría no alcanzar popularidades muy altas; no ha realizado pruebas exhaustivas. Lectura de código en `opinions.ts`: base ponderada 40 % economía/estabilidad, 35 % organizaciones, 25 % inquietudes; penalización por corrupción percibida y modificadores adicionales. `management/catalog.ts` presenta coeficientes de pérdida superiores a los de ganancia en las siete áreas actuales; `management/influence.ts` atenúa contribuciones coincidentes. Son indicios, no demostración de desequilibrio. No se dispone de campañas, semillas ni máximos observados para esta revisión. Medir máximos, mínimos, recuperación, duración de picos y contribuciones en escenarios reales y varias semillas; distinguir posibilidad matemática de accesibilidad jugable. Verificar relación electoral sin equiparar popularidad a voto. No asignar directamente el índice como prueba de alcanzabilidad. [D-208](../decisiones.md#d-208).

<a name="rev-soc-002"></a>
## REV-SOC-002 — Acumulación de reacciones y memoria

Fecha: 24/12/2026. Pendiente. Prioridad orientativa: normal. Hipótesis de diseño, no defecto confirmado: transformaciones próximas pueden generar reacciones encadenadas que el motor actual quizá no represente suficientemente. Auditar reacciones temporales, memoria, inquietudes, movilización y acontecimientos; comparar cambios de distinta magnitud y contexto, apoyo y oposición, persistencia de efectos y ausencia de duplicidades. Determinar si basta reutilizar mecanismos existentes o se necesita acumulador compartido. No fijar decay, umbrales ni nuevos índices antes de acordar solución. [D-207](../decisiones.md#d-207) · [D-209](../decisiones.md#d-209).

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

