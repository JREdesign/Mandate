# Revisiones — Interfaz

## REV-UI-001 — Continuidad de borradores legislativos

Fecha: 22/12/2026. Estado: pendiente. Prioridad propuesta: normal, revisar antes de integrar negociación legislativa. Fuente: prueba de Jorge en navegador sobre commit [07932ef](https://github.com/JREdesign/Mandate/commit/07932ef47aca7c4253063c9e552325a2fca74e4e). Resoluciones 1366×768 y 1920×1080. Semilla y guardado no comunicados.

### Reproducción comunicada

1. Hacienda → Legislación → IVA general.
2. Preparar una reducción al 18%, sin presentar la ley.
3. Abrir ficha del representante del PSOE para consultar apoyos.
4. Cerrar ficha y volver a modificar IVA.
5. Resultado observado: borrador vuelve al 22% en ambas resoluciones. Esperado: conservar 18%.

La agenda permite seleccionar el turno mediante teclado según Jorge; conservar ese comportamiento. No se presentó ninguna ley, concertó cita ni modificó repositorio durante la prueba. La pérdida al abrir agenda es una situación a comprobar, no un segundo fallo reproducido.

### Indicio técnico

[LegislativeWindow.tsx, línea 167 en versión probada](https://github.com/JREdesign/Mandate/blob/07932ef47aca7c4253063c9e552325a2fca74e4e/src/components/LegislativeWindow.tsx#L167): `const meet = (id: string) => { onClose(); onMeet(id); };`. Lectura de código confirma cierre explícito antes de abrir interlocución por esa ruta; investigar desmontaje, estado local y rutas de ficha/agenda antes de atribuir causa definitiva. No se ha reproducido independientemente en navegador.

### Propuesta de Jorge y criterios para revisión

Conservar borrador al consultar representantes, apoyos o agenda, siguiendo el precedente de trazados de Transporte. Permitir volver sin rehacer decisiones. Alcance transversal del dossier legislativo compartido, no parche exclusivo del IVA. Separar borrador de ley vigente y propuesta formal. Estudiar conservación temporal por identidad de ley y campaña, sin contaminación entre leyes ni partidas. Definir descarte explícito, presentación efectiva y revalidación si cambia la situación vigente; no conservar indefinidamente borradores obsoletos ni exigir persistencia tras recarga sin decisión específica. Reutilizar patrón existente cuando sea adecuado.

### Validación pendiente

Repetir pasos en ambas resoluciones; comprobar ficha, agenda, regreso y navegación por teclado. Probar otras leyes numéricas y compuestas, cambio de ley, descarte, presentación, actualización de ley vigente, cambio de campaña y ausencia de modificaciones reales antes de presentar. Verificar previsión parlamentaria y consecuencias coherentes con borrador conservado; no congelar datos vivos. Mantener reglas, plazos, votaciones, efectos legislativos y agenda sin cambios. No implementar por este registro; revisar en hito oportuno con autorización explícita.
