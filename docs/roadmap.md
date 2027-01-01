# Roadmap de Mandate

Estado de la copia local revisada el 12 de diciembre de 2026. El [registro de decisiones](decisiones.md) conserva los acuerdos y el [modelo de simulación](simulacion.md) describe su funcionamiento previsto. La planificación orienta las tareas que se autoricen de forma expresa.

## Fase 4.2 · Consolidación documental

La Fase 4.2 queda completada como consolidación documental. Reúne la visión, los nueve principios permanentes y los criterios de aceptación de las próximas fases. Las decisiones D-072 a D-076 recogen la repercusión pública, la memoria política, la comprensibilidad y la revisión electoral. [Visión](vision.md) · [Principios](principios-diseno.md) · [Decisiones](decisiones.md#aprobada) · [Directrices](../AGENTS.md)

## Fase 5 · Constitución y fundamentos del Estado

La Constitución española ya se puede consultar y reformar durante la campaña. Comparte las audiencias y los plenos del Parlamento, actualiza el marco de autoridad y las elecciones, y guarda el historial de las reformas y las jefaturas. El catálogo es común y España tiene el único perfil jugable. La guía de la fase indica para cada artículo sus efectos actuales y las dependencias futuras. [Constitución](constitucion.md) · [Decisiones](decisiones.md#aprobada)

## Fase 5.1 · Derrotas políticas y ajustes constitucionales

El resultado electoral determina el relevo o la continuidad del Gobierno cuando corresponde y la simulación sigue avanzando. Los partidos prohibidos quedan fuera de las candidaturas y son identificables en sus fichas y en los retratos. La crónica mantiene la cobertura ordinaria y los rechazos parlamentarios tienen un coste inmediato en la popularidad y efectos personales explicables. [Constitución](constitucion.md#derrotas-parlamentarias) · [Interfaz](interfaz.md#constitución)

## Funcionalidades implementadas

| Sistema | Disponible en la versión local | Alcance actual |
| --- | --- | --- |
| Campaña | España desde el Gobierno. Las partidas nuevas empiezan el 1 de enero de 2027. La opción de continuar carga la fecha guardada. | El modo Oposición aparece como opción futura. [Simulación](simulacion.md#escenario-único) |
| Mapa y división territorial | Mapa mundial, búsqueda, fichas y atlas provincial. Capitales mundiales, las 50 capitales provinciales españolas y otras ciudades bajo control del jugador. Ventana **Capas del mapa** con dos pestañas (**Mapas temáticos** y **Elementos**), buscador, categorías directas, registro común escalable, mapa temático mundial de **Estabilidad** y leyenda con intervalos y lectura nacional. | Las 19 regiones españolas muestran economía, población y balances. Los núcleos urbanos actuales proceden de catálogos. Estabilidad representa valores nacionales vigentes sin desglose regional todavía. [Atlas](mapa.md) |
| Control territorial | Unidades mínimas, controladores por identificador, herencia de control regional anterior y visualización del reparto. | La transferencia existe como operación interna probada. Quedan por desarrollar sus mecanismos jugables y la incorporación económica. [Atlas](mapa.md) |
| Política, partidos y elecciones | Partidos y encuestas, circunscripciones y D’Hondt, elecciones ordinarias y anticipadas, escaños, legislaturas, pactos, censura y relevo electoral directo. | Reglas provisionales del prototipo español. Sin candidaturas válidas se suspende la convocatoria. [Futuro sistema electoral](simulacion.md#futuro-sistema-electoral) |
| Parlamento y leyes | Hemiciclo, debate y plenos, catálogo de valores y variantes, reacción de grupos, negociación y votación ordinaria por mayoría simple cuando procede. Historial de proyectos y texto vigente con ejecución gradual. | Cada medida admite un valor o índice de variante. La vía de aprobación y la compatibilidad con los derechos ya declarados se consultan en el marco constitucional. [Arquitectura](arquitectura.md) |
| Constitución | 34 artículos con alternativas, perfil inicial de España, reformas conjuntas, tres procedimientos, jefaturas y transiciones, adaptación electoral, reconocimiento jurídico, crónica y registro persistente. | Compatibilidad ordinaria inicial, cambios de calendario y autoridad efectivos. Los mecanismos definitivos de designación, justicia y competencias territoriales dependen de sus fases. [Constitución](constitucion.md) |
| Ministerios y cargos | 17 carteras con secciones, leyes asociadas, gasto estimado, efectividad del titular, vacantes, nombramientos, destituciones y relevo de cargos. | Hacienda, Transporte, Interior, Justicia, Exteriores y Economía comparten la estructura ministerial especializada. [Presidencia](presidencia-y-sociedad.md) · [Interfaz](interfaz.md#ministerio-de-economía) |
| Personalidades y organizaciones | Directorios, cargos y afiliaciones, relaciones, portavoces, organizaciones con intereses y estados básicos de movilización, y jefaturas extranjeras de los cortes de 2026. | Los cargos extranjeros usan catálogos fechados. La simulación institucional detallada se concentra en España. [Presidencia](presidencia-y-sociedad.md) |
| Asuntos Exteriores | Relación bilateral, mapa mundial, alianzas, servicio exterior, obras en otros países, reuniones, contratos con entregas mensuales e iniciativas extranjeras. | D-219 a D-223 publicados. D-224 amplía Sanciones y el asesoramiento y está a revisión de Jorge. [Guía](asuntos-exteriores.md) |
| Ministerio de Economía | Financiación, exoneración y recargo por actividad o sector en el país y en sus regiones. Presupuestos territorializados, trabajo por cuenta propia y obras económicas. | Primera versión funcional en revisión. El detalle laboral de los autónomos corresponde a Trabajo. [Guía](economia.md) |
| Inquietudes, popularidad e ideología | Preocupación y satisfacción por tema, factores de aprobación, relación con las encuestas, dos ejes ideológicos y repercusiones diferidas. | Los índices y coeficientes representan la calibración del modelo vigente. [Presidencia](presidencia-y-sociedad.md) |
| Valoración de la gestión sostenida | Los cierres de Hacienda, empleo, precios, actividad y Transporte acumulan presión social y responsabilidad política. Los tooltips explican sus efectos en satisfacción, preocupación, popularidad y relaciones. Los hitos se comunican por la bandeja y la crónica. | La memoria electoral por colectivos y la evaluación de otras carteras son ampliaciones futuras. [Valoración](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida) |
| Agenda, reuniones y mensajes | Calendario gregoriano, reloj continuo y avance rápido, turnos, invitaciones, reuniones públicas o discretas y mensajes privados. La copia local permite borrar mensajes y muestra un aviso central al detenerse por una cita. | Las acciones personales dependen del cargo, las relaciones y el contexto. [Presidencia](presidencia-y-sociedad.md) |
| Noticias e internacional | Despachos nacionales y mundiales, teletipo, crónica con enlaces internos, noticias de seguridad y directorio de países. | Organizaciones internacionales enumera bloques del escenario y Conflictos muestra noticias de seguridad. Las instituciones internacionales y los conflictos jugables están en fases futuras. [Interfaz](interfaz.md) |
| Economía, demografía y empleo | Economía detallada en las 19 regiones españolas, 112 actividades, PIB real y nominal, población por cohortes, migración, empleo y cualificación. | Los países extranjeros se simulan por agregados. El prototipo mantiene su escala monetaria y sus reglas presupuestarias. [Economía territorial](economia-territorial.md) |
| Fase 3 · Recursos, energía y medio ambiente | Yacimientos y reservas, extracción, instalaciones físicas, cinco niveles tecnológicos, electricidad, combustibles, abastecimiento limitado, emisiones, presión ambiental, fichas y noticias. | Perfil representativo español, red nacional agregada y precios de referencia. Industria, Medio Ambiente, Ciencia y Territorio consultan los mismos datos. [Fase 3](recursos-energia-medioambiente.md) |
| Fase 4 · Construcción e infraestructuras | Construcción y actuaciones desde Industria y Transporte. Proyectos persistentes, tesorería, materiales y trabajo, catálogo estratégico de transporte y capas de obras. | Evaluación física y operación agregadas. [Construcción](construccion-infraestructuras.md) |
| Fase 4.1 · Trazado, conectividad y obras | Trazado continuo con ajuste a nodos, revisión geográfica del recorrido, redes independientes, evaluación de demanda y accesibilidad, cuadrillas multirregionales y entrega física por obra. | Atlas estratégico, demanda indicativa, transporte ordinario agregado y financiación provisional. [Construcción](construccion-infraestructuras.md) |
| Fase 4.1 · Iniciativas | Detectores y recomendaciones de Industria y Transporte, mensajes con navegación a la evaluación, seguimiento mensual y resolución por resultados. | Registro común, formato privado y reglas iniciales de frecuencia. [Iniciativas](iniciativa-y-demandas.md) |
| Fase 6 · Empresas, propiedad e intervención | Tejido agregado, 15 empresas iniciales, aparición y declive, inversión privada y pública, propiedad, crédito, exenciones, sindicatos sectoriales y fichas conectadas al mapa. | Fiscalidad, valoración, instrumentos y licencias provisionales, con un perfil nacional detallado. [Empresas](empresas.md) |
| Fase 6.1 · Nombres e identidades | Generación local de personalidades y marcas, herencia familiar, registro de nombres, monogramas y persistencia. | 65 perfiles culturales, 239 entradas del atlas y 58 familias para las 112 actividades. Los perfiles internacionales se usan a petición. España sigue siendo el único país jugable. [Identidades](personalidades.md#seccion-generacion-de-identidades) |
| Fase 7 · Mundo y comercio | Agregados autónomos, intercambios interiores, bienes y servicios, proveedores, precios, acuerdos y restricciones. | Mercados relevantes, competencias europeas simplificadas y liquidación común desde la Fase 8. [Comercio](comercio-y-economia-mundial.md) |
| Fase 7 · Empresas y turismo | Afluencia, gasto, ocupación, saturación, inversión exterior por etapas, varias destacadas por actividad y salidas. | [Turismo](comercio-y-economia-mundial.md#seccion-turismo) · [Inversión extranjera](comercio-y-economia-mundial.md#seccion-inversion-extranjera) |
| Fase 7 · Historia e indicadores | Acontecimientos condicionados, iniciativas, prensa, reacciones y tres consultas nacionales con gráficos compartidos. | [Acontecimientos](acontecimientos.md) · [Indicadores](interfaz.md#seccion-indicadores-y-graficos) · [Resultados](fase-7.md) |
| Fase 7.1 · Consolidación | Demanda independiente, especialización, mercado laboral, financiación empresarial, obras por frentes, iniciativas revisables, noticias e indicadores sectoriales. | Calibración provisional y validaciones en el [informe](fase-7.1.md). |
| Fase 8 · Hacienda | Libro de caja y devengo, once figuras tributarias, 17 carteras, deuda, crédito, impagos, gasto regional, iniciativas y consultas. | [Reglas y aproximaciones](hacienda-publica.md) · [Pruebas y alcance](fase-8.md) |
| Ficha legislativa del IVA | Ventana propia con tipo vigente, propuesta editable, impacto anual, consecuencias previstas, hemiciclo y reacciones sociales. La ficha conserva su composición en estado neutro. | Prototipo del IVA con comparación a condiciones actuales y aviso separado de rechazo. [Interfaz](interfaz.md#ficha-legislativa-del-iva) |
| Cartera de Hacienda | Interlocutor y consejo rápido, asuntos de atención, reparto e informe visibles, previsión de cierre, desgloses y evolución interactivos, catálogo fiscal y financiación. | España empieza con doce referencias mensuales y cinco anuales. Los tooltips distinguen registros, referencias y previsiones. [Interfaz](interfaz.md#hacienda-y-navegación-financiera) |
| Financiación del Estado | Fichas de acreedores y préstamos, calendario e historial de pagos, y préstamo, devolución, liquidación, refinanciación y asistencia en reunión. | La oferta se vuelve a cotizar al confirmar. La relación personal afecta al tipo negociado dentro de un margen acotado. El crédito automático conserva su configuración independiente. [Hacienda](hacienda-publica.md#consulta-y-negociación) |
| Estabilidad legislativa y expediente | Plazos por ley o artículo, expediente fiscal con recaudación, tipo cero equivalente a supresión y consulta al pasar por los escaños. | Los plazos y recuentos se recuperan del guardado. La ficha del IVA es la referencia de la ventana compartida. [Constitución](constitucion.md#estabilidad-legislativa) · [Hacienda](hacienda-publica.md#impuestos) |
| Ministerio de Transporte | Resumen e informe propios, quince materias legislativas, doce asignaciones por área, siete redes ordinarias por objetivos y obras estratégicas desde el mapa. Las dos modalidades comparten el patrón de evaluación y las obras en cartera tienen fichas de seguimiento. Inventarios regional y nacional e históricos. | Los servicios se representan con agregados. España tiene el perfil detallado. Las tasas de terminal y los contratos tarifarios propios quedan para el detalle de titularidad. [Transporte](transporte.md) |
| Ministerio del Interior | Resumen, Legislación, Presupuestos y Construcción. Seguridad, inmigración y emergencias por agregados, siete disposiciones de drogas en un expediente, 18 áreas de financiación, objetivos de agentes y cámaras, inventario por regiones, dos indicadores y dos capas temáticas. | España tiene el perfil detallado. La actuación de arresto individual depende de Justicia. Los coeficientes y las referencias se explican en [Interior](interior.md). |
| Controles comunes de cartera | La financiación ajustable muestra una escala en el listado y el editor. Los expedientes con variantes las muestran en vertical y parten de la situación vigente. | La previsión se actualiza al seleccionar un cambio. [Interfaz](interfaz.md#controles-comunes-de-presupuestos-y-legislación) |
| Interlocución bidireccional | Las audiencias permiten tratar asuntos pertinentes, pedir respaldo o negociar compromisos. Los portavoces pueden iniciar comunicaciones, citas y declaraciones. Los acuerdos conservan condición, plazos y consecuencias verificables. | Primera aplicación en Interior. La ampliación de pagos privados y los casos del futuro motor de corrupción conservan sus propios encargos. [Presidencia](presidencia-y-sociedad.md#agenda-y-comunicaciones) |
| Fase 8.1 · Identidad territorial | Biblioteca local de 235 SVG nacionales y 2.937 regionales, fichas nacionales, y titular ejecutivo con acceso a la agenda para otros interlocutores. La ficha regional y el cursor muestran la bandera nacional encima de la regional. | El jugador conserva su retrato en Presidencia y en la ficha del titular. Las fuentes y la cobertura del atlas se consultan en la documentación. [Fase 8.1](fase-8.1.md) · [Interfaz](interfaz.md) |
| Obras públicas · Consulta y repercusión | Registro nacional en Indicadores, inventarios regionales, fichas de terminales y corredores seleccionables, cobertura enlazada y reacciones diferidas por colectivo. | Escala estratégica, tráfico anual estimado y repercusiones con coeficientes de simulación. [Construcción](construccion-infraestructuras.md) |
| Persistencia, limpieza y pruebas | Autoguardado local con aviso de error. Hasta 24 cierres mensuales y 30 ejercicios. Las entidades, obligaciones y los hitos políticos conservan sus referencias. | Campañas con dos semillas hasta 50 años y una extensión a 100. [Pruebas](fase-8.1.md#campañas-prolongadas) · [Arquitectura](arquitectura.md) |
| Ministerio de Justicia | Diez áreas presupuestarias, objetivo administrativo de jueces, dos inventarios de construcción, legislación, actividad judicial y penitenciaria agregada, indicadores y capas de eficacia y ocupación. | España tiene el perfil detallado. Interlocución, iniciativa y gestión sostenida usan los cortes y el libro compartidos. [Justicia](justicia.md). |
| Personas vinculadas a los ministerios | Titulares de las 17 carteras y fichas de personas con una función institucional propia. | D-220 retira en local las direcciones secundarias. Las identidades de partidas anteriores se conservan. [Interfaz](interfaz.md#personas-vinculadas-a-los-ministerios) |
| Gestión territorial compartida | Selección regional de obras, prioridades y refuerzos con evaluación y pagos efectivos en Transporte, Interior y Justicia. | D-163: reparto nacional automático, sin administraciones regionales paralelas. [Modelo y límites](mapa.md#seccion-gestion-territorial) |
| Casos judiciales y trayectorias | Tres fases, cuatro resoluciones, detención, custodia, clemencia, relevos, visitas y avisos en ambos relojes. El ingreso efectivo por condena o la ejecución judicial del jugador termina la campaña. | D-154, D-155, D-161 y parte judicial de D-167. La multa queda pendiente hasta su cobro efectivo. [Modelo y verificación](justicia.md#seccion-justicia-casos) |
| Responsabilidad del jugador y memoria judicial pública | Las causas por conductas reales del jugador requieren una actuación registrada. Las sospechas pueden investigarse por el mismo cauce. Los nombramientos consideran los antecedentes públicos aun después de archivar el expediente. | D-168 y D-169. El alcance político decae hasta los 96 meses. [Reglas y consulta](justicia.md#seccion-justicia-casos-memoria-pública-y-nombramientos) |
| Patrimonio personal, sueldo y multas | Cuenta privada, cinco niveles ajenos, mercado trimestral, compraventa, valoración anual, inventario y mapa. Remuneración votada y devengo por días conciliado con Hacienda, junto al cobro ordinario de multas. | Primera etapa D-158, D-171 y D-183. D-184 a D-188 conservan sus propios encargos. [Patrimonio y mercado](patrimonio-y-negociacion.md) |
| Depuración interna | Ventana común con categorías especializadas, parámetros ligados a entidades de campaña, avance cancelable y diagnóstico manual. | D-175 y D-176. La compilación pública excluye su código. Extender el registro según las necesidades de prueba de cada sistema. [Debug](debug.md) |

## Diseño aprobado pendiente de implementación

- **Actuaciones sobre organizaciones y terrorismo, D-160 y D-161.** Los procedimientos de entidades, la actividad clandestina y los acontecimientos terroristas producirán sus propios hechos. La categoría judicial ya admite un origen fundamentado. [Diseño acordado](justicia.md#seccion-justicia-diseno-11-organizaciones-indicadores-y-capas)
- **Poder personal, D-117 a D-120, D-156 y D-186 a D-188.** Corrupción real y percibida, memoria pública y ampliación de la iniciativa bidireccional. Conectar por etapas con el registro verificable de Justicia y las cuentas patrimoniales existentes. [Alcance](poder-corrupcion-y-patrimonio.md)
- **Indicadores sociales territoriales, D-157 y D-200.** Motores de simulación y representación territorial real para **Felicidad**, **Libertad**, **Arraigo nacional** y **Popularidad**, junto con el futuro cálculo territorial de **Estabilidad** del país jugable conectado a economía, sociedad, política, instituciones y movilizaciones emergentes (manifestaciones, huelgas y altercados). Quedan previstos en el registro común de capas sin exponer mapas ficticios. [Diseño](poder-corrupcion-y-patrimonio.md#libertad-y-felicidad) · [Mapa](mapa.md#escalabilidad-del-selector-de-capas)
- **Dependencias técnicas.** El registro de corrupción enlazará pruebas, competencias, actores, operaciones y conocimiento. Las reglas futuras de recuperación de fondos deberán pasar por la cuenta patrimonial, Justicia y Hacienda.
- **Catálogo centralizado de Legislación.** Abrirá las mismas fichas legislativas que los ministerios a partir del identificador de ley. [Interfaz](interfaz.md#hacienda-y-navegación-financiera) · [D-136](decisiones.md)
- **Extensión de presupuestos por áreas.** Transporte, Interior y Justicia aplican el control común. Las carteras pendientes conservan su control provisional hasta definir sus catálogos y efectos. [Presupuestos ministeriales](mandate-brainstorming-poder-territorio-identidad.md#21-presupuestos-ministeriales-y-financiación-de-políticas-públicas)

- **Alcance mundial.** Ampliar el perfil español y preparar perfiles nacionales adicionales. Activar el detalle tras incorporar territorios.
- **Regiones y ciudades.** Representantes territoriales, ciudades dinámicas y visualización gradual de la transformación económica y demográfica en el mapa.
- **Empresas e instalaciones.** Extender la titularidad al inventario completo, la negociación colectiva, la gestión sectorial avanzada y los mercados de financiación de las fases correspondientes. [Empresas](empresas.md)
- **Trabajo y migración.** Política migratoria y restricciones laborales ligadas a la ejecución de obras e infraestructuras.
- **Estado.** Desarrollar los procedimientos definitivos de sucesión y designación de jefaturas, competencias territoriales, Justicia, garantías y emergencias según la Constitución vigente. Ampliar el catálogo de perfiles nacionales al habilitar cada país. [Constitución](constitucion.md#alcance-pendiente)
- **Actores autónomos.** Demandas sindicales y asociativas, iniciativa de empresarios, representantes territoriales, oposición, dirigentes extranjeros y organizaciones internacionales. Las manifestaciones, huelgas y otras movilizaciones tendrán un desarrollo específico. [Iniciativas](iniciativa-y-demandas.md)
- **Repercusión pública.** Evaluar su relevancia, alcance y visibilidad en todos los sistemas y extender la cobertura y las reacciones por colectivos donde corresponda. [Repercusiones públicas](presidencia-y-sociedad.md#repercusión-pública-y-mediática)
- **Memoria política.** Conservar valoraciones colectivas de hechos y resultados relevantes con persistencia propia. Quedan por definir la selección, intensidad, duración y actualización de los recuerdos, así como su influencia sobre voto y participación. [Memoria](presidencia-y-sociedad.md#memoria-política-pendiente)
- **Elecciones.** Revisar el prototipo en una fase específica que incluya candidaturas, campañas, comportamiento electoral, sistemas nacionales, formación de gobiernos y continuidad desde la oposición. Las fórmulas y los mecanismos de información se concretarán en esa fase. [Futuro sistema electoral](simulacion.md#futuro-sistema-electoral)

[Modelo de simulación](simulacion.md) · [Decisiones aprobadas](decisiones.md#aprobada)

- **Inteligencia y poder reservado, D-171 a D-174.** Codicia oculta, conocimiento limitado, archivo personal, agentes especiales, formación, financiación y sección propia de Defensa. La posición económica cualitativa ya está disponible. [Diseño](inteligencia-y-poder-reservado.md)

## Pendiente de debate y definición

- **D-121.** Umbrales de acreditación y difusión, procedimiento judicial, graduación de sanciones y confiscación. La venta ordinaria ya está disponible y los intercambios negociados siguen D-184.

- **Producción y dotación territorial.** Catálogo definitivo de productos, actividades y recursos. Ajuste de las estimaciones iniciales y conexión del motor económico con insumos y restricciones de materiales.
- **Empresas e intervención.** Calibración de la valoración y la financiación, autorizaciones sectoriales, adquisiciones privadas y tratamiento jurídico de futuras expropiaciones.
- **Energía y comercio.** Profundizar en la formación de precios, la representación de contratos, las redes, el almacenamiento y las cadenas de transformación. La Fase 7 ya representa flujos automáticos y acuerdos sencillos.
- **Economía pública.** Política monetaria, catálogo tributario definitivo, financiación territorial detallada y modelado de cada servicio. La Fase 8 cubre el libro y la gestión agregada.
- **Constitución y legislación.** Concretar competencias regionales, autonomía y cumplimiento efectivo. Ampliar las comprobaciones de compatibilidad a futuras medidas y definir disposiciones ordinarias, dependencias entre leyes y duraciones de ejecución específicas.
- **Demografía, obras e interfaz.** Umbrales urbanos, ritmos de crecimiento, parámetros de coste y plazo base de obra e indicadores definitivos de la barra superior.

[Cuestiones abiertas](decisiones.md#pendiente-de-debate)

### Propuestas empresariales posteriores a la Fase 6

Las fases 7 y 7.1 cubren parte de las propuestas de empresa. Se indica qué falta en cada caso.

- **Turismo.** El modelo ya distingue procedencia, estancia, gasto, capacidad, saturación y exportación de servicios. Quedan la vivienda y la presión residencial detallada.
- **Inversión extranjera directa.** Ya existen entrada, ejecución, actividad, repatriación y traslado. Quedan la financiación avanzada, la transferencia mediante el futuro árbol tecnológico y los procesos de adquisiciones y fusiones.
- **Empresas destacadas por actividad.** D-109 sustituye D-096. Se permiten varias con cuotas conciliadas. Queda ajustar los umbrales a futuros perfiles nacionales.
- **Cierres.** La pérdida de relevancia conserva la actividad. El cierre y el traslado pueden retirar capacidad y afectar al empleo. Quedan la absorción y la reestructuración.
- **Financiación.** El crédito automático ya tiene límites de solvencia y capacidad de devolución. Quedan el procedimiento de insolvencia y la financiación bancaria.
- **Avisos.** En la validación se comprobó la noticia prioritaria y el mensaje privado con enlace a cada nueva empresa. Queda por evaluar si destacan lo suficiente en partidas con muchos avisos simultáneos. [Recorrido de prueba](personalidades.md#seccion-generacion-de-identidades-comprobación-en-partida)

## Deuda técnica

### B. Capacidad constructiva

**Resuelta en la escala regional de la Fase 7.1.** Capacidad según empleo y condiciones económicas, reservas por cualificación y región, liquidación, explicación del retraso y estimación por frente. El modelo representa maquinaria mediante capital y productividad. [Motor común](construccion-infraestructuras.md#capacidad-constructiva-y-frentes)

### C. Actualización de iniciativas

**Resuelta en la Fase 7.1.** Las observaciones mensuales actualizan el consejo y la acción independientemente de los avisos. El expediente conserva la apertura, cambios significativos y resolución durante su retención. [Seguimiento](iniciativa-y-demandas.md#actualización-de-las-recomendaciones)

## Orden de desarrollo

- **Fases 1 a 4.2.** Base jugable, economía, recursos, construcción y consolidación de la visión.
- **Fase 5.** Constitución y fundamentos del Estado.
- **Fase 5.1.** Ajustes constitucionales y consecuencias de las derrotas políticas.
- **Fase 6.** Empresas, propiedad e intervención económica. Implementada con reglas y cuentas provisionales. [Empresas](empresas.md)
- **Fase 6.1.** Motor de nombres e identidades implementado. [Informe y pruebas](personalidades.md#seccion-generacion-de-identidades)
- **Fase 7.** Comercio, turismo, inversión extranjera y evolución mundial implementados con calibración provisional. [Informe](fase-7.md)
- **Fase 7.1.** Consolidación y revisión de B y C. [Resultados y límites](fase-7.1.md)
- **Fase 8.** Hacienda, fiscalidad, gasto y deuda. [Resultados y límites](fase-8.md)

- **Fase 8.1.** Banderas territoriales, fichas nacionales, interlocutores y retención estadística. [Informe](fase-8.1.md)

El orden posterior a la Fase 8.1 sigue abierto. Siguen abiertos ciencia e investigación y el futuro árbol tecnológico, ampliación de bases fiscales y servicios, financiación empresarial avanzada, insolvencia, adquisiciones y fusiones, memoria política, intención de voto y comportamiento electoral, legislación ordinaria pendiente, organizaciones internacionales, diplomacia avanzada, conflictos y rediseño artístico integral.

## Futuras ampliaciones

La vulnerabilidad política, la protección presidencial y la retirada de apoyos siguen pendientes de desarrollo. D-165 a D-167 recogen la ficha y financiación del partido, la oposición jugable a largo plazo y las condiciones de continuidad o final de partida. El inicio en oposición permanece desactivado; la fase presidencial sigue siendo la prioridad. [Diseño de partido, oposición y final](partido-oposicion-y-final.md) · [Vulnerabilidad](mandate-brainstorming-poder-territorio-identidad.md#18-vulnerabilidad-protección-presidencial-y-final-de-partida).

- Ampliar repertorios y convenciones para los países que se incorporen. Estudiar reglas propias para asociaciones, sindicatos, partidos, medios, instituciones, organizaciones internacionales o clandestinas y localidades. [Identidades](personalidades.md#seccion-generacion-de-identidades-ampliación-y-límites)

- **Generadores de banderas y retratos.** Jorge los desarrolla como proyectos independientes. Sus formatos y su eventual integración se acordarán por separado. [Cuaderno](mandate-brainstorming-poder-territorio-identidad.md#17-banderas-identidad-gráfica-y-ambientación-visual)
- **Interfaz, experiencia e identidad artística.** Rediseño integral avanzado con una estética moderna, inmersiva y propia de un videojuego de estrategia. Abarcará navegación, jerarquía visual, interacción y dirección artística. El orden y el alcance concreto quedan por definir.
- Ampliar progresivamente el inventario inicial de infraestructuras estratégicas y el catálogo de obras construibles. Desarrollar la fundación de núcleos urbanos en su fase correspondiente. [Construcción](construccion-infraestructuras.md#interfaz-y-límites)
- Desarrollar el mantenimiento, el deterioro periódico y la integración presupuestaria de los costes de conservación. [Construcción](construccion-infraestructuras.md#interfaz-y-límites)
- Desarrollar la exploración y ampliar el alcance de las actuaciones sobre instalaciones. Concretar el árbol científico y las vías de acceso a tecnología.
- Desarrollar presupuesto, representantes territoriales, evolución de ciudades e indicadores nacionales definitivos.
- Definir las características propias de los medios de comunicación y ampliar el control de las publicaciones, la censura y la propiedad mediática sobre la base de las disposiciones vigentes. [Repercusiones públicas](presidencia-y-sociedad.md#repercusión-pública-y-mediática)
- Desarrollar otros países jugables y profundizar en el control, la ocupación, la soberanía y la integración territorial.
- Ampliar la diplomacia, las organizaciones internacionales y transnacionales, los acuerdos comerciales, las sanciones y los embargos.
- Desarrollar las mecánicas militares y territoriales previstas cuando se apruebe su alcance.

[Visión](vision.md) · [Decisiones vigentes](decisiones.md)

**Consolidación D-164.** Las siguientes carteras especializadas incorporarán desde su primera implementación los servicios, dotaciones y obras regionalizables al motor común. La suite verifica previsiones de refuerzos, atribución ordinaria y consulta nacional de Transporte. Justicia individual consulta la misma capacidad territorial. [Contrato](mapa.md#seccion-gestion-territorial-incorporar-una-nueva-cartera-o-servicio)

### Consolidación judicial, cobertura y Debug (D-177/D-178)

Se incorpora el ajuste directo de popularidad con atenuación temporal y reconciliación por expediente, la multa económica excepcional y la preparación judicial ampliada desde Debug. La cobertura de futuros sistemas forma parte de su aceptación. [Justicia](justicia.md#seccion-justicia-casos-repercusiones-judiciales-públicas-y-multas-excepcionales) · [Cobertura](acontecimientos.md#plazos-y-canales-informativos)

### Relaciones, reuniones y comunicaciones de Presidencia (D-179 a D-182)

Implementados el apoyo único por entidad, la disponibilidad de citas, las conversaciones con resultados variables, los compromisos de tres niveles, la consulta desde Presidencia y los avisos críticos compartidos. Las iniciativas sociales ordinarias se evalúan cada catorce días. Las comunicaciones de gabinete y ministerios mantienen sus propios disparadores. Pendientes las integraciones con gobiernos territoriales, diplomacia y organismos internacionales, las negociaciones avanzadas de movilizaciones y los acuerdos constitucionales. [Presidencia](presidencia-y-sociedad.md) · [Decisiones](decisiones.md#d-179)

### Patrimonio y negociación por etapas (D-183 a D-188)

La primera etapa incorpora patrimonio, sueldo, cinco niveles, mercado y mapa. D-185 amplía la negociación recíproca y patrimonial con secretos y adelanta el núcleo jurídico necesario; D-186 a D-188 conservan las obligaciones restantes según el diseño vigente. El manual del jugador pertenece a una fase posterior. [Patrimonio y negociación](patrimonio-y-negociacion.md)

### Etapa 2 — Propuestas y negociación universal (D-184 y D-196)

Las reuniones ordinarias comparten conversación, propuestas y compromisos. El editor habilita nombramientos, motivos ideológicos, respaldo legislativo, apoyo público y compromisos verificables sobre expedientes y partidas pertinentes. Los acuerdos se ejecutan mediante las reglas de cada sistema y las obligaciones se comprueban en el registro de Presidencia. [Propuestas y negociación](propuestas-y-negociacion.md)

### Etapa 2B — Personalidades, reuniones y experiencia visual (D-197)

Ficha universal independiente de la reunión, acceso por retrato, privacidad de características y consulta de la trayectoria, compromisos y expedientes conocidos. Conversación agrupa las intervenciones sociales y profesionales. Propuestas reúne los nombramientos, el apoyo, la afiliación, la desconvocatoria y la renegociación de compromisos. La etapa 3 conserva las obligaciones recíprocas y transferencias. [Personalidades](personalidades.md)

D-198 completa los ajustes de la etapa 2B con nombres oficiales, selector por categoría y ámbito, niveles e importes presupuestarios conciliados, navegación directa desde compromisos, orden de las organizaciones y acceso de los directores nacionales a cargos gubernamentales. [Acuerdos y navegación](propuestas-y-negociacion.md#claridad-y-acceso-a-las-actuaciones) · [Sucesión empresarial](empresas.md#constitución-propiedad-y-dirección)

## Etapa 1B — bienestar, patrimonio y continuidad de interfaz

D-189 a D-195 se trasladan a la base jugable: mediciones personales, presión y crisis, descanso y médico, saturación en tres familias, estabilidad de ventanas y límite de movimientos. Quedan fuera negociación universal, integración probabilística de corrupción, inteligencia y el análisis de balance estructural. [Implementación y parámetros](bienestar-personal.md#implementación-de-la-etapa-1b).

### Selector de capas del mapa y categoría Sociedad (D-199 y D-200)

Se implementa el rediseño de **Capas del mapa** (dos pestañas, buscador por pestaña, categorías laterales directas, marco estable, acciones básicas de grupo/restablecimiento e independencia entre mapas temáticos y elementos), el registro común escalable (`src/game/mapLayers.ts`) y el mapa temático de **Estabilidad** sobre los valores nacionales ya simulados. Siguen pendientes el cálculo territorial real de estabilidad y los motores de **Felicidad**, **Libertad**, **Arraigo nacional** y **Popularidad**. [Mapa](mapa.md#capas-temáticas-y-de-instalaciones) · [Decisiones](decisiones.md#d-199)

### Estado de la nación y reconstrucción de Indicadores (D-201 a D-203)

- **Implementado:** sustitución de las 14 ventanas fragmentadas de Indicadores por la ventana unificada **Estado de la nación** (acceso directo desde el dock y 7 materias iniciales: *Visión general*, *Economía*, *Finanzas públicas*, *Empleo*, *Población*, *Sociedad* y *Seguridad y justicia*), reubicación de **Obras públicas** bajo **Territorio** (con resumen y enlace directo desde *Estado de la nación*), componentes gráficos propios compartidos (`NationVisuals.tsx`), compatibilidad de enlaces desde noticias y retirada de paneles exclusivos obsoletos. [Interfaz](interfaz.md#seccion-indicadores-y-graficos) · [Decisiones](decisiones.md#d-201)
- **Previsto a futuro (pendiente de motores propios):** incorporación gradual al registro `NATION_STATE_SUBJECTS` de materias hoy no simuladas con entidad propia (*Sanidad*, *Educación*, *Energía y medio ambiente*, *Infraestructuras y territorio*, *Defensa y política exterior*) y de los indicadores sociales territoriales pendientes (*Felicidad*, *Libertad*, *Arraigo nacional*, *Popularidad territorial*, *Estabilidad territorial*) sin mostrar pestañas vacías ni cifras ficticias.
- **Línea de trabajo posterior independiente — Armonización visual general:** extender progresivamente la claridad visual, la jerarquía tipográfica y el lenguaje panorámico de videojuego de estrategia consolidado en **Estado de la nación** al resto de ventanas de Mandate, en encargos específicos posteriores y sin mezclar esa reforma estética con cambios de simulación.

### Opinión pública, inquietudes ciudadanas y significado visual (D-204 a D-206)

- **Implementado:** ventana independiente **Sociedad → Opinión pública** (primera entrada del menú *Sociedad*, abierta también desde noticias y enlaces de asuntos), lista completa de las 83 inquietudes con buscador sin tildes ni mayúsculas, ordenación por preocupación o satisfacción, barras independientes, desgloses causales con significado semántico, bloque de **Colectivos relacionados** conciliado con el motor, sección inferior **Orientación ideológica de la población** en dos ejes con colores categóricos y evolución mensual plegable, y resúmenes compactos compartidos en **Estado de la nación** (*Visión general* y *Sociedad*) en lugar de duplicar la ventana completa. [Interfaz](interfaz.md#seccion-opinion-publica) · [Decisiones](decisiones.md#d-204)
- **Principio permanente e incorporación progresiva:** queda establecido el criterio de **significado visual semántico frente al signo matemático** ([D-205](decisiones.md#d-205)), con tokens `--semantic-*` centralizados y soporte en `ModifierRows`. Su aplicación al resto de ventanas preexistentes (ministerios, fichas de entidades y otros desgloses) se realizará de forma progresiva cuando se intervenga en ellas.

### Dinámica política y social (D-207 a D-209)

**Diseño aprobado pendiente de auditoría e implementación expresa.** Revisar recorrido efectivo de popularidad, picos, desgaste, recuperación y oportunidad electoral; estudiar acumulación de reacciones, memoria y conflictividad ante transformaciones estructurales. Coordinar con los indicadores sociales pendientes sin crear motores paralelos. No modifica la secuencia de patrimonio y negociación ni autoriza cambios de coeficientes. [Diseño](presidencia-y-sociedad.md#dinámica-política-y-social-pendiente) · [Revisiones](revisiones/README.md#rev-soc-001).

### Agenda presidencial de mano y notas semanales (D-210)

- **Implementado:** rediseño visual de `CalendarAgendaPanel` como agenda presidencial de mano en doble página vertical (cubierta petróleo oscuro, páginas color marfil con pliegue central, cinta marcapáginas burdeos, lunes–jueves a la izquierda, viernes–domingo y **Notas de la semana** a la derecha, retrato compacto real solo en reuniones y ficha contextual lateral); selección explícita entre **Reunión discreta** y **Reunión pública** en todos los flujos de nuevas reuniones (preservando el bloqueo a discreta en visitas penitenciarias y la visibilidad previa en reprogramaciones, contrapropuestas y convocatorias extraordinarias); y **Notas de la semana** con texto libre, aviso opcional integrado en el calendario común (`state.agenda`, `advanceCalendar`, `dueEventsToday`, `DueAgendaNotice` con **Abrir agenda**, **Marcar realizada** y **Posponer**), persistencia entre semanas y en guardado/carga. Sin cambios en las reglas de simulación. [Interfaz](interfaz.md#agenda-presidencial-de-mano) · [Decisiones](decisiones.md#d-210)

### Rediseño editorial de Noticias, carrusel de actualidad y principios de información (D-211 a D-213)

- **Implementado:** rediseño editorial de **Crónica Nacional y Mundial** (`NewsChroniclePanel`, aprobado por Jorge) y recuperación del **Carrusel de actualidad** superior (`TopHudBar`, barra editorial `#26353d` con etiqueta fija `ÚLTIMA HORA` `#934c43`, icono fijo del periódico, banderas originales `NationFlag`, fecha compacta de publicación `DD/mmm`, marcador `Sin confirmar` para rumores, desplazamiento horizontal continuo de derecha a izquierda con velocidad adaptada, pausa al situar el cursor/foco y acceso dual a portada o noticia concreta) compartiendo `state.newsFeed` y la navegación contextual sin duplicar lectores. Dentro del periódico se mantienen la cabecera editorial, la noticia destacada, las noticias secundarias en dos columnas, el bloque inferior cronológico **Resto de la actualidad**, los tres filtros exclusivos (`Todas`, `Nacional`, `Internacional`), retratos reales únicamente para protagonistas identificables (`resolveNewsProtagonist`), repercusiones diferenciadas con semántica [D-205](decisiones.md#d-205) y retorno automático a la misma noticia y posición de desplazamiento. Sin cambios en el motor de simulación ni generadores nuevos de rumores. [Interfaz](interfaz.md#crónica-nacional-y-mundial) · [Decisiones](decisiones.md#d-211)
- **Criterio futuro de evolución visual:** la agenda presidencial ([D-210](decisiones.md#d-210)) y **Crónica Nacional y Mundial** ([D-211](decisiones.md#d-211)) orientan la evolución progresiva de la identidad editorial e institucional contemporánea de Mandate en futuras intervenciones funcionales, sin iniciar ahora una homogeneización visual general de todas las ventanas ni alterar la prioridad de los sistemas jugables pendientes.

### Auditoría de código y mantenimiento técnico (sobre `7ad635a`)

- **Completada (pendiente de revisión y publicación por Jorge):** se ejecutó la auditoría segura sobre componentes React, módulos TypeScript, hojas CSS, navegación, recursos estáticos, dependencias y configuración de compilación tras los rediseños recientes (**Selector de capas**, **Estado de la nación**, **Opinión pública**, **Agenda presidencial**, **Crónica Nacional y Mundial** y **Carrusel superior de actualidad**). Se retiraron únicamente elementos sin uso confirmado (paneles obsoletos `PublicOpinion` y `ElectoratePanel` en `CivicWorkspace.tsx`, selectores y variables CSS huérfanos en 11 hojas, exportaciones/importaciones muertas y la dependencia no utilizada `motion`), se consolidó `semanticEffectTone` sobre `semanticModifierTone` (D-205) y se actualizó la prueba heredada `ministries.test.ts` (405/405 pruebas superadas, paridad bit a bit en simulaciones de 425 días, aislamiento intacto de Debug y verificación visual a `1920 × 1080` y `1366 × 768`). Los hallazgos arquitectónicos aplazados (Categoría C) quedan registrados en [REV-TEC-001](revisiones/README.md#rev-tec-001).
- **Continuidad posterior:** se conserva sin cambios el orden de prioridades de los sistemas jugables pendientes en la hoja de ruta, sin iniciar una reforma visual global.

### Rediseño visual y funcional de Mensajes privados (D-214 y D-215)

- **Implementado (intervención localizada completada):** rediseño de `PrivateInbox`, `PrivateMessageNotice` e `InitiativeDetails` bajo la dirección **Contemporánea editorial — opción C** ([D-214](decisiones.md#d-214): marco oscuro `#14161c`, banda `#24262c`, papel marfil `#f3efe6`, lista `#ebe6da`, pestañas **Todos** inicial, **Bandeja**, **Avisos importantes** e **Iniciativas** sobre `inboxMessages(state)` sin duplicación, aviso compacto con regla de prioridad vigente y contador circular granate, acceso a `PersonalityProfile` con preservación de contexto, redimensión exterior libre y divisor vertical ajustable guardados en sesión) y revisión final de acabado editorial y funcional ([D-215](decisiones.md#d-215): cabecera institucional y responsable clicable por `personId`, bloque de diagnóstico `#26353d` exclusivamente sobre datos reales, tarjetas de estimación preliminar derivadas de `evaluateConstruction`, cabeceras diferenciadas de resolución, trayectoria vertical visual, desplegables editoriales de propuesta original y evolución, retirada no destructiva de iniciativas terminadas mediante `hiddenFromInbox` preservando la memoria interna, y acabado de mensajes ordinarios, invitaciones y estados vacíos con adaptación `@container` en `1920 × 1080` y `1366 × 768`). Encapsulado localmente sin cambios en simulación, guardado ni otras ventanas; se mantienen intactas las prioridades de los sistemas jugables pendientes y no autoriza una reforma visual global. [Interfaz](interfaz.md#mensajes-privados-y-aviso-compacto) · [Decisiones](decisiones.md#d-215)

### Revisión integral de comunicación y experiencia jugable (REV-UI-002 · D-216)

- **Fases 1 y 1B implementadas y consolidadas (fundamentos comunes y Ministerio del Interior):** se consolidan el principio de separación entre mundo simulado e interfaz, la fuente única de verdad para `asylumAdminCapacity` y los pesos de Interior en el motor (`migration.ts`, `security.ts`; desde la Fase 2, los coeficientes se centralizan en `coefficients.ts`), el diccionario conceptual y formateadores españoles coherentes (`src/game/concepts.ts`), el componente visual reutilizable `FactorBreakdownCard`, la navegación contextual tipada (`ministry-budget`, `ministry-tab` con distinción informativo/actuable y `nation-subject` con desplazamiento y resaltado de subsecciones, sin ejecución automática) y el refinamiento lingüístico, narrativo y periodístico del **Ministerio del Interior** (*Delitos resueltos*, *Estado de emergencia*, *Solicitudes de asilo pendientes*, iniciativas naturales y prensa clara), conservando intactas las fórmulas, pesos, umbrales y partidas guardadas. [Decisiones](decisiones.md#d-216) · [REV-UI-002](revisiones/README.md#rev-ui-002)
- **Fase 2 publicada en `f4b2e9c`.** Revisión horizontal de informes, mensajes privados e iniciativas. La bandeja separa datos y prosa, conecta el destino exacto y recupera el contexto al volver. [Matriz de cobertura](revisiones/README.md#rev-ui-002-fase-2)
- **Fase 3 publicada en `81f2dc0`.** Armonización de Crónica Nacional y Mundial, continuidad por registros públicos, navegación contextual y teletipo. Conserva los circuitos de publicación y el guardado anterior. [Informe y matriz de prensa](revisiones/rev-ui-002-fase-3.md)
- **Fase 4 aprobada y publicada.** Consolidación del modelo ministerial, revisión de Hacienda, Interior y Justicia, auditoría de Transporte y corrección editorial. [Informe y matrices](revisiones/rev-ui-002-fase-4.md)
- **Fase 5 aprobada y publicada en `93c638b`.** Lectura de la evolución de Estado de la nación, explicaciones de Opinión pública y sus colectivos, fichas territoriales y accesos con retorno contextual. [Interfaz](interfaz.md#seccion-indicadores-y-graficos)
- **Fase 6 aprobada y publicada en `87fcb8a`.** Un solo PIB en la interfaz, nuevo panorama económico en Estado de la nación y revisión de fichas personales, patrimonio, procedimientos y retornos. [Conceptos económicos](interfaz.md#panorama-económico-y-conceptos-fundamentales) · [Ficha universal](personalidades.md#ficha-universal)
- **Fase 7 completada y validada sobre `87fcb8a`.** Integración de los recorridos y datos compartidos, corrección del retorno inmediato con Escape y regresión técnica completa. REV-UI-002 queda cerrado técnicamente; publicación autorizada por Jorge el 27/12/2026. [Cierre y comprobaciones](revisiones/README.md#rev-ui-002-fase-7).

### Evolución de encuentros, conversaciones y relaciones personales (D-217)

**Primera entrega publicada en `aad80a0`. Ajustes finales aprobados y publicados en `21474dc`.** D-217 integra citas de 30, 60 o 90 minutos, duración íntegra en el reloj, barra proporcional y cuatro familias de conversación. El vínculo con el titular vigente aporta hasta ±30 puntos en organizaciones y ±10 en partidos. Los votos siguen los factores políticos y los apoyos acordados. [Diseño y calibración](personalidades.md#d-217--evolución-de-encuentros-conversaciones-y-relaciones-personales)


### D-185 — El arte de negociar

**Implementación validada; publicación autorizada por Jorge el 28/12/2026.** Motor bilateral con tiempo único, disposición, contrapropuestas, compromisos recíprocos, dinero y bienes, liquidez de NPC, capital inicial de 100.000 USD, secretos conocidos y Debug. Conexión con Justicia, percepción de corrupción, prensa, apoyos y elecciones. La investigación avanzada, las convocatorias negociadoras autónomas y la diplomacia tienen sus propias etapas. [Alcance vigente](patrimonio-y-negociacion.md#d-185--el-arte-de-negociar) · [Entrega](handoff.md#entrega-de-d-185--el-arte-de-negociar)


### Vicepresidencia del Gobierno — delegación estratégica (futuro)

Desarrollo después de completar todos los ministerios. Cargo elegible por el jugador, prioridades transversales con beneficios perceptibles, representación y negociación delegadas, reutilizando atributos personales y motores comunes. No incorporar nuevas estadísticas ni adelantar su implementación. [Diseño y cuestiones abiertas](personalidades.md#vicepresidencia-del-gobierno-y-delegación-estratégica-futuro).

### Ministerio de Asuntos Exteriores y diplomacia (D-219)

D-219 conecta el servicio exterior con Hacienda, Construcción, la agenda y D-185. D-220 simplifica las órdenes, la gestión de personal y la consulta de obras y acuerdos. D-221 reúne la lectura bilateral, facilita la navegación a las fichas y la negociación desde Acuerdos internacionales, y añade los elogios públicos con eficacia decreciente. Los cambios locales quedan a revisión de Jorge. La futura ampliación institucional podrá reutilizar la pertenencia de escenario y los identificadores de tratados heredados. [Guía y evidencia](asuntos-exteriores.md)

### Negociaciones y consultas económicas (D-222 y D-223)

D-222 se publicó en `dc7db5f` con Producción y comercio y los contratos contextualizados. D-223 se publicó en `06f1ecb` con Sanciones, la comparación de contraofertas y la ficha compartida de acuerdos. Comercio exterior, Turismo, Inversión, Empresas y Desarrollo abren sus detalles e históricos desde Estado de la nación. [Decisión](decisiones.md#d-223) · [Interfaz](interfaz.md#consultas-económicas-de-estado-de-la-nación)

### Comprensión económica y asesoramiento (D-224)

D-224 se publicó en `8979b14` con un catálogo y una ficha común para las 112 actividades, la ordenación con valores comparables y los factores del desarrollo. Exteriores presenta los requisitos y resultados de las medidas y comparte las oportunidades con Consejo rápido y la bandeja. La revisión jugable corresponde a Jorge. Estado de la nación concentra la consulta, el futuro Ministerio de Economía concentrará sus instrumentos de intervención y Exteriores facilita el acceso a mercados y suministros. [Decisión](decisiones.md#d-224) · [Economía territorial](economia-territorial.md#ficha-de-actividad-y-desarrollo)

### Consolidación visual y preparación de Economía (D-225)

La entrega mejoró las lecturas regionales y empresariales, incorporó las cuentas de Exteriores y preparó el marco de Economía. El cierre de auditoría quedó aprobado y publicado en `a7c40b9`. [Decisión](decisiones.md#d-225) · [Auditoría](revisiones/README.md#cierre-auditoria-d225)

### Ministerio de Economía (D-226)

Jorge aprobó la primera versión funcional de Economía, publicada en `3782b95`. Completa el catálogo legislativo y presupuestario, las obras y los programas productivos. Cada instrumento se concilia con las cuentas existentes. La representación agregada del autoempleo permite apoyar su creación, modernización y continuidad. El detalle laboral, el equilibrio general de la economía y las reformas de otras carteras tienen sus propios encargos. [Guía](economia.md) · [Decisión](decisiones.md#d-226)

### Armonización ministerial (D-227)

La revisión local reúne las diecisiete carteras en el marco ministerial común con el Consejo del ministro. Economía incorpora las cuentas con gráficos, las tarjetas de Justicia y la presentación de los expedientes de obra para sus programas. Las actuaciones sobre empresas se consultan en Política económica y los balances se abren en Estado de la nación. La consolidación posterior fija las cuentas como primer bloque del Resumen y separa el orden visual del menú del orden interno de la simulación. La revisión visual ha sido aprobada por Jorge. [Interfaz](interfaz.md#patrón-ministerial-común) · [Decisión](decisiones.md#d-227)
