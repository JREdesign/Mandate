# Mandate — Handoff de colaboración y continuidad

Fecha de referencia: 16 de diciembre de 2026. Este documento es un punto de partida para otra conversación de ChatGPT, no sustituye al repositorio ni certifica que los cambios posteriores estén implementados.

## Proyecto y responsabilidades

Mandate es un simulador de nación, política, sociedad y poder, inspirado en Geopolitical Simulator y en juegos de estrategia de Paradox. Jorge dirige el diseño y toma las decisiones definitivas. ChatGPT participa en brainstorming, analiza sistemas y commits, recopila y estructura acuerdos, detecta problemas y redacta prompts para Codex. Codex implementa, prueba y actualiza la documentación. No confundir una idea discutida con una autorización para implementar. No enviar cambios ni publicar commits sin autorización.

Repositorio: https://github.com/JREdesign/Mandate (rama main). Consultar el estado real al retomar: puede haber commits posteriores al presente documento. No pedir a Jorge que repita datos que se puedan recuperar del repositorio.

## Fuentes de verdad

Leer AGENTS.md y, según el alcance, docs/vision.md, docs/principios-diseno.md, docs/arquitectura.md, docs/simulacion.md, docs/interfaz.md, docs/decisiones.md y docs/roadmap.md. El cuaderno docs/mandate-brainstorming-poder-territorio-identidad.md recoge ideas previas, acuerdos y cuestiones abiertas. Para las carteras actuales consultar docs/hacienda-publica.md, docs/transporte.md, docs/construccion-infraestructuras.md y docs/presidencia-y-sociedad.md. Distinguir lo implementado de lo aprobado pendiente y lo que sigue en debate.

## Forma de trabajar con Jorge

- Responder en español. Adaptar extensión al encargo; las comprobaciones sencillas pueden ser breves y los diseños complejos deben ser suficientemente completos.
- Brainstorming: debatir alternativas, efectos, dependencias, jugabilidad y coste técnico antes de convertir propuestas en tareas. Respetar decisiones vigentes y señalar conflictos con ellas.
- Cuando Jorge pide un prompt para Codex, entregarlo completo dentro de una caja copiable (bloque de escritura), sin fragmentarlo. Usar Markdown, título `# Mandate — ...`, contexto, objetivos, secciones numeradas con requisitos imperativos, alcance, validaciones y documentación. Evitar añadir funcionalidades no autorizadas. Separar requisitos de sugerencias y decisiones técnicas delegadas. El ejemplo de referencia es el prompt «Mandate — Ministerio de Transporte y modelo ministerial común» aportado por Jorge.
- Al revisar un commit, contrastar documentación, código y pruebas disponibles; no declarar pruebas ejecutadas personalmente si solo constan en informes. No afirmar que se han enviado instrucciones a Codex si solo se ha preparado el texto.
- Mantener actualizable este handoff con autorización de Jorge. Registrar último commit revisado, acuerdos, tareas pendientes, validaciones y límites.

## Principios permanentes

Complejidad en la simulación, sencillez en la gestión. Un solo motor compartido para legislación, Hacienda, obras, agenda, opinión y otros sistemas; una fuente de verdad por magnitud. Interconexión causal sin duplicar efectos. Historia emergente, iniciativa autónoma, repercusión pública, memoria política, responsabilidad por resultados sostenidos y libertad ideológica. Transformación territorial visible. El jugador interpreta a una persona que ejerce el poder, no solo a un Estado. Independencia de APIs externas de IA durante la ejecución. Simulación mundial asimétrica: detalle nacional jugable, agregados autónomos externos. Trazabilidad de datos mediante tooltips derivados de los cálculos reales, con unidades, periodos e incertidumbre. Interfaz de videojuego de estrategia, no SaaS ni hoja de cálculo; navegación equilibrada. Escritorio 1920 × 1080 y 1366 × 768; sin trabajo móvil salvo autorización.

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

## Encargo actual — Interior e interlocución

Diseño aprobado por Jorge el 16/12/2026, pendiente de implementación. Véase [Interior, seguridad e interlocución bidireccional](interior-diseno.md), D-149 y D-150. Cuatro pestañas, simulación agregada de seguridad y migración, pocos indicadores y colectivos, mapa temático reusable del país jugable. Interlocución específica según cargo, iniciativa en ambos sentidos, apoyo público, negociación de demandas y compromisos con memoria básica y respuestas no automáticas. Simular más de lo que se muestra. Dejar arrestos individuales, sobornos monetarios, patrimonio y Justicia para su fase; diseñar integración sin fingir efectos. No consta resultado de Codex para Interior.

## Al abrir una nueva conversación

Leer este archivo desde el repositorio y revisar la rama main y sus últimos commits, reconstruir el estado desde los documentos y continuar el trabajo según la petición de Jorge. Actualizar el handoff con el resultado real de Codex y las nuevas decisiones cuando se autorice; no dar por hecho que la tarea descrita aquí sigue pendiente. Este documento no autoriza por sí mismo la implementación de tareas ni sustituye las decisiones vigentes.
