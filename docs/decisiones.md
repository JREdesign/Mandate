# Registro de decisiones de Mandate

Las entradas iniciales se registraron el **9 de diciembre de 2026**. Es la fecha de registro, incluida la de las decisiones que proceden de indicaciones anteriores. El estado de cada decisión figura en el encabezado de su tabla. La ejecución se consulta en el [roadmap](roadmap.md).

Al cambiar una decisión, asigna un identificador nuevo a su reemplazo, traslada la anterior a **Sustituida** y vincula ambas. Conserva la fecha de registro y documenta la fecha de sustitución cuando sea conocida. Los valores de balance, fórmulas provisionales y ejemplos ilustrativos se conservan como tales en su documentación de sistema.

## Aprobada

| ID | Sistema | Decisión | Justificación | Referencia |
| --- | --- | --- | --- | --- |
| D-001 | Juego | El mundo y sus actores evolucionan por iniciativa propia. | La partida genera acontecimientos a partir de sus circunstancias. | [Visión](vision.md) |
| D-002 | Mapa | El mapa reflejará la historia de la gestión y las transformaciones acumuladas. | El jugador debe poder reconocer el cambio de un lugar a lo largo de los años. | [Visión](vision.md) |
| D-003 | Gestión | La profundidad reside en la simulación. El jugador gobierna mediante decisiones de Estado y la gestión ordinaria de trabajadores y empresas usa modelos agregados. | Mantiene el tiempo del jugador centrado en las decisiones que puede tomar un gobierno. | [Visión](vision.md) |
| D-004 | Sistemas | Las decisiones y los acontecimientos tienen efectos coherentes entre sistemas. | La economía, la sociedad, la política y el territorio condicionan conjuntamente los resultados. | [Principios](principios-diseno.md) |
| D-005 | Política | El jugador puede transformar las instituciones y la economía sin resultados ideológicos predeterminados. | Los efectos dependen de la medida, las instituciones, las circunstancias y los recursos. | [Visión](vision.md) |
| D-006 | Evaluación | El éxito nacional se analiza con indicadores diferenciados. | La prosperidad, la libertad, el bienestar y las demás dimensiones pueden cambiar a ritmos distintos. | [Visión](vision.md) |
| D-007 | Campaña | Cada partida genera su propia trayectoria histórica. | Decisiones y acontecimientos distintos pueden transformar un mismo punto de partida. | [Visión](vision.md) |
| D-008 | Arquitectura | El motor será adaptable mediante perfiles y datos nacionales separados de las reglas compartidas. | Permite ampliar el juego a países con instituciones propias. | [Arquitectura](arquitectura.md) |
| D-009 | País jugable | España será el primer país completamente desarrollado y jugable. | Proporciona el primer caso completo para los sistemas compartidos. | [Simulación](simulacion.md) |
| D-010 | Escenario | Todas las partidas nuevas empiezan el 1 de enero de 2027. Los datos contrastados, las estimaciones y los valores de simulación se identifican por separado. | Concentra el desarrollo en una base inicial común y deja que las campañas diverjan al jugar. | [Simulación](simulacion.md#escenario-único) · [Roadmap](roadmap.md) |
| D-011 | Mundo | El país jugable tendrá una simulación profunda. Los demás países evolucionarán con una simulación agregada. | Conserva la evolución mundial con un coste proporcionado al detalle que necesita el jugador. | [Simulación](simulacion.md) |
| D-012 | Territorio | Los territorios incorporados podrán activar su simulación detallada con ajustes por la evolución transcurrida. | La incorporación debe reflejar las décadas ya simuladas. | [Simulación](simulacion.md) |
| D-013 | Territorio | Las grandes regiones son la unidad principal de simulación. Las provincias y unidades equivalentes permiten localizar entidades y representar el control mínimo. | Combina un nivel de agregación manejable con un mapa detallado. | [Simulación](simulacion.md) · [Atlas](mapa.md) |
| D-014 | Representación | Cada gran región tendrá representantes políticos en el sistema general de personalidades. | Permite expresar intereses regionales y relacionarlos con el Gobierno. | [Simulación](simulacion.md) |
| D-015 | Municipios | La primera etapa territorial se centra en las grandes regiones. La eventual inclusión de gobiernos municipales se decidirá más adelante. | Acota la gestión y el detalle institucional inicial. | [Simulación](simulacion.md) |
| D-016 | Economía | La economía nacional derivará de la actividad territorial mediante agregaciones y ponderaciones adecuadas. | Hace visibles las transformaciones regionales y evita contar dos veces la misma actividad. | [Simulación](simulacion.md#territorio-y-agregación-nacional) |
| D-017 | Producción | El catálogo productivo tendrá un nivel de detalle intermedio con un modelo común para las actividades. | Representa la especialización sin multiplicar sistemas por sector. | [Simulación](simulacion.md) |
| D-018 | Empresas | Habrá empresas destacadas con identidad estable y representantes propios, integradas en el tejido empresarial agregado. | Permite representar actores relevantes y su presencia territorial. | [Simulación](simulacion.md) |
| D-019 | Intervención | Se podrá intervenir sobre sectores y empresas, con subvenciones, exenciones fiscales, nacionalizaciones y privatizaciones. | Vincula las decisiones del Ejecutivo y del Parlamento a cambios productivos y presupuestarios. | [Simulación](simulacion.md) |
| D-020 | Propiedad | La propiedad podrá ser pública, privada o mixta. | Representa distintas formas de participación y control con resultados dependientes del contexto. | [Simulación](simulacion.md) |
| D-021 | Alta tecnología | La alta tecnología se vincula principalmente a Ciencia y tendrá efectos productivos. | Conecta investigación, cualificación, empresas y especialización. | [Simulación](simulacion.md) |
| D-022 | Recursos | Los recursos naturales tendrán utilidad productiva, territorial y geoestratégica. | Relaciona el mapa con los materiales, la energía y la actividad económica. | [Simulación](simulacion.md) |
| D-023 | Recursos estratégicos | Petróleo y gas natural tendrán especial importancia estratégica. | Su disponibilidad condiciona la dependencia industrial y energética. | [Simulación](simulacion.md) |
| D-024 | Abastecimiento | El suministro será automático cuando sea posible. Las importaciones y exportaciones permiten prosperar con distintos grados de autosuficiencia. | El jugador toma decisiones de política y comercio con una gestión ordinaria agregada. | [Simulación](simulacion.md) |
| D-025 | Trabajo | La mano de obra es limitada y su asignación se simula de forma agregada. | El empleo y la capacidad de ejecutar proyectos dependen de trabajadores disponibles. | [Simulación](simulacion.md) |
| D-026 | Cualificación | Los tres niveles son sin cualificación, cualificación media y cualificación alta. | Permiten representar desajustes entre vacantes y perfiles. | [Simulación](simulacion.md) |
| D-027 | Trabajo y migración | La cualificación evolucionará y las políticas educativas, laborales y migratorias estarán conectadas a empleo y producción. | La estructura productiva depende de cómo se forman, incorporan y desplazan los trabajadores. | [Simulación](simulacion.md) |
| D-028 | Construcción | La disponibilidad de trabajadores y capacidades condicionará la ejecución y los plazos de las obras. | La simultaneidad de proyectos puede generar competencia por recursos. | [Simulación](simulacion.md) |
| D-029 | Ciudades | Las ciudades serán dinámicas y podrán ganar o perder población y cambiar de categoría. | La evolución urbana hace visible el desarrollo territorial. | [Simulación](simulacion.md) |
| D-030 | Ciudades | La fundación de localidades se reserva para una futura ampliación. | Requiere un modelo previo de crecimiento y población regional. | [Roadmap](roadmap.md) |
| D-031 | Infraestructura | La construcción y ubicación directas en el mapa se reservan para una futura ampliación. | Requieren capacidad productiva, laboral y presupuestaria. | [Roadmap](roadmap.md) |
| D-032 | Internacional | Las organizaciones internacionales y transnacionales se desarrollarán más adelante. | Su desarrollo requiere entidades, competencias y relaciones propias. | [Roadmap](roadmap.md) |
| D-033 | Constitución | Se podrán reformar las características fundamentales del Estado mediante un sistema adaptable a distintos países. | Permite transformar derechos, instituciones y organización territorial. | [Simulación](simulacion.md) |
| D-034 | Reforma constitucional | El modelo inicial exige dos tercios del Parlamento para una reforma constitucional. | Da a las normas fundamentales un procedimiento reforzado. | [Simulación](simulacion.md) |
| D-035 | Leyes ordinarias | La ley entra en vigor al aprobarse. Su ejecución material y las reacciones posteriores pueden desarrollarse con tiempos propios. La legislación reutiliza reglas y datos comunes a los ministerios. | Se pueden distinguir el apoyo, la aprobación, la capacidad efectiva y los resultados. | [Principios](principios-diseno.md) · [Arquitectura](arquitectura.md) |
| D-036 | Navegación | Se conservan seis menús principales. Estado usa los rótulos Legislatura y Parlamento, con símbolo de hemiciclo en este último. | Mantiene el acceso a la situación de Gobierno y a la actividad parlamentaria. | [Interfaz](interfaz.md) |
| D-037 | Mapa | La selección alterna país controlador y región según el zoom. Las subdivisiones se consultan desde su región y se dibujan con trazo fino discontinuo. Se muestran capitales mundiales y ciudades según el control del jugador. | Mantiene legible el mapa y permite referenciar unidades territoriales pequeñas. | [Atlas](mapa.md) |
| D-038 | Presidencia | Las vacantes y las citas reutilizan Personalidades. La agenda semanal ofrece turno y visibilidad, con el motivo opcional en el modelo. | La selección y las reuniones comparten un directorio y un reloj. | [Presidencia](presidencia-y-sociedad.md) |
| D-039 | Comunicación | Los avisos privados van a la izquierda, los mensajes se pueden retirar con una papelera y una reunión que pausa el reloj se anuncia en una ventana central destacada. | Da relevancia a las comunicaciones y a las interrupciones que requieren una decisión. | [Interfaz](interfaz.md) · [Presidencia](presidencia-y-sociedad.md) |
| D-040 | Historial | Los registros ordinarios se limpian con las reglas vigentes y se preservan las referencias e hitos necesarios. Las reuniones discretas pueden generar rumores identificados como tales. | Preserva el contexto de la partida y limita el volumen de registros temporales. | [Presidencia](presidencia-y-sociedad.md) |
| D-049 | Cuentas territoriales | El país con simulación detallada obtiene su PIB y su población de las grandes regiones. El PIB suma valor añadido e impuestos netos sobre los productos, y el crecimiento real se mide a precios comparables. Los acontecimientos y las leyes alimentan el modelo territorial. | Mantiene una fuente común para territorio, Hacienda, indicadores y opinión. | [Economía territorial](economia-territorial.md) |

## Pendiente de debate

| ID | Sistema | Cuestión abierta | Motivo | Referencia |
| --- | --- | --- | --- | --- |
| D-041 | Producción y trabajo | Calibración final de catálogos, datos regionales, fórmulas, coeficientes laborales y reglas de crecimiento, movilidad y contratación. | La Fase 2 incorpora una base operativa con parámetros provisionales. La calibración podrá incorporar datos más detallados y límites materiales. | [Economía territorial](economia-territorial.md) · [Roadmap](roadmap.md) |
| D-042 | Empresas, energía y comercio | Valoración y operaciones de propiedad, fuentes y precios energéticos, flujos comerciales y formación de precios. También se debe decidir el encaje de Energía en Industria. | Las orientaciones requieren reglas operativas y datos de partida. | [Simulación](simulacion.md) · [Roadmap](roadmap.md) |
| D-043 | Hacienda | Modelo de ingresos, gasto, presupuestos, asignaciones, déficit, deuda, tesorería y moneda. | El gasto proyectado actual es una base para el prototipo. | [Arquitectura](arquitectura.md) · [Roadmap](roadmap.md) |
| D-044 | Constitución y territorio | Artículos, variantes, reglas institucionales, competencias, autonomía y condiciones para incorporar territorio. | El acuerdo de reforma reforzada deja abiertos sus mecanismos y consecuencias. | [Simulación](simulacion.md) |
| D-045 | Ciudades e infraestructuras | Umbrales urbanos, ritmos de crecimiento y fórmulas de obra, capacidad y mantenimiento. | Deben ajustarse con el modelo territorial y laboral. | [Simulación](simulacion.md) · [Roadmap](roadmap.md) |
| D-046 | Interfaz | Composición definitiva del HUD y presentación de magnitudes, monedas y unidades. | Dependen de los indicadores que produzca la simulación nacional y territorial. | [Interfaz](interfaz.md) |
| D-047 | Legislación | Artículos configurables, compatibilidad constitucional, dependencias e incompatibilidades y plazos propios por tipo de medida. | Requieren ampliar la base actual de valores y variantes reutilizando el trámite y los efectos existentes. | [Arquitectura](arquitectura.md) · [Roadmap](roadmap.md) |

## Sustituida

| ID | Sistema | Decisión anterior | Decisión vigente | Referencia |
| --- | --- | --- | --- | --- |
| D-048 | Navegación | La indicación anterior usaba Gobierno y Congreso como rótulos de Estado. | D-036 fija Legislatura y Parlamento. | [Interfaz](interfaz.md) |
