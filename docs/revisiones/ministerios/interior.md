# Revisiones — Interior

Fecha: 21/12/2026. Fuente: resultados comunicados por Jorge durante pruebas de Madrid, mientras se desarrollaba bienestar personal. Versión exacta, semilla, fechas de partida, guardados y datos brutos no aportados. No se han reproducido ni auditado las fórmulas en esta revisión documental. Referencias de diseño: [decisiones](../../decisiones.md), [gestión territorial](../../gestion-territorial.md).

## REV-INT-001 — Incidencia y registro

Estado: pendiente. Prioridad propuesta: alta de presentación, no bloqueo.

### Observación

Seguridad pública nivel 25 a 50, comparación tras 12 meses con escenario sin cambio: cobertura 77,4 → 85,5 (+8,1 puntos), incidencia estimada −1,8%, delitos registrados +2,9%. Refuerzo operativo solo en Madrid produjo resultado parecido sin aumentar plantilla nacional. El mapa de registrados puede aparentar deterioro cuando la incidencia estimada mejora. Jorge propone mostrar juntos Registrados e Incidencia estimada en ficha regional, como en Indicadores → Seguridad ciudadana nacional.

### Interpretación e hipótesis

Una mejor detección o denuncia puede elevar el registro aunque baje la incidencia. También podría ocurrir lo contrario al reducir recursos. No es por sí mismo un fallo del motor. Verificar causalidad y definiciones reales antes de modificar. No confundir estimación con verdad observada ni deducir automáticamente cambios de detección de dos tendencias.

### Propuestas pendientes de aprobación

- Conservar ambas magnitudes; priorizar incidencia estimada para valorar delincuencia, registrados como complemento. Valores absolutos, tasas por 100.000 habitantes y variaciones con mismo periodo y denominador claramente identificado.
- Estudiar modalidad predeterminada estimada en mapa, con alternativa registrada dentro de la misma capa; conservar escalas comparables, leyenda, periodo y tooltip. Verificar que la estimación es información legítimamente disponible al jugador, no un dato oculto del motor.
- No colorear automáticamente de rojo todo aumento del registro. Explicar prevención, denuncia y detección mediante factores reales; si estimada baja y registrados suben, posible mejora de detección; ambas bajan, posible mejora; ambas suben, posible deterioro; estimada sube y registrados bajan, posible deterioro de detección. Son hipótesis, no diagnósticos automáticos.
- No añadir un tercer índice sintético ni eliminar profundidad para resolver presentación. Mantener coherencia ficha regional, indicadores nacionales y mapa, una fuente de verdad. Integrar con futura revisión de capas sin adelantarla.

## REV-INT-002 — Eficacia y complementariedad

Estado: pendiente. Prioridad propuesta: normal de equilibrio.

### Resultados comunicados

| Medida | Resultado |
| --- | --- |
| Prioridad Madrid «Muy prioritaria» | +8.515 agentes respecto a base, plantilla nacional sin cambio; esclarecimiento 37,7% → 43,2% (+5,5 puntos); cobertura apenas cambia. |
| Objetivo nacional de plantilla +10% | Funciona según Jorge; sin nuevas incorporaciones en los tres primeros cierres. |
| Dos comisarías nuevas | Entrada en servicio mes 11. |
| Diez comisarías nuevas | Entrada en servicio mes 25; cobertura +0,4 puntos tras entrega; base 248 comisarías, incremento de infraestructura 4,03%. |

### Preguntas de revisión

Presupuesto, agentes e instalaciones deben aportar funciones distintas y complementarias. Auditar prevención, cobertura, esclarecimiento, capacidad operativa, formación, dotación y conservación. El pequeño efecto de diez comisarías en Madrid puede ser razonable si ya está bien dotada; comprobar región deficitaria antes de recalibrar. Investigar si instalaciones sin personal/presupuesto y agentes sin instalaciones suficientes tienen eficacia limitada. Verificar rendimientos decrecientes, conservación de plantilla nacional y perjuicios en regiones donantes; evitar concentración ilimitada con beneficios sin coste. No son defectos confirmados.

### Plan de pruebas conjunto

Comparar misma semilla, estado inicial y decisiones restantes, a 1, 3 y 5 años, incluyendo entregas efectivas y cierres posteriores. Escenarios: base Madrid; presupuesto máximo; refuerzo operativo local; prioridad máxima; plantilla nacional +10%; dos y diez comisarías; construcción en región deficitaria; combinación de presupuesto, agentes y obras; reducción fuerte de recursos. Repetir con otras semillas si hay variabilidad.

Registrar incidencia estimada y registrada (absoluta y tasa comparable), cobertura, esclarecimiento, agentes efectivos y en formación, instalaciones operativas, gasto efectivamente pagado, población, distribución nacional y efectos en donantes. Comparar tendencias y diferencias frente a base, no solo antes/después. Auditar fórmulas y fuentes de UI, probar ambas resoluciones y coherencia mapa/ficha/indicadores. No modificar coeficientes sin resultados y aprobación. No interrumpir el encargo de bienestar ni la secuencia de negociación.
