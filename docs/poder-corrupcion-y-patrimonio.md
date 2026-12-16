# Poder, corrupción y patrimonio

**Diseño aprobado en la Fase 7.1 · pendiente de implementación.** El indicador de integridad actual, las relaciones y los expedientes existentes siguen funcionando con sus reglas. Esta página describe el destino del diseño. No se han creado saldos privados, casos judiciales ni un catálogo de bienes.

**En Mandate no solamente gobiernas un país: interpretas a una persona que ejerce el poder, tiene relaciones, intereses, ambiciones, responsabilidades y una trayectoria propia.**

La continuidad de la persona atraviesa los cambios de gobierno. El puesto otorga competencias mientras se ejerce. Al perderlo, la persona conserva su identidad, su historia, sus vínculos y las responsabilidades contraídas. Una partida podrá contar el ascenso de una figura austera, el coste personal de una reforma impopular o la caída de un dirigente cuya actuación pasada sale a la luz. Ninguna de esas trayectorias constituye una forma obligatoria de jugar.

## Lo ocurrido y lo conocido

**La corrupción puede permanecer oculta, pero no carece de consecuencias.**

**La confianza pública tarda mucho más en recuperarse que en destruirse.**

**Los personajes pueden utilizar su poder y sus relaciones en beneficio propio, independientemente de las intenciones del jugador.**

La corrupción **real** medirá las prácticas efectivamente cometidas por el jugador, las consentidas y las actuaciones autónomas de miembros del Gobierno y otros actores relacionados con el poder. La responsabilidad de cada implicado distinguirá participación, conocimiento y consentimiento. La proximidad al presidente por sí sola no acredita ninguno de ellos.

La corrupción **percibida** medirá los hechos acreditados que hayan trascendido al público. Una denuncia, una investigación judicial, una revelación de otro implicado, un testimonio, un escándalo mediático, una prueba o una resolución pueden hacer avanzar el conocimiento. Su valor dependerá de qué acrediten y de quién lo sepa. Una misma pieza difundida por varios canales conserva una sola procedencia. Una sospecha o una acusación sin demostrar puede generar incertidumbre o reacciones, pero no suma automáticamente corrupción confirmada. Una investigación reservada puede acreditar un hecho sin que todavía lo conozca la ciudadanía.

Los dos ritmos serán independientes. El cese de las conductas puede reducir relativamente rápido la incidencia real. El daño reputacional puede durar años y recuperarse mucho más despacio. Un caso antiguo puede conocerse cuando la incidencia ya disminuye. El tiempo podrá reducir el peso actual de un caso sin borrar la memoria de sus hechos. Quedan por decidir las ventanas de cómputo, el umbral de acreditación, las reglas de rectificación y la visibilidad de cada indicador para cada actor.

## Un registro común de casos

El futuro registro permitirá seguir un hecho desde la actuación inicial hasta sus consecuencias. Esta estructura orienta la implementación posterior. No obliga a simular expedientes procesales completos.

| Grupo | Datos que deberá poder conservar |
| --- | --- |
| Identidad y origen | Identificador estable, fecha, tipo, gravedad y referencia a la decisión, reunión, iniciativa, contrato o nombramiento de origen |
| Personas y entidades | Implicados, cargo en aquella fecha, participación, beneficiarios directos o indirectos y conocimiento individual |
| Efectos | Beneficio obtenido, importe, moneda, periodo, contrapartida y referencias a los efectos materiales ya liquidados |
| Evidencias | Procedencia, fecha, personas con acceso, hechos que respalda cada elemento y grado de acreditación |
| Conocimiento | Información reservada, sospecha, acusación, hecho acreditado y publicación, con versiones históricas |
| Justicia | Estado de investigación, resoluciones, sanciones, cumplimiento y recuperación de fondos |
| Memoria | Cronología de cambios, mensajes originales, referencias a noticias, reacciones, relaciones y consecuencias políticas aplicadas |

Mantener separados el hecho, la prueba, la publicidad y la fase judicial. Su orden puede variar. Un archivo no reescribe lo ocurrido y una condena no vuelve a generar el beneficio inicial. La aplicación de efectos deberá poder repetirse tras recargar una partida sin duplicar transacciones, noticias, sanciones ni cambios de opinión. Los nombres se conservarán mediante las identidades de campaña, incluso tras el relevo o fallecimiento del titular.

### Secreto y efectos observables

Mientras la causa sea secreta, la actuación no descontará popularidad directamente por su condición corrupta. Un nombramiento inadecuado puede perjudicar la gestión. Un contrato irregular puede encarecer una obra. Una decisión empresarial puede deteriorar producción, empleo o instituciones. Las relaciones de quienes conocen el hecho también pueden cambiar. La ciudadanía podrá reaccionar al coste, a la ineficiencia o a los resultados que observa, sin recibir información privilegiada sobre su causa.

Si una investigación posterior conecta una obra cara con un favor, el descubrimiento generará una evaluación de confianza y responsabilidad con la información disponible entonces. El coste de la obra ya habrá pasado por el motor de proyectos y las cuentas públicas. La revelación no volverá a cargarlo. Los canales privados, la prensa, los rumores y las comunicaciones judiciales mostrarán únicamente el conocimiento que les corresponda.

## Peticiones, favores e iniciativa propia

Una interacción común reutilizará personalidades, relaciones, reuniones, agenda e iniciativas. Deberá permitir identificar solicitante, receptor, terceros, petición, posible contrapartida, competencias, plazo, publicidad y respuesta. Una oferta, una promesa, su cumplimiento y una actuación material son hechos distintos. El expediente conservará propuesta original, cambios, respuesta, resultado y memoria de las partes. Cada actuación se remitirá al sistema competente y sus requisitos constitucionales, presupuestarios y de procedimiento.

| Situación | Qué deberá evaluar el juego |
| --- | --- |
| Un familiar desempleado pide ayuda o un puesto | Orientación legítima, acceso al procedimiento, capacidad real de nombrar y posible trato de favor |
| Un político pide apoyo o un cargo, o Presidencia ofrece un nombramiento | Confianza, méritos, requisitos, vacante, incompatibilidades y procedimiento |
| Un antiguo ministro pide un puesto empresarial | Trayectoria, relación con la empresa, intervención previa y conflicto de interés |
| Una empresa propone dinero por un beneficio, una persona pide ayuda económica o una intervención administrativa | Procedencia de los fondos, interés, contraprestación, autoridad y beneficiario |
| Un representante sindical pide una contraprestación por evitar una movilización | Mandato colectivo, beneficio privado, credibilidad y capacidad efectiva de intervenir |
| Alguien solicita una intervención judicial indebida | Independencia, competencias, negativa posible, responsabilidad y posibles evidencias |
| Un ministro actúa por su cuenta o un implicado denuncia a otros | Motivación, información de cada actor, consecuencias materiales, prueba y reacción al conocerse |

El contexto permitirá distinguir petición legítima, favor personal legal, conflicto de interés, abuso de poder y corrupción. La clasificación dependerá de la actuación concreta y del marco vigente. Poder influir no autoriza a decidir. Las personalidades podrán iniciar intercambios, negarse, cambiar de postura o denunciar. Sus intereses, situación personal, cargo, competencias, necesidades, integridad, relaciones, confianza e influencia determinarán qué intentan. Afinidad, lealtad e integridad tendrán significados distintos. Una persona cercana podrá rechazar una petición corrupta y una corrupta podrá ser desleal. Se conservarán límites de relevancia y frecuencia.

La concreción aprobada con Interior (D-150) permite preparar el mismo cauce para solicitudes y apoyos en ambos sentidos, sin habilitar todavía pagos privados ni sobornos monetarios. La primera aplicación trata compromisos políticos y demandas colectivas verificables; los intercambios indebidos se incorporarán con patrimonio, casos y garantías correspondientes. La reacción del actor no es automática y el apoyo público no garantiza votos ni popularidad. [Interlocución bidireccional](interior-diseno.md#7-interlocución-bidireccional-y-autonomía--aplicación-transversal)

## Justicia autónoma y simplificada

El futuro Ministerio de Justicia se apoyará en la [Constitución](constitucion.md), en las competencias efectivas y en la independencia de los órganos. La influencia posible y la legalidad se consultarán por separado. El Ejecutivo no controlará automáticamente una decisión judicial por disponer de una cartera ministerial.

El motor podrá tramitar denuncias, abrir investigaciones, revelar pruebas y archivar actuaciones. Podrá registrar una absolución o condena y sus efectos, entre ellos inhabilitación, encarcelamiento, liberación, multas y recuperación de fondos. El reloj gestionará plazos y cumplimiento. El sistema de cargos resolverá vacantes y relevos según el ordenamiento aplicable. La cobertura pública respetará el conocimiento de cada hecho. El procedimiento concreto, el catálogo de intervenciones y las consecuencias legales de cada país quedan pendientes. Se excluye un simulador procesal exhaustivo.

## Fortuna, remuneración y propiedades

Cada personalidad, incluido el jugador, tendrá una fortuna propia separada de la tesorería nacional. Profesión, trayectoria, edad, situación económica y circunstancias personales podrán condicionar el saldo inicial. Ingresos legítimos y operaciones ilícitas podrán modificarlo. Las transferencias relevantes deberán conservar origen, destino, fecha y referencia a la operación. No se requieren cuentas bancarias detalladas, declaraciones fiscales completas ni gastos cotidianos.

El sueldo presidencial será periódico, legal y ligado al ejercicio efectivo del cargo. Un mismo devengo deberá producir el gasto público y el ingreso personal correspondientes. El relevo impedirá pagos futuros al anterior titular. Su modificación exigirá una ley votada y compatible con el marco constitucional, con aplicación desde su vigencia. Se evaluarán la repercusión mediática y las respuestas personales y sociales según el contexto económico y político. Las reacciones podrán variar.

La ficha de la personalidad política integrará las adquisiciones como recompensa estética, narrativa y de progresión. El catálogo inicial podrá incluir apartamentos, áticos, casas, chalés y mansiones, automóviles y deportivos, embarcaciones y yates, helicópteros y aviones privados. Será pequeño y ampliable. Tanto los ingresos legítimos como los ilícitos podrán dar acceso a bienes. La compra utilizará únicamente liquidez personal y registrará la titularidad. Al valorar el patrimonio se descontará el efectivo entregado para evitar contar dos veces el mismo valor. El lujo por sí solo no demostrará corrupción ni otorgará ventajas políticas arbitrarias.

No habrá menú principal independiente, mapa privado, simulación doméstica, gestión inmobiliaria completa, desplazamientos personales, mantenimiento individual de vehículos ni finanzas personales complejas. La venta, la confiscación y otros mecanismos complementarios son propuestas abiertas. También están por definir categorías, precios, valoración y tratamiento de bienes adquiridos con fondos posteriormente recuperados.

## Progresión y dependencias

La trayectoria podrá reunir reputación, relaciones, fortuna, bienes, historial político, escándalos, reconocimientos y consecuencias judiciales. La riqueza no dará la victoria por sí misma. Cada partida conservará sus decisiones y costes personales.

1. Reutilizar identidades estables, [expedientes](iniciativa-y-demandas.md), [canales y memoria política](presidencia-y-sociedad.md) y el calendario.
2. Conectar actos y evidencias con las consultas de autoridad constitucional y las reglas de cargos, empresas, proyectos y legislación ordinaria.
3. Definir con Hacienda las contrapartidas, periodos, autorización y ejecución del sueldo, multas y recuperaciones. Los importes privados nunca serán caja pública disponible.
4. Diseñar el acceso al conocimiento y el tránsito desde el indicador provisional de integridad. No deducir hechos históricos a partir de una puntuación agregada.
5. Validar en campañas guardadas casos secretos con costes visibles, acusaciones sin acreditar, revelaciones tardías, relevos, pagos únicos y patrimonio antes y después de una adquisición.

[Decisiones](decisiones.md) · [Roadmap](roadmap.md) · [Principios](principios-diseno.md)
