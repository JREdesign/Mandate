# Iniciativa y demandas

Las personalidades y organizaciones pueden detectar problemas, identificar oportunidades, defender intereses y dirigirse a la Presidencia. Dos actores pueden interpretar de forma distinta un mismo dato. La Presidencia decide qué estudiar o rechazar. [Visión](vision.md) · [Decisiones](decisiones.md)

## Situaciones, iniciativas y comunicaciones

Un detector consulta los resultados de la simulación y devuelve una situación con identificador estable, hechos, ámbito, prioridad, persistencia y objetivo verificable. El sistema elige emisores elegibles y registra su identidad, cargo y organización representada en la fecha del aviso. Los avisos de los ministros y de Jefatura de Gabinete se priorizan por la situación que describen. En las iniciativas de otros actores, la competencia puede influir en la prioridad de su intervención. La relación personal y la gravedad modulan el tono. Las magnitudes del balance se conservan en su fuente y se cita un resumen cuantitativo en la iniciativa. [Asesoramiento fiable](principios-diseno.md#calidad-de-la-información-y-competencia-de-los-personajes)

El modelo común admite información, advertencias, oportunidades, recomendaciones, peticiones, reivindicaciones, negociaciones, propuestas de acuerdo, exigencias, ultimátums y reconocimientos. El registro conserva referencias a entidades y un historial breve de cambios de estado. La bandeja privada, la agenda y la crónica acogen las comunicaciones, las solicitudes de reunión y los pronunciamientos según su visibilidad.

## Recomendaciones ministeriales

Economía utiliza el mismo diagnóstico para Consejo rápido e iniciativas. Las oportunidades de inversión, los avisos sobre suministros y personal y el seguimiento de programas y servicios abren el contexto que motivó el consejo. El contenido y la prioridad no dependen de la competencia del titular. [Consejo de Economía](economia.md#consejo-noticias-y-continuidad)

| Cartera | Situaciones revisadas | Actuaciones |
| --- | --- | --- |
| Industria | Déficit eléctrico, margen de generación frente al crecimiento de demanda, dependencia energética, escasez o dependencia de materiales, reservas próximas al agotamiento, conservación y modernización de instalaciones. | Consultar balances, estudiar un emplazamiento, evaluar una ampliación, una nueva explotación, una rehabilitación o una modernización. |
| Transporte | Accesibilidad con alternativas convencionales, conexiones nuevas y enlaces entre redes separadas, utilización y acceso estratégico de puertos y aeropuertos, conservación y nivel del equipo. | Revisar un corredor propuesto o abrir una ficha y evaluar una mejora. |
| Interior | Incidencia y confianza, cobertura policial y de emergencias, presión migratoria y continuidad de servicios. | Consultar la cartera y sus territorios, revisar asignaciones y abrir una actuación disponible. |
| Industria, Transporte e Interior | Obras con retrasos persistentes, cuellos de botella o suspensión significativa. | Abrir el proyecto y consultar su último cierre. |

La selección de corredores combina ciudades o redes próximas, población, actividad, alternativas y demanda adicional por unidad de coste. El análisis compara solo un conjunto reducido de candidatos. Industria compara fuentes y emplazamientos de referencia mediante potencial, producción, dependencia de combustible, presión, capacidad de obra y coste. Las oportunidades de nueva generación requieren elegir el emplazamiento concreto. El motor de construcción entrega la misma evaluación a los detectores y a las carteras. La aprobación es una acción explícita en Construcción u Operaciones. [Evaluación de obra](construccion-infraestructuras.md)

## Frecuencia y resolución

Las iniciativas empresariales y sectoriales se evalúan en el cierre mensual. Los directores elevan asuntos de liquidez, abastecimiento o expansión, los ministros informan sobre inversiones ejecutadas y los sindicatos presentan reivindicaciones de empleo. Los hechos observados, las referencias, la relación con el interlocutor y los límites de comunicación usan el registro común. [Empresas](empresas.md#sindicatos-iniciativa-y-repercusión)

La revisión se ejecuta una vez por cierre mensual. Las conexiones nuevas se exploran cada tres meses y las iniciativas ya registradas se siguen revisando mensualmente. Según la gravedad se requieren de uno a tres cierres con una misma señal. Hay hasta dos envíos por cierre, un intervalo de al menos 26 días por ámbito y seis meses de enfriamiento por situación. Un aviso existente puede volver a comunicarse tras ese periodo si la prioridad sube al menos 10 puntos. Las recomendaciones se agrupan por situación y ámbito, que puede representar una cartera u otro actor. Se conservan cuatro expedientes simultáneos por ámbito, con una plaza adicional para situaciones de prioridad alta.

La pestaña **Iniciativas** de Mensajes privados muestra expedientes pendientes, en consideración, en ejecución y cerrados. Una obra aprobada puede mover un expediente a ejecución. El objetivo se verifica con la cobertura eléctrica, el abastecimiento, los recorridos operativos, el estado de la instalación o la evolución de la obra, según el caso. Una mejora efectiva por otra vía puede resolver la situación. Las oportunidades caducan tras doce meses si siguen abiertas y fuera de ejecución. Al dejar de existir el objeto, la iniciativa puede retirarse. La inacción ante una recomendación técnica carece de penalización propia de popularidad.

Los enlaces conducen a la consulta o herramienta de la evaluación vigente. El expediente cambia a **En consideración** cuando el jugador pulsa **Marcar en consideración**. Un mensaje anterior sigue mostrando lo que comunicó su firmante y el acceso al seguimiento permite consultar los cambios posteriores. La Fase 2 incorpora diagnósticos con origen de cada cifra y destinos para los informes de cuentas, los productos, el empleo regional y las partidas de Justicia. [Cobertura](revisiones/README.md#rev-ui-002-fase-2)

La autoría original se conserva al sustituir al titular. Los nuevos avisos usan al titular en ejercicio y las vacantes carecen de emisor. Los mensajes ordinarios vencen según la retención de tres meses. El expediente activo sobrevive al borrado o caducidad de su mensaje. Se conservan hasta 48 cerrados durante un máximo de 36 meses y hasta 12 transiciones por expediente, con la fecha original separada. El guardado usa el mismo estado de campaña.

Las pruebas obtuvieron una recomendación de alta velocidad Guadalajara–Madrid, una propuesta de modernización de El Perdón y un aviso de retraso de un parque solar. El caso de estrés eléctrico introdujo un déficit del 12 % y verificó que el expediente se resolvía al recuperar el suministro. En el ensayo de 240 cierres con obras se emitieron 50 avisos, con un máximo de dos por cierre. Al terminar quedaban 9 expedientes activos y 11 en total. [Pruebas](../src/game/initiatives.test.ts) · [Ensayo de obra](construccion-infraestructuras.md#comprobaciones)

## Constitución

Jefatura de Gabinete puede emitir avisos por una vacante en la jefatura del Estado o por el vencimiento del mandato del Gobierno. El detector consulta los cargos y plazos vigentes en el cierre mensual. Cada aviso entra en el registro compartido, enlaza el artículo correspondiente y se resuelve al cubrir el puesto o recuperar un mandato vigente.

La bandeja puede recibir un informe aparte al acercarse un pleno constitucional, con el umbral y la previsión de apoyos del expediente. Las audiencias con parlamentarios usan la evaluación de la reforma y sus compromisos. Los futuros avisos de dirigentes, portavoces y otras personalidades deberán consultar las mismas causas y limitar sus comunicaciones por situación y actor. [Constitución](constitucion.md#organizaciones-libertades-y-repercusiones)

### Comercio, turismo e implantaciones

Economía observa la presión de visitantes y Exteriores la exposición a suministros. Se requieren dos observaciones consecutivas. Una dirección extranjera puede solicitar una reunión sobre el proyecto o sobre su continuidad. El expediente conserva al emisor original, sus cifras, las referencias y la resolución por apertura, recuperación, cese o caducidad. Rechazar una solicitud privada afecta a la relación con quien la presentó y conserva la confidencialidad. [Sucesos](acontecimientos.md) · [Inversión](comercio-y-economia-mundial.md#seccion-inversion-extranjera)

## Actualización de las recomendaciones

La [revisión mensual](../src/game/initiatives.ts) conserva la propuesta inicial, fecha, autor, tono, datos, prioridad, actuación y referencias. El expediente se identifica por ámbito y situación. Una nueva observación del responsable en ejercicio actualiza la evaluación vigente aunque no corresponda avisar. La [ficha](../src/components/InitiativeDetails.tsx) utiliza la acción actual, muestra quién la recomienda y separa apertura, cambios, estado y motivo de cierre. Ante una vacante o sin observación vigente queda en suspenso la acción antigua. Los mensajes conservan la redacción y fecha originales.

Se retienen doce evaluaciones significativas además de la apertura. Se anotan cambios de emisor, título, tipo o acción, la recuperación del seguimiento, variaciones de al menos cinco puntos de prioridad y cortes de seis meses. El seguimiento respeta el intervalo entre comunicaciones y la relevancia. Caben diez abiertos, con dos posiciones reservadas para prioridades desde 73. Para el segundo envío del mes se redondea la prioridad a puntos enteros y se exige un mínimo de 60. El borrado de un mensaje no resuelve el expediente.

Trabajo contrasta vacantes y paro por perfil. Ciencia señala insumos tecnológicos importados. Economía compara ventas efectivas con el mercado accesible y también puede desaconsejar más presión turística. Industria propone evaluar reservas halladas antes de invertir. La posición de cada actor puede diferir de las demandas de empresas, sindicatos o territorios. Las oportunidades no implican gasto automático. [Estado de C](roadmap.md#c-actualización-de-iniciativas)

## Cuentas públicas

[signals.ts](../src/game/finance/signals.ts) aporta vencimientos, atrasos, déficit persistente, margen de amortización y carencias de recursos. Hacienda y otros titulares comparten el registro con los representantes acreedores y las demandas políticas y sociales. El alcance corresponde a la cartera o entidad y el mensaje conserva autor y cifras originales. La revisión actualiza prioridad, datos y portavoz, y retira el motivo al desaparecer las condiciones. La consulta abre [Hacienda](hacienda-publica.md). Los acuerdos financieros se confirman allí.

## Interlocución bidireccional de Interior

Interior aplica D-150 a las conversaciones contextuales, el apoyo público y los compromisos verificables. Los intereses, los rasgos, la situación, la relación, la semilla y el intervalo entre contactos condicionan si el interlocutor envía un mensaje, pide una cita, formula una oferta, emite una declaración o guarda silencio. El acuerdo conserva la condición y el plazo. Al alcanzar la fecha se revisan hechos de la partida. [Interior](interior.md#consulta-territorial-y-acuerdos)

## Interlocución bidireccional de Justicia

Los balances judiciales, la dotación, la saturación, el acceso y la ejecución pueden abrir interlocución o iniciativas contextualizadas. La cartera reutiliza el cupo de avisos y la revisión de necesidades. Un compromiso de financiación necesita un cierre con ejecución verificable. [Justicia](justicia.md#interlocución-iniciativa-y-repercusión)

## Necesidades de servicios territoriales

Los titulares de Transporte, Interior y Justicia pueden señalar problemas persistentes en regiones concretas. El detector usa medidas de conservación, cobertura y capacidad del mismo cierre de servicios. El enlace abre la actuación común; la revisión distingue necesidad, ejecución con pagos efectivos y recuperación del servicio. Las recomendaciones regionales son secundarias ante los avisos generales y comparten su frecuencia y retención. [Gestión territorial](mapa.md#seccion-gestion-territorial-autoridad-iniciativa-y-guardado)

## Casos, favores y patrimonio — diseño pendiente

Los casos judiciales relevantes pueden originar peticiones, citas, declaraciones, indultos, demandas legislativas y otras negociaciones de familiares, organizaciones, medios o personalidades. No generar reacciones por obligación en cada fase; usar relevancia, intereses, relaciones, competencias, conocimiento y semilla. Una sentencia capital origina oposición y petición de indulto antes de su ejecución, según canales y libertades. El motor de interlocución compartido admitirá ofertas legítimas o corruptas en ambos sentidos, vinculadas a hechos y transferencias reales cuando se implemente patrimonio. Las personalidades encarceladas mantienen contactos compatibles con su situación. [Justicia](justicia.md#seccion-justicia-diseno) · [Poder](poder-corrupcion-y-patrimonio.md)

## Iniciativas sociales ordinarias

El motor de interlocución evalúa cada 14 días los asuntos de Interior, Justicia y los expedientes ordinarios en trámite con una prioridad mínima de 65. Considera el interés y la competencia de los interlocutores elegibles. Selecciona como máximo una iniciativa y puede quedar en silencio. Aplica una espera de 90 días por personalidad, 180 para repetir el mismo asunto ante ella y 60 si otro interlocutor plantea una reivindicación equivalente. Los hechos públicos y los expedientes mantienen sus referencias.

La elección por semilla asigna el 60 % a declaración pública, el 25 % a solicitud de reunión y el 15 % a mensaje privado. Una comunicación elegible opta a incluir una propuesta con una probabilidad del 25 % y exige una condición verificable que permanezca abierta. La capacidad de usar el canal y las restricciones de la agenda pueden dejar la iniciativa sin emitir. Son probabilidades de selección. La distribución observada depende de los actores, los asuntos y el estado de campaña.

Los informes de gabinete, las advertencias ministeriales, las citas solicitadas por el jugador, los avisos importantes y los acontecimientos críticos conservan su propio disparador. Las respuestas a una movilización o votación que ya se produjo se rigen por la situación que las motivó. Las futuras negociaciones sindicales, regionales e internacionales podrán aportar asuntos y contrapartes a los mismos módulos. [Canales y agenda](presidencia-y-sociedad.md#canales-e-interrupciones) · [D-182](decisiones.md#d-182)

## Extensiones de diseño aprobadas

- Sindicatos y asociaciones podrán formular reivindicaciones a partir de sus colectivos, intereses e inquietudes. Sus peticiones podrán competir entre sí.
- Los representantes territoriales podrán reclamar inversiones y servicios, y la oposición podrá plantear alternativas, críticas y reformas según sus prioridades.
- Empresas, acreedores, científicos y otros colectivos podrán presentar peticiones, condiciones o propuestas de inversión.
- Líderes extranjeros y organizaciones internacionales podrán usar el mismo registro para ofertas de suministro, acuerdos, negociaciones y exigencias.
- Las manifestaciones, huelgas y otras movilizaciones tendrán un desarrollo propio. Podrán vincularse a situaciones e iniciativas persistentes, a partir de los sucesos básicos del prototipo.

En el diseño y la aceptación de cada nuevo sistema, identifica qué problemas, oportunidades y situaciones persistentes pueden generar iniciativas, qué actores tienen motivos y competencias para intervenir y cómo se verificará el resultado. Reutiliza el registro común, las evaluaciones del sistema de origen y los canales existentes según la visibilidad de la iniciativa. Registra como dependencias las conductas y conexiones reservadas para otras fases. [Criterios de aceptación](principios-diseno.md#revisión-de-diseño-y-aceptación) · [Presidencia y sociedad](presidencia-y-sociedad.md) · [Roadmap](roadmap.md)
