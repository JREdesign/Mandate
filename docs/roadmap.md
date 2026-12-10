# Roadmap de Mandate

Estado de la copia local revisada el 10 de diciembre de 2026. El [registro de decisiones](decisiones.md) conserva los acuerdos y el [modelo de simulación](simulacion.md) describe su funcionamiento previsto. La planificación orienta las tareas que se autoricen de forma expresa.

## Funcionalidades implementadas

| Sistema | Disponible en la versión local | Alcance actual |
| --- | --- | --- |
| Campaña | España desde el Gobierno. Las partidas nuevas empiezan el 1 de enero de 2027. La opción de continuar carga la fecha guardada. | El modo Oposición aparece como opción futura. [Simulación](simulacion.md#escenario-único) |
| Mapa y división territorial | Mapa mundial, búsqueda, fichas y atlas provincial. Capitales mundiales, las 50 capitales provinciales españolas y otras ciudades bajo control del jugador. Selector de capas con leyenda en color y marcadores de generación eléctrica, gran industria y yacimientos. | Las 19 regiones españolas muestran economía, población y balances. Los núcleos urbanos actuales proceden de catálogos. [Atlas](mapa.md) |
| Control territorial | Unidades mínimas, controladores por identificador, herencia de control regional anterior y visualización del reparto. | La transferencia existe como operación interna probada. Quedan por desarrollar sus mecanismos jugables y la incorporación económica. [Atlas](mapa.md) |
| Política, partidos y elecciones | Partidos y encuestas, circunscripciones y D’Hondt, elecciones ordinarias y anticipadas, escaños, legislaturas, pactos, moción de censura e investidura. | Reglas del prototipo español y Congreso de 350 escaños. [Arquitectura](arquitectura.md) |
| Parlamento y leyes | Hemiciclo, debate y plenos, catálogo de valores y variantes, reacción de grupos, negociación y votación ordinaria por mayoría simple. Historial de proyectos y texto vigente con ejecución gradual. | Una medida admite un valor o índice de variante. Constitución ofrece un acceso informativo para el sistema futuro. [Arquitectura](arquitectura.md) |
| Ministerios y cargos | 17 carteras con secciones, leyes asociadas, gasto estimado, efectividad del titular, vacantes, nombramientos, destituciones y relevo de cargos. | Industria y Transporte gestionan proyectos propios en Construcción y Operaciones. [Presidencia](presidencia-y-sociedad.md) · [Interfaz](interfaz.md) |
| Personalidades y organizaciones | Directorios, cargos y afiliaciones, relaciones, portavoces, organizaciones con intereses y movilización, y jefaturas extranjeras de los cortes de 2026. | Los cargos extranjeros usan catálogos fechados. La simulación institucional detallada se concentra en España. [Presidencia](presidencia-y-sociedad.md) |
| Inquietudes, popularidad e ideología | Preocupación y satisfacción por tema, factores de aprobación, relación con las encuestas, dos ejes ideológicos y repercusiones diferidas. | Los índices y coeficientes representan la calibración del modelo vigente. [Presidencia](presidencia-y-sociedad.md) |
| Agenda, reuniones y mensajes | Calendario gregoriano, reloj continuo y avance rápido, turnos, invitaciones, reuniones públicas o discretas y mensajes privados. La copia local permite borrar mensajes y muestra un aviso central al detenerse por una cita. | Las acciones personales dependen del cargo, las relaciones y el contexto. [Presidencia](presidencia-y-sociedad.md) |
| Noticias e internacional | Despachos nacionales y mundiales, teletipo, crónica con enlaces internos, noticias de seguridad y directorio de países. | Organizaciones internacionales enumera bloques del escenario y Conflictos muestra noticias de seguridad. Las instituciones internacionales y los conflictos jugables están en fases futuras. [Interfaz](interfaz.md) |
| Economía, demografía y empleo | Economía detallada en las 19 regiones españolas, 112 actividades, PIB real y nominal, población por cohortes, migración, empleo y cualificación. | Los países extranjeros se simulan por agregados. El prototipo mantiene su escala monetaria y sus reglas presupuestarias. [Economía territorial](economia-territorial.md) |
| Fase 3 · Recursos, energía y medio ambiente | Yacimientos y reservas, extracción, instalaciones físicas, cinco niveles tecnológicos, electricidad, combustibles, abastecimiento limitado, emisiones, presión ambiental, fichas y noticias. | Perfil representativo español, red nacional agregada y precios de referencia. Industria, Medio Ambiente, Ciencia y Territorio consultan los mismos datos. [Fase 3](recursos-energia-medioambiente.md) |
| Fase 4 · Construcción e infraestructuras | Construcción y actuaciones desde Industria y Transporte. Proyectos persistentes, tesorería, materiales y trabajo, catálogo estratégico de transporte y capas de obras. | Evaluación física y operación agregadas. [Construcción](construccion-infraestructuras.md) |
| Fase 4.1 · Trazado, conectividad y obras | Trazado continuo con ajuste a nodos, revisión geográfica del recorrido, redes independientes, evaluación de demanda y accesibilidad, cuadrillas multirregionales y entrega física por obra. | Atlas estratégico, demanda indicativa, transporte ordinario agregado y financiación provisional. [Construcción](construccion-infraestructuras.md) |
| Fase 4.1 · Iniciativas | Detectores y recomendaciones de Industria y Transporte, mensajes con navegación a la evaluación, seguimiento mensual y resolución por resultados. | Registro común, formato privado y reglas iniciales de frecuencia. [Iniciativas](iniciativa-y-demandas.md) |
| Obras públicas · Consulta y repercusión | Registro nacional en Indicadores, inventarios regionales, fichas de terminales y corredores seleccionables, cobertura enlazada y reacciones diferidas por colectivo. | Escala estratégica, tráfico anual estimado y repercusiones con coeficientes de simulación. [Construcción](construccion-infraestructuras.md) |
| Persistencia, limpieza y pruebas | Autoguardado local y series iniciales, mensuales y anuales de los sistemas económicos y físicos. Pruebas de reloj, leyes, guardado y campañas. | Simulación integrada de veinte años y prueba con treinta años de cierres físicos. [Arquitectura](arquitectura.md) |

## Diseño aprobado pendiente de implementación

- **Alcance mundial.** Ampliar el perfil español y preparar perfiles nacionales adicionales. Activar el detalle tras incorporar territorios.
- **Regiones y ciudades.** Representantes territoriales, ciudades dinámicas y visualización gradual de la transformación económica y demográfica en el mapa.
- **Producción y empresas.** Empresas destacadas y representantes, intervención sobre sectores y empresas, subvenciones y exenciones específicas, nacionalizaciones y privatizaciones, y propiedad pública, privada y mixta.
- **Trabajo y migración.** Política migratoria y restricciones laborales ligadas a la ejecución de obras e infraestructuras.
- **Estado.** Constitución adaptable con reformas por mayoría de dos tercios en el modelo inicial. Los artículos y las reglas concretas se diseñarán en una fase propia.
- **Actores autónomos.** Demandas sindicales y asociativas, iniciativa de representantes territoriales, empresas, oposición, dirigentes extranjeros y organizaciones internacionales. Las manifestaciones y huelgas tendrán un desarrollo específico. [Iniciativas](iniciativa-y-demandas.md)

[Modelo de simulación](simulacion.md) · [Decisiones aprobadas](decisiones.md#aprobada)

## Pendiente de debate y definición

- **Producción y dotación territorial.** Catálogo definitivo de productos, actividades y recursos. Ajuste de las estimaciones iniciales y conexión del motor económico con insumos y restricciones de materiales.
- **Empresas e intervención.** Valoración y funcionamiento de las empresas destacadas y mecanismos de nacionalización, privatización y participación pública.
- **Energía y comercio.** Comercio interior y exterior detallado, formación de precios, contratos, redes, almacenamiento y cadenas de transformación ampliadas.
- **Economía pública.** Ingresos, gastos, presupuestos estatales y asignaciones ministeriales, financiación, déficit, deuda, tesorería, moneda y presentación de magnitudes.
- **Constitución y legislación.** Catálogo de artículos, variantes, reglas institucionales, competencias territoriales y autonomía, compatibilidad constitucional, dependencias entre leyes y duraciones de ejecución específicas.
- **Demografía, obras e interfaz.** Umbrales urbanos, parámetros de evolución y de construcción e indicadores definitivos de la barra superior.

[Cuestiones abiertas](decisiones.md#pendiente-de-debate)

## Futuras ampliaciones

- Ampliar el catálogo de infraestructuras construibles sobre el mapa y desarrollar la fundación de núcleos urbanos.
- Desarrollar exploración, mantenimiento, ampliación y modernización de instalaciones. Concretar el árbol científico y las vías de acceso a tecnología.
- Desarrollar empresas y propiedad, intervención económica, presupuesto, representantes territoriales, evolución de ciudades e indicadores nacionales definitivos.
- Desarrollar otros países jugables y profundizar en el control, la ocupación, la soberanía y la integración territorial.
- Ampliar la diplomacia, las organizaciones internacionales y transnacionales, los acuerdos comerciales, las sanciones y los embargos.
- Desarrollar las mecánicas militares y territoriales previstas cuando se apruebe su alcance.

[Visión](vision.md) · [Decisiones vigentes](decisiones.md)
