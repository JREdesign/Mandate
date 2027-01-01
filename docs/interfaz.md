# Interfaz y navegación

## Dirección artística de referencia

Los [cuatro pilares](principios-diseno.md#dirección-artística-y-funcional-cuatro-pilares) orientan una evolución contemporánea editorial, no describen todavía el tema implementado. La referencia Ratecountry inspira el contraste y la variedad cromática, no la copia de su interfaz ni de su identidad social.

Paleta exploratoria: tinta `#14161c`, grafito `#292c32`, marfil `#f3efe6`, superficie secundaria `#ebe6da`, lima `#c4e842` para interacción y selección, granate `#934c43` para notificaciones. Incorporar colores categóricos diferenciados (azul mineral, lavanda, terracota, mostaza, oliva y jade) donde ayuden a leer gráficos o distinguir contenidos. Los valores exactos son referencias de boceto, no tokens globales aprobados. Mantener las formas rectangulares de los controles de Mandate y separar acentos de interacción de colores semánticos D-205.

La primera aplicación localizada de esta dirección artística (**Contemporánea editorial — opción C**) corresponde a **Mensajes privados** ([D-214](decisiones.md#d-214)): marco oscuro `#14161c`, banda de pestañas `#24262c`, lectura sobre papel marfil `#f3efe6` y lista `#ebe6da`, conservando la estructura de dos columnas y el motor actual (`inboxMessages`). Incluye **Todos** como vista inicial conjunta sin duplicar registros junto a **Bandeja**, **Avisos importantes** e **Iniciativas**; aviso compacto *«Tienes mensajes pendientes»* que aplica la regla de prioridad vigente (**primer mensaje no leído con `priority === 'importante'`, y en su defecto primer mensaje no leído**, con icono de correo cuando no exista persona asociada), distintivo de organización y contador circular granate con el total de no leídos; acceso a la ficha universal desde el retrato o el nombre del remitente conservando el contexto; y redimensión exterior libre junto con divisor vertical ajustable guardados únicamente en sesión. Esta implementación está encapsulada en `src/components/privateInbox.css` y no autoriza un gestor global de ventanas ni un rediseño simultáneo del resto de la interfaz. Conservar agenda y periódico como objetos editoriales diferenciados.

## Identidad visual actual

La interfaz superpone paneles y controles sobre el mapa. El tema compartido está en `src/index.css` y las vistas de gestión, Presidencia, ministerios y ciudades tienen hojas específicas. Conserva la jerarquía, los estados de interacción y los patrones de las fichas al ampliar el juego. [Estilos globales](../src/index.css) · [Estilos de gestión](../src/components/civic.css) · [Estilos de Presidencia](../src/components/presidency.css)

| Elemento | Convención actual |
| --- | --- |
| Fondo y superficies | Fondo azul oscuro `#111820`, panel `#151d25` y superficie elevada `#1d2730`, con bordes `#3a454e`. |
| Texto y acento | Texto principal claro `#f1eee8`, secundario `#a7afb9` y acento dorado apagado `#b6a486`. El foco de teclado y los controles seleccionados reutilizan el acento. |
| Tipografía | DM Sans para la interfaz, Cinzel para la tipografía de presentación con clase `font-display` y Georgia en el estilo serif del proyecto. Las cifras alineadas usan IBM Plex Mono con números tabulares en `font-mono-num`. |
| Iconografía | Lucide en controles y menús. Parlamento tiene un símbolo de hemiciclo en el menú y un gráfico por escaños en su vista. Las capitales tienen un símbolo de ciudad distintivo. |
| Retratos y logotipos | `ContactPortrait` y `ContactCard` muestran retratos o una silueta. `AffiliationLogo` y `NationFlag` reutilizan los distintivos y sus datos básicos al pasar el ratón o enfocar el icono. |
| Banderas | Las banderas compactas ocupan un espacio apaisado sin marco. Las banderas destacadas y las enseñas con silueta propia se muestran completas. |
| Barras y tendencias | Barra de popularidad con factores y repercusiones en puntos porcentuales, preocupación con tendencia y satisfacción por asunto, distribución ideológica por tramos y desgloses de gasto en las carteras. |
| Teletipo y crónica | La franja bajo la barra superior anuncia las últimas noticias. La crónica permite filtrar el ámbito y ampliar el despacho, que enlaza a fichas relacionadas. |

[Composición de la interfaz](../src/App.tsx) · [Barra superior y teletipo](../src/components/TopHudBar.tsx) · [Crónica](../src/components/NewsChroniclePanel.tsx)

## Inicio de partida

La pantalla de inicio muestra el 1 de enero de 2027 como fecha fija para las partidas nuevas. **Continuar** muestra y recupera la fecha de la partida guardada. [Pantalla de inicio](../src/components/TitleOverlay.tsx)

## Ventanas y acceso a los detalles

Las ventanas de gestión reutilizan `useDraggableWindow` para moverse desde el encabezado con puntero o con las flechas cuando el encabezado tiene el foco. Los controles del mapa, botones de cierre y filtros deben seguir accesibles. `Explain` permite desplegar factores e información al consultar un indicador o una entidad. Las fichas de ministerios combinan titular, secciones y pestañas. Presidencia conserva el presidente arriba, el gabinete en rejilla y **Entorno cercano** más abajo, con familiares, amistades y el médico personal.

Las referencias a personas, organizaciones, empresas, actividades, partidos, leyes y países abren su ficha mediante identificadores. Usa Personalidades para elegir interlocutores y candidatos, incluso desde una vacante empresarial o un turno de agenda. La consulta del personaje del jugador muestra «Este es tu personaje actual» y carece de controles de cita.

Las nuevas empresas se identifican por su marca y un monograma de una a tres letras. La ayuda del distintivo muestra la denominación jurídica cuando consta, junto con la propiedad y la localidad. El mapa reserva el maletín blanco sobre morado a las empresas destacadas. [Identidades](personalidades.md#seccion-generacion-de-identidades)

Los avisos de mensajes privados están a la izquierda. La papelera se sitúa junto a cada mensaje. El aviso que pausa una partida por una reunión queda centrado y destaca la cita, la hora y la acción para iniciarla. [Presidencia y comunicaciones](presidencia-y-sociedad.md) · [Ventanas movibles](../src/components/useDraggableWindow.ts) · [Mensajes privados](#mensajes-privados-y-aviso-compacto)

**Estado → Presidencia → Compromisos** abre el registro de acuerdos pendientes y ofrece filtros de propuestas y resultados. Las fichas de personas y organizaciones muestran sus acuerdos y el mismo porcentaje de valoración que usa la reunión. **Avisos importantes** en la bandeja destaca informes urgentes y vencimientos. Los acontecimientos críticos aparecen en una ventana prioritaria con un enlace al contexto y se reconocen de uno en uno. [Compromisos](presidencia-y-sociedad.md#compromisos) · [Canales e interrupciones](presidencia-y-sociedad.md#canales-e-interrupciones)

### Mensajes privados y aviso compacto

**Mensajes privados** (`src/components/PrivateInbox.tsx`, `src/components/InitiativeDetails.tsx`, `src/components/privateInbox.css`, `src/game/privateInboxLayout.ts`, `src/game/initiativeEditorial.ts`) aplica la dirección **Contemporánea editorial — opción C** ([D-214](decisiones.md#d-214), completada en [D-215](decisiones.md#d-215)) encapsulada localmente, sin alterar tokens globales ni otras ventanas:

- **Aviso compacto (`PrivateMessageNotice`):** fondo `#14161c`, texto *«Tienes mensajes pendientes»*, retrato con distintivo real de organización (`ContactPortrait`) sin recuadros adicionales ni lima, y contador circular granate (`#934c43` / `#fff0df`) con el total de mensajes no leídos. Conserva la prioridad vigente: muestra el remitente del **primer mensaje no leído con `priority === 'importante'`** y, si no existe, del **primer mensaje no leído**; si carece de persona asociada muestra un icono de correo. Sin mensajes pendientes se reduce al botón compacto de correo.
- **Marco, pestañas y columnas:** cabecera `#14161c` con icono de correo directo sobre fondo oscuro (sin recuadro ni lima), banda de pestañas `#24262c` en orden **Todos** (vista inicial), **Bandeja**, **Avisos importantes** e **Iniciativas** (pestaña activa `#34382b`, texto `#d4eb85`, borde `#a8bd59`), columna izquierda `#ebe6da` con fila seleccionada `#e0e8c4` y borde izquierdo `#a4bf48`, punto granate para no leídos, campana para importantes, distintivo de estado capitalizado con indicador de prioridad alta en iniciativas y papelera de borrado/retirada, y hoja de lectura marfil `#f3efe6` con texto `#292b26` y metadatos `#777064`. Todos reutiliza `inboxMessages(state)` sin duplicar registros ni simular iniciativas como mensajes.
- **Iniciativas editoriales y representaciones visuales (`InitiativeDetails`, `initiativeEditorial.ts`):** cabecera institucional con icono temático real por cartera u objeto, titular protagonista sin prefijos redundantes y firma del responsable resuelta estrictamente por `personId` (retrato interactivo `PersonalityPortraitButton`, distintivo de organización y nombre clicable que abre `PersonalityProfile` conservando el contexto, o sello institucional sin inventar retratos). Cuando existen datos numéricos reales (`InitiativeFact[]`) se presenta un bloque de diagnóstico `#26353d` con indicadores fieles a su dominio (semicírculo 0–100 únicamente para porcentajes acotados permitidos, cifra protagonista con lectura compacta y valor exacto en formato español, barras proporcionales solo para pares comparables en la misma unidad e indicador segmentado `/5` de nivel operativo), más tarjetas de estimación preliminar (`mostaza #dfbc65` para inversión en `M USD` y `azul mineral #486c7c` para plazo en meses) calculadas directamente con `evaluateConstruction` cuando la acción es evaluable; las iniciativas sin cifras prescinden de gráficos artificiales. Las iniciativas terminadas destacan una cabecera de resolución neutra y diferenciada por estado (`Rechazada`, `Resuelta`, `Retirada`, `Caducada`) con su fecha real (`closedOn`) y motivo, junto con la línea temporal vertical **Trayectoria de la iniciativa** y los desplegables editoriales **Propuesta original** y **Evolución de la evaluación** (con líneas de evolución SVG reales solo cuando se repite una misma magnitud con igual unidad en varias fechas).
- **Retirada segura de iniciativas terminadas:** la pestaña **Iniciativas** muestra el botón de papelera únicamente en iniciativas terminadas (`resuelta`, `rechazada`, `retirada` o `caducada`) mediante `hiddenFromInbox` (`hideTerminalInitiative`), ocultándolas de la lista visible sin eliminarlas de `state.initiatives.entries`, sin alterar `recent`, `signals` ni las reglas de anti-duplicación, y sin permitir retirar iniciativas activas (`pendiente`, `en consideración`, `en ejecución`).
- **Mensajes ordinarios, invitaciones y estados vacíos:** la lectura de mensajes ordinarios refuerza la jerarquía del titular, el sello institucional cuando no hay persona asociada y la alineación de avisos importantes; las invitaciones de reunión se presentan como tarjeta editorial con fecha, turno, estado y aviso de no disponibilidad cuando corresponda; y los estados vacíos usan un encuadre editorial claro sobre papel marfil.
- **Acceso a ficha y conservación del contexto:** tanto el **retrato** como el **nombre del remitente o responsable** (`#486c7c`) abren la ficha universal (`PersonalityProfile`) sobre la bandeja; al cerrar la ficha (`×` o `Esc`) o al volver desde una referencia contextual (`EntityLinkedText` o chips inferiores), se conservan la pestaña activa, el elemento seleccionado, el desplazamiento de lista y lectura, la posición, el tamaño y el reparto de columnas.
- **Ergonomía de escritorio:** redimensión exterior libre desde bordes y esquinas (con tirador diagonal discreto en la esquina inferior derecha) compatible con `useDraggableWindow` y acotada al área útil de escritorio (`1920 × 1080` y `1366 × 768`, respetando el teletipo superior y la botonera inferior), divisor vertical arrastrable y accesible por teclado (`←`/`→`, `Inicio`/`Fin`, doble clic para restablecer), y adaptación fluida del lector mediante `@container` cuando se estrecha el panel derecho. El tamaño, la posición y la proporción de columnas se conservan durante la sesión activa y no alteran el esquema de guardado (`GameState`).

Una reunión presenta **Conversación**, **Negociaciones** y **Compromisos**. El retrato, las pestañas, la duración y el saldo permanecen accesibles mientras se lee o se prepara una actuación. El diálogo conserva la posición de lectura al cambiar de pestaña o consultar la ficha. Negociaciones presenta los términos en dos columnas y destaca los cambios de una contraoferta. La X vuelve a la partida y la cita sigue disponible hasta pulsar **Terminar reunión**. [Negociaciones](propuestas-y-negociacion.md#reunión-e-interfaz)

### Personas vinculadas a los ministerios

El titular de la cartera aparece en Resumen. Las personas con una función institucional propia, como las de Justicia, disponen de una rejilla con retrato, nombre, cargo y acceso a la ficha. Las carteras provisionales conservan sus filtros por sección. D-220 retira los retratos y las vacantes de las direcciones administrativas. [Decisión D-220](decisiones.md#d-220)

### Criterio de navegación

Primero, comprender. Después, decidir. Finalmente, profundizar si nos interesa. Presentar los datos principales y las acciones relevantes sin saturar la vista. Los iconos y enlaces pueden abrir ventanas independientes cuando el detalle tenga entidad propia (fichas de personajes y territorios, expedientes de leyes, préstamos, calendarios o informes), manteniendo un acceso reconocible y evitando cadenas innecesarias de ventanas.

Los desplegables siguen siendo adecuados para grupos, filtros y detalles breves cuando ahorren espacio o pasos. No abusar de ellos ni de los desplegables anidados; tampoco abusar de ventanas, pestañas o iconos. Elegir según contexto, legibilidad y frecuencia de consulta. La identidad debe ser la de un videojuego de estrategia, no la de un SaaS financiero. No obliga a sustituir los componentes existentes en bloque. [Principio permanente](principios-diseno.md#equilibrio-de-navegación-e-identidad-de-videojuego)

## Profundidad informativa

Presenta primero lo que el jugador necesita para situarse y actuar. Ante un cambio importante, debe poder identificar qué ocurre, sus causas principales, los territorios o colectivos afectados y las herramientas disponibles. Cuando haya una evaluación, muestra las consecuencias previsibles y las condiciones que pueden cambiar el resultado.

1. **Información inmediata.** La barra, el mapa, el teletipo y los avisos destacan los principales indicadores, tendencias y hechos que requieren atención.
2. **Información detallada.** Las fichas, explicaciones desplegables, tablas, informes, históricos, noticias y evaluaciones permiten consultar causas y desgloses. Enlaza las entidades y los datos de origen y muestra las perspectivas de los colectivos cuando aporten información para decidir.
3. **Simulación interna.** El motor gestiona fórmulas, ponderaciones, probabilidades y restricciones. Las vistas traducen los factores determinantes a un diagnóstico comprensible y ofrecen acceso voluntario al detalle que resulte útil.

Los informes de Jefatura de Gabinete y de los ministros, la prensa y las declaraciones de otros actores pueden explicar una misma situación desde perspectivas distintas. Distingue los hechos, las estimaciones y las valoraciones. La incertidumbre forma parte de decidir y se comunica junto con sus causas cuando sea posible. [Principios](principios-diseno.md#comprensibilidad-y-profundidad-accesible) · [Presidencia y sociedad](presidencia-y-sociedad.md#asesoramiento-y-lectura-electoral)

Las fichas muestran cifras, periodos y estimaciones útiles para la partida. Los enlaces a catálogos y las metodologías de obtención de datos se consultan en la documentación técnica. [Atlas y fuentes](mapa.md#datos-y-fuentes) · [Recursos y energía](recursos-energia-medioambiente.md)

Al señalar el porcentaje junto al retrato presidencial se ven el valor actual, el objetivo del cálculo diario y sus contribuciones en puntos porcentuales. Las fichas de personalidades y el panel de Opinión pública explican sus propios efectos de gestión sostenida. El detalle de cada contribución muestra el periodo y las magnitudes de la partida. Los avisos ministeriales y la crónica enlazan las carteras y los asuntos implicados. [Valoración de la gestión](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida)

## Navegación principal

Los seis menús se definen en `navigation.ts`. Las secciones de Estado y las carteras se identifican en `ministries.ts`. Amplía las vistas existentes cuando cubran la misma entidad o acción. Los nuevos menús principales requieren una decisión expresa.

| Menú | Secciones actuales |
| --- | --- |
| Estado | Constitución, Legislatura, Parlamento, Leyes, Presidencia, Partidos, Elecciones y Agenda. Los rótulos Legislatura y Parlamento conservan internamente `gobierno` y `parlamento`. |
| Ministerios | 17 carteras con subsecciones y pestañas de Legislación, Presupuesto, Construcción y Operaciones. |
| Sociedad | Opinión pública, Personalidades, Empresas, Asociaciones, Sindicatos, Religiones y Sectas. |
| Territorio | Regiones, Ciudades, Obras públicas y Recursos naturales. |
| Internacional | Países, Organizaciones internacionales y Conflictos. |
| Estado de la nación | Ventana panorámica directa desde el dock con pestañas por materias (*Visión general*, *Economía*, *Finanzas públicas*, *Empleo*, *Población*, *Sociedad* y *Seguridad y justicia*). |

El desarrollo económico se integra principalmente en las carteras, las fichas territoriales y los indicadores nacionales correspondientes. Las secciones visibles pueden estar en distintos estados de desarrollo. [Navegación](../src/game/navigation.ts) · [Definición de menús](../src/game/ministries.ts) · [Inventario de funcionalidades](roadmap.md)

## Depuración en compilaciones internas

El icono de insecto junto a Noticias abre y cierra **Debug** dentro de una campaña en la versión interna. La ventana movible agrupa actuaciones por categoría y permite buscarlas. Cada actuación muestra sus parámetros, las entidades vigentes y el resultado. La pestaña Diagnóstico mide y consulta los datos por petición. Durante los avances largos, el pie de la ventana indica el día alcanzado y permite cancelar. Tras una detención, los avisos y votaciones se atienden desde sus ventanas habituales. [Recorridos de prueba](debug.md)

## Constitución

**Estado → Constitución** abre una ventana móvil con el resumen institucional, las jefaturas enlazadas, las fechas de mandato y renovación, el marco económico, la potestad ordinaria y el procedimiento de reforma. **Texto vigente** ordena los 34 artículos en seis títulos plegables. Cada disposición explica su alcance e indica si su efecto es jurídico, requiere una transición o depende de un sistema pendiente.

**Preparar reforma** permite añadir o quitar varios artículos, comparar sus alternativas y elegir los datos asociados cuando lo exige una opción. Los conflictos llevan a los artículos que permiten corregir el conjunto. Antes de presentar se consultan el procedimiento vigente, el umbral, los apoyos estimados por grupo y la posible reacción social. La vía ejecutiva pide confirmación expresa.

**Tramitación e historial** muestra el expediente y sus fechas, el paso al pleno cuando corresponde y el resultado final. **Parlamento** reúne los expedientes en trámite junto a las leyes ordinarias. La negociación usa las citas con diputados, el pleno muestra votos y umbral y la crónica enlaza con la reforma o un artículo. Una competencia restringida deshabilita su trámite y la interfaz conserva accesibles los antecedentes. Las transiciones provisionales que requieren una decisión del jugador aparecen junto al resumen. [Constitución](constitucion.md#tramitación-mayorías-y-negociación)

**Estado → Partidos** indica qué organizaciones están legalizadas o prohibidas y si pueden concurrir a elecciones. El símbolo de prohibición se superpone al logotipo y ofrece explicación al pasar el cursor sobre él. Se usa el mismo distintivo en afiliaciones de retratos. **Elecciones** avisa si faltan candidaturas habilitadas y permite consultar los resultados anteriores. **Legislatura** muestra la jefatura vigente, los pactos y su fuerza parlamentaria después de la renovación.

Las evaluaciones de leyes y reformas parlamentarias muestran el intervalo de pérdida de popularidad antes de la presentación. El pleno, la crónica y el historial muestran la caída efectiva. La barra de popularidad enlaza con la noticia y la valoración en Presidencia enlaza con la ley o reforma. La flecha roja junto al retrato indica que una derrota ha reducido la confianza de esa personalidad. Su ficha explica el modificador. [Derrotas parlamentarias](constitucion.md#derrotas-parlamentarias)

## Mapa

El mapa ocupa el fondo de la campaña. El buscador, el zoom y el control de divisiones regionales permiten ajustar el contexto al consultar fichas. El clic cambia de país controlador a región de primer nivel según la escala. Las provincias se consultan en la ficha regional y aportan divisiones de control. [Comportamiento del atlas](mapa.md)

El botón **Capas** de la botonera inferior abre la ventana movible **Capas del mapa**, con cabecera y cierre, dos pestañas (**Mapas temáticos** y **Elementos**), buscador por nombre o categoría dentro de la pestaña activa, navegación lateral directa por categorías a la izquierda y lista de opciones a la derecha. La ventana mantiene dimensiones estables al cambiar de categoría y desplaza su contenido internamente, sin desplegables, favoritas ni filtros adicionales. **Mapas temáticos** usa selección exclusiva y botón inferior **Volver al político**; **Elementos** usa casillas múltiples con símbolos del mapa, conmutadores de grupo, **Ocultar todo** / **Mostrar todo** y **Restablecer**, de forma independiente al mapa temático activo. La leyenda temática inferior conserva intervalos, unidades, explicación contextual y lectura nacional vigente o de cierre. [Capas del mapa](mapa.md#capas-temáticas-y-de-instalaciones) · [D-199](decisiones.md#d-199)

En España, la ficha del mapa muestra población, PIB y desempleo del corte vigente. **Ver ficha completa de la región** abre **General** para esa región en **Territorio → Regiones**. **Infraestructuras** reúne las instalaciones y obras abiertas en grupos plegados inicialmente, tanto en el mapa como en el directorio, con enlaces a las fichas y expedientes correspondientes. [Economía territorial](economia-territorial.md) · [Construcción](construccion-infraestructuras.md)

Al evolucionar la simulación, el mapa deberá mostrar cambios de ciudades, desarrollo regional, actividad económica, recursos, infraestructuras y control territorial. La representación debe permitir leer cómo se ha transformado un territorio. [Visión](vision.md) · [Modelo de simulación](simulacion.md)

**Capas** comparte la botonera inferior y el estilo translúcido de los desplegables principales. **Mapa temático** organiza los indicadores por área. La leyenda del indicador activo aparece sobre **Repercusiones recientes** cuando hay avisos y sobre la ficha presidencial cuando la lista está vacía. Sigue visible al cerrar el selector. **Elementos del mapa** permite cambiar la visibilidad de todas las capas, de un grupo o de un tipo individual. Los símbolos de los elementos aparecen junto a sus casillas. Los marcadores de instalaciones aparecen al acercarse y una agrupación permite elegir un emplazamiento concreto. [Atlas y capas](mapa.md#capas-temáticas-y-de-instalaciones)

La capa **Ciudades** incluye las capitales provinciales españolas bajo control del jugador y su tamaño refleja la población municipal de referencia. Las ciudades tienen prioridad visual y de clic cuando coinciden con marcadores físicos. A 640× se pueden pulsar por separado las instalaciones que comparten coordenadas. Las referencias de superficie de las fichas territoriales de campaña se consultan en la documentación del atlas. [Atlas y fuentes](mapa.md)

## Recursos, energía y medio ambiente

Industria y Transporte incluyen proyectos y actuaciones de construcción y operación. En Transporte, cada modalidad estratégica abre una ventana movible. Al editar una vía queda disponible el mapa y aparece una barra con longitud, coste, plazo de referencia, nodos y validez. **Revisar trazado** lleva a la evaluación, y **Cancelar edición** o Esc recuperan el trazado previo. La selección de un emplazamiento devuelve al jugador a esa misma ventana después de elegir o cancelar. La botonera controla las capas de obras y de transporte. [Construcción](construccion-infraestructuras.md)

Los iconos cuadrados azul oscuro identifican aeropuertos con un avión y puertos con un ancla. Las autovías usan una calzada con mediana y la alta velocidad usa raíles con traviesas. Pulsar sobre un corredor o terminal abre una ficha movible del estilo de las instalaciones. Si coinciden varios trazados, el mapa permite elegir el que se quiere consultar.

**Indicadores → Obras públicas** muestra las obras nacionales y permite buscar o filtrar por cartera y estado. Desde cada fila se puede abrir el proyecto en su ministerio y consultar el despacho vigente en la crónica. Los artículos identifican al medio y muestran las reacciones de los colectivos cuando el reloj las resuelve. [Crónica y reacción social](construccion-infraestructuras.md#crónica-y-reacción-social)

Las recomendaciones aparecen en **Mensajes privados** y conservan su propio expediente en **Iniciativas**. Una comunicación puede abrir un balance, una ficha, una obra o una evaluación con el borrador precargado. La bandeja muestra remitente, cargo al emitir, fecha, hechos y seguimiento. Las noticias y la agenda siguen siendo los canales para futuras intervenciones públicas y reuniones vinculadas a expedientes. [Iniciativas](iniciativa-y-demandas.md)

| Ruta | Contenido |
| --- | --- |
| Industria → Energía y extracción | Balance de electricidad y combustibles, series mensuales y anuales, directorios de generación y extracción y materiales. Los directorios filtran por texto, tecnología, región y estado. |
| Territorio → Recursos naturales | Catálogo por categorías, abastecimiento, reservas, territorios productores y enlaces a yacimientos y explotaciones. |
| Regiones → Energía y recursos | Generación y consumo regionales, potenciales, reservas, instalaciones y evolución ambiental. |
| Medio ambiente → Indicadores ambientales | Total directo, atribución al uso eléctrico, intensidad, CO₂ biogénico, agua y comparaciones por sector, fuente y territorio. |
| Ciencia → Modernización | Puestos de cualificación alta, reparto en los cinco niveles y fichas de instalaciones. |

Las fichas indican la unidad, si el corte es una proyección o un periodo cerrado, y cuándo una ubicación o reserva es estimada. [Modelo físico y fuentes](recursos-energia-medioambiente.md)

## Fichas nacionales

**Internacional → Países** abre la consulta desde el directorio, los enlaces, la bandera nacional de la barra superior y el botón **Ver país** del mapa. En la ventana regional, la bandera del país abre esa misma ficha y aparece encima de la bandera de la región. La ficha nacional ordena la bandera grande y los datos de identidad, las regiones, el responsable ejecutivo y la situación nacional. Las regiones se pueden desplegar y localizar en el mapa. El titular enlaza su ficha personal y, cuando se trata de otra persona, permite abrir la agenda con el interlocutor seleccionado. Las cifras extranjeras usan agregados de campaña y conservan la consulta comercial. [Fase 8.1](fase-8.1.md#fichas-nacionales)

## Indicadores y unidades

**Comercio**, **Turismo** e **Inversión** muestran los datos cerrados del mes. Los gráficos identifican magnitud, periodo y serie, permiten consultar valores en texto y mantienen el detalle en las fichas. El periodo histórico afecta a la evolución. Las tarjetas y clasificaciones se refieren al último cierre. Las siete carteras económicas relacionadas consultan las mismas cuentas en **Mercados**. [Guía de indicadores](#seccion-indicadores-y-graficos)

**Indicadores → Economía** incluye tejido empresarial y cuentas públicas del último cierre. La ficha regional distingue las sedes de la presencia productiva. Sociedad ofrece una ficha compartida de empresa con General, Intervenciones y Evolución e historial. Las carteras con actividades asociadas incorporan la pestaña Empresas. [Empresas](empresas.md#interfaz-guardado-y-límites)

La barra superior muestra población y PIB a ritmo anual a partir de las cuentas territoriales. Tesorería, saldo y deuda proceden del libro de Hacienda. Con ancho suficiente incluye tecnología, estabilidad e inflación, junto a los controles de mapa, fecha, velocidad, agenda y noticias. Las fichas de Economía, Demografía, Empleo y Desarrollo consultan los mismos cortes que los seis ministerios con datos productivos o laborales. [Barra superior](../src/components/TopHudBar.tsx) · [Fichas de indicadores](../src/components/ReferenceWindow.tsx)

Usa los miles de millones USD del modelo donde corresponda y explicita la unidad y el periodo. La barra abrevia el PIB en `B` y la población en `M`. Las fichas pueden explicitar millones de habitantes, millones de dólares o USD por habitante. Algunas medidas usan euros, porcentajes o unidades propias. Distingue porcentajes, cambios en puntos porcentuales, índices sobre 100, stocks y producción por periodo. La estabilidad se imprime hoy con `%` en la barra y su tipo la define como índice de 0 a 100. La moneda y la presentación final de magnitudes siguen abiertas. [Tipos del modelo](../src/game/types.ts) · [Decisiones pendientes](decisiones.md)


### Lectura de cambios y decisiones

En **Indicadores → Economía**, los selectores de magnitud y sector permiten aislar una rama y ajustar la escala. Para comprobar si una rama crece y pierde peso al mismo tiempo, compara el VAB real anualizado y su porcentaje del total en el mismo periodo. Alta tecnología conserva una serie propia. Los cambios mensuales de empleo, precios y ventas al exterior se explican con el último cierre disponible. [Magnitudes y desglose](#seccion-indicadores-y-graficos)

El detalle de un producto separa oferta, consumo, insumos y orientación exportadora. La ficha de inversión conserva el motivo de un bloqueo o una salida cuando el motor lo registra. En las obras, el apartado territorial muestra trabajo, gasto, avance y límites del ritmo. Una interrupción sin ritmo fiable deja la fecha en suspenso. En los expedientes, la acción disponible procede de la evaluación vigente. El mensaje y la propuesta inicial conservan su fecha y contenido.

El retrato del jugador en la esquina inferior izquierda abre su ficha personal. **Estado → Presidencia** abre la sección de gobierno y también enlaza a la ficha desde el retrato y el saldo. **Resumen** mantiene la identidad y los datos políticos. **Finanzas** distingue recursos, obligaciones y movimientos. **Propiedades** permite consultar y filtrar el inventario y el mercado mediante cuatro categorías. **Trayectoria** utiliza mandatos y expedientes existentes. Las fichas ajenas muestran solo la posición económica cualitativa.

La ficha movible de un bien muestra sus características, ubicación y precio o valoración. Las compras y ventas tienen un paso de confirmación con la liquidez resultante. **Localizar en el mapa** activa la capa de propiedades, y el marcador abre el mismo detalle. Los tooltips explican valoraciones, precios, obligaciones y movimientos a partir de sus registros. [Patrimonio personal](patrimonio-y-negociacion.md)

## Hacienda y navegación financiera

Tesorería, saldo sobre PIB y deuda sobre PIB abren la cartera de Hacienda. La barra identifica el ejercicio heredado o el número de cierres de campaña usados para el saldo. Los valores monetarios compactos se expresan en miles de millones USD y las fichas detalladas en millones USD.

La ventana movible de Hacienda usa tres pestañas de igual ancho, con iconos y un marco dorado para la activa. El retrato abre la ficha de personaje y **Solicitar reunión** lleva a la agenda. **Consejo rápido** abre una ventana independiente con el ministro, los hechos destacados, sus posibles consecuencias y los accesos para actuar. La valoración general y los asuntos de atención proceden de la misma evaluación. [Bocetos de resumen](bocetos/hacienda-resumen.html) · [Consejo rápido](bocetos/hacienda-consejo-rapido.html)

**Resumen** muestra el Consejo del ministro, los cuatro indicadores y la evolución de las cuentas con ventanas de 6 meses, 12 meses y 5 años. La línea discontinua identifica la referencia heredada. Los anillos de ingresos y gastos permanecen visibles y usan el mismo periodo.

**Informe financiero completo** aparece al pie del Resumen. **Cuentas y previsión** destaca los ingresos, gastos y saldo esperados y reúne las obligaciones y los pagos relevantes. **Ingresos y recaudación** y **Desglose de gastos** comparten la disposición. Pulsar una porción o una fila de la leyenda selecciona el mismo concepto. Pulsar un mes actualiza el reparto y el periodo elegido. El cursor revela cifras, periodos y origen sin mover la selección. **Historial** reúne los hitos recientes y abre los expedientes desde sus títulos. [Consulta del informe](hacienda-publica.md#consulta-del-informe)

**Legislación** reúne los tributos vigentes, los disponibles para instaurar y las demás leyes de Hacienda. El nombre de cada medida abre un expediente movible. Incluye la situación al inicio de la partida, el valor vigente, los cambios y las fechas y recuentos de votación. Los impuestos también muestran su recaudación. Los botones a la derecha abren la edición o la propuesta en trámite.

**Financiación** presenta la deuda pendiente, el tipo medio, la confianza, el próximo pago y, si los hay, los atrasos. Las fichas de acreedor abren su representante, sus préstamos y la agenda. Los préstamos, el historial de pagos y el calendario se consultan en ventanas independientes. El icono de ajustes abre la financiación automática del Tesoro. [Consulta y negociación](hacienda-publica.md#consulta-y-negociación)

**Conversación → Financiación** en una reunión con un representante reúne las actuaciones de su competencia. Cada una tiene una ventana de oferta y un botón de confirmación. Indicadores → Finanzas públicas consulta el mismo libro. En Regiones, el gasto atribuido queda plegado junto a la ficha. [Hacienda](hacienda-publica.md)

El acceso a una ley se resuelve por su identificador. El catálogo centralizado previsto y los ministerios compartirán la ficha y las acciones de cada medida.

### Patrón ministerial común

Las diecisiete carteras comparten cabecera, retrato, valoración, pestañas y ventanas de consulta. La navegación emplea hasta cuatro pestañas por fila y conserva los accesos de cada cartera. Las de alcance provisional tienen también Resumen, con sus secciones, su previsión ordinaria y su historial.

**Consejo del ministro** aparece en Resumen inmediatamente después de la valoración. Incluye la recomendación destacada, su fundamento y un enlace directo cuando la consulta o la actuación está disponible. **Consultar Consejo rápido** abre los diagnósticos completos. Ante idénticos datos y condiciones, cualquier titular ofrece la misma asistencia. [Principio](principios-diseno.md#calidad-de-la-información-y-competencia-de-los-personajes)

Las carteras reutilizan las tarjetas, los anillos contables, las leyendas, los estados de expediente y las explicaciones aprobadas según los datos que tienen. Se aplican matices temáticos a los iconos y los énfasis. **Construcción** sitúa primero las infraestructuras estratégicas localizadas, luego las dotaciones agregadas y, al final, el seguimiento de las obras y operaciones. Las modalidades aparecen según la capacidad de cada cartera. [D-227](decisiones.md#d-227)

### Ministerio de Economía

**Ministerios → Economía** presenta las cuentas antes de la estructura productiva. Los anillos distinguen la previsión de apertura y los importes contabilizados. Las seis tarjetas de sectores usan el patrón de juzgados y prisiones de Justicia y abren actividades, empresas y regiones. **Estado de la nación** ofrece evolución, producción, comercio y tejido empresarial. Desde una ficha sectorial se abre el catálogo con su sector seleccionado y se puede volver al origen.

**Política económica** reúne financiación, exoneración y recargo en expedientes con la misma presentación que las obras. Desde allí se consulta también la herramienta de intervención de una empresa concreta y las alternativas por actividad y región. En Construcción, las seis infraestructuras estratégicas abren la selección de emplazamiento en el mapa y preceden a las nueve dotaciones de objetivo nacional o regional. [Guía](economia.md)

### Cartera de Transporte

**Ministerios → Transporte** usa la cabecera de Hacienda y presenta cuatro pestañas. **Resumen** reúne cuentas propias, evolución y previsión. **Legislación** usa la ficha compartida con controles numéricos o de opciones, hemiciclo, sociedad y expediente. **Presupuestos** abre una ficha movible por área con la escala común, controles de ajuste y coste anual. El importe aumenta en rojo y el ahorro se muestra en verde. La valoración del servicio utiliza sus propios colores y flechas.

**Construcción** alinea los cinco accesos estratégicos con icono, nombre e inventario nacional. Después de los objetivos agregados aparecen los expedientes, con estado, avance físico, coste aprobado, gasto ejecutado y calendario. **Operaciones de infraestructuras** figura en el seguimiento con los selectores y acciones del activo elegido. Suspender y cancelar se distinguen de reanudar. Las fichas nacionales y regionales muestran el inventario ordinario y sus cortes anuales. [Transporte](transporte.md)

### Evaluación de obras

Las ventanas de construcción agregada y estratégica comparten una banda de inversión con duración estimada, finalización prevista y plazo de referencia. Los controles de objetivo, emplazamiento o trazado aparecen antes de la evaluación. A continuación se consultan cuadrillas disponibles frente a necesarias, insumos de ejecución, capacidad para avanzar y costes recurrentes. Las conexiones y el reparto territorial aparecen cuando la actuación tiene esos datos. Los tooltips explican factores, periodos y unidades sin ampliar permanentemente el panel. [Patrón de construcción](construccion-infraestructuras.md#patrón-visual-de-evaluación)

### Cartera del Interior

La ventana ministerial común muestra hasta cuatro pestañas en una fila. Las pestañas siguientes ocupan filas de cuatro. Interior presenta **Resumen, Legislación, Presupuestos y Construcción** en una sola línea en las resoluciones de escritorio de referencia.

**Resumen** reúne los cuatro indicadores de cabecera (con tasa estimada junto a delitos registrados y objetivo legal junto a agentes en servicio), los asuntos de atención con acceso directo a su herramienta exacta, el **Panorama operativo del ministerio** (tres bloques con accesos rápidos a *Seguridad e investigación* —incluyendo **Delitos resueltos**—, *Inmigración y asilo* —**Solicitudes de asilo pendientes** y **Capacidad de tramitación**— y *Emergencias y despliegue*) y las cuentas. **Legislación** agrupa las disposiciones por ámbito con explicación introductoria, separa las reglas legales de inmigración/asilo frente a la capacidad de tramitación en Presupuestos mediante un aviso con acceso directo a **Policía migratoria**, y conserva **Estado de emergencia** y las órdenes de detención. **Presupuestos** usa el control segmentado común con descripciones orientadas al efecto real del servicio, resalta automáticamente la fila enfocada desde una iniciativa, noticia, compromiso o *Estado de la nación*, y muestra en el diálogo de ajuste un desglose visual de factores (`FactorBreakdownCard`) cuando la partida participa en capacidades compuestas (como la tramitación de asilo o las emergencias). **Construcción** abre el evaluador de objetivos agregados (explicando la complementariedad entre instalaciones, plantilla y financiación) y las fichas de seguimiento.

**Desglose visual de factores y navegación contextual tipada ([D-216](decisiones.md#d-216)):** siguiendo la separación entre mundo simulado e interfaz del videojuego, los ministros y periodistas comunican en prosa natural mientras el componente reutilizable `FactorBreakdownCard` (`src/components/FactorBreakdownCard.tsx`) muestra en el diagnóstico de iniciativas (`InitiativeDetails`) y en Presupuestos de qué depende cada capacidad (barra segmentada proporcional derivada directamente de los pesos del motor, leyenda interactiva, advertencia sobre pesos frente a cuotas presupuestarias y bloque visible **Dónde actuar**). `NewsReference` admite referencias directas a partidas presupuestarias (`ministry-budget`), pestañas ministeriales (`ministry-tab`, distinguiendo `resumen` como destino informativo frente a `presupuestos`, `legislacion` y `construccion` como destinos actuables) y materias o subsecciones de *Estado de la nación* (`nation-subject`, p. ej. `poblacion:inmigracion` con desplazamiento y resaltado automático). Los enlaces abren y destacan la herramienta exacta sin ejecutar cambios automáticamente, explican cuando una actuación no está disponible fuera del Gobierno, preservan borradores legislativos y devuelven al contexto de origen al cerrarse. [Interior](interior.md) · [Mapa](mapa.md) · [REV-UI-002](revisiones/README.md#rev-ui-002)

En Mensajes privados, los informes pueden mostrar cifras del momento en que se enviaron con una explicación al pasar el ratón. El cuerpo mantiene la voz del emisor. Una iniciativa separa la evaluación vigente de la comunicación original. **Marcar en consideración** registra esa decisión y los enlaces abren consultas, evaluaciones o controles de forma independiente. La bandeja vuelve al mensaje, filtro, tamaño y posición de lectura al cerrar el destino.

Los accesos pueden seleccionar el expediente legislativo presentado, el acuerdo dentro del registro de Presidencia, una cita concreta, el calendario de vencimientos, la partida ministerial o un producto de Comercio. En una consulta ejecutiva o territorial que el jugador no pueda modificar, el destino conserva la información disponible y muestra la razón de la restricción. [Fase 2](revisiones/README.md#rev-ui-002-fase-2)

Las asignaciones de Interior, Justicia y Transporte muestran **Ajustar** cuando el jugador puede modificarlas. Fuera de esa competencia ofrecen **Consultar**, con el nivel, el coste vigente y el motivo de la restricción.

### Controles comunes de Presupuestos y Legislación

La asignación muestra el coste de doce mensualidades a precios actuales. La consulta explica cuánto permite ejecutar la capacidad disponible y, si el libro lo conserva, cuánto se pagó el último mes. En el diálogo, el coste vigente, el propuesto y la diferencia se comparan con el mismo periodo. El pago efectivo y los cambios de servicio se comprueban en sus registros.

La escala de financiación aparece debajo del importe de cada asignación ajustable. Va de menor a mayor dotación con rojos, ámbar y verdes apagados. En **Ajustar**, la línea clara señala la dotación vigente y el marcador ancho sigue la propuesta. El tooltip expresa el nivel como porcentaje de la financiación ordinaria de la partida. Las carteras con un único ajuste muestran la escala junto a sus fondos de gestión.

El selector de régimen de una sola disposición muestra una opción por fila. **Vigente** identifica la disposición aplicada y esa opción queda seleccionada al abrir una propuesta. Al elegir otra, la ficha muestra la previsión y mantiene visible la marca de vigencia. Volver a la disposición vigente recupera el estado **Sin cambios**. [Decisión D-152](decisiones.md)

### Actuación territorial

Mapa, ficha regional y Presupuestos reutilizan una ficha común sin nuevo menú principal. El contexto preselecciona región o servicio. Se muestran prioridad vigente y controles de refuerzo; la previsión aparece al solicitarla, y los factores y regiones aportantes quedan en explicaciones contextuales. La misma evaluación de obras agregadas ofrece destino nacional o territorial. [Modelo y trazabilidad](mapa.md#seccion-gestion-territorial)

Desde una región y un servicio, **Construcción en la región** abre el presupuesto de obra con esa ubicación. Al cerrar la evaluación o aprobar la ampliación vuelven a verse la región, el servicio y el refuerzo en consulta. Los expedientes aprobados se siguen en **Construcción** de la cartera.

### Ficha legislativa del IVA

**Hacienda → Legislación → IVA general** abre una ventana independiente y movible al elegir **Modificar**, **Instaurar**, **Suprimir** o **En trámite**. Los enlaces al IVA abren la misma ficha. El tipo vigente precede al control de propuesta y a su lectura política y fiscal. El hemiciclo muestra un punto por escaño y el desglose señala la postura predominante de cada grupo. La mayoría simple se calcula sobre los síes y noes de la estimación. Los distintivos de Sociedad muestran las reacciones previstas de los colectivos con efectos específicos en la medida. Los grupos y colectivos enlazan con sus representantes.

El botón inferior usa el trámite que permite la Constitución. Al presentar el texto, la ficha muestra la fecha del pleno y permite ir a la votación o retirar la propuesta cuando corresponda. Durante el plazo de estabilidad muestra un aviso ámbar con la fecha exacta de disponibilidad. El valor propuesto y la estimación siguen siendo consultables. [Estabilidad legislativa](constitucion.md#estabilidad-legislativa)

Al pasar el cursor sobre un escaño de la estimación o del recuento definitivo, aparece un pequeño aviso con el grupo y el sentido de su voto. Se retira cuando el cursor sale del escaño. Las actas del pleno conservan el reparto que tuvo la votación.

Si el borrador coincide con el tipo vigente, la ficha muestra **Sin cambios** y conserva los escaños, los partidos y los colectivos en tonos neutros. La estimación queda en blanco y el botón de presentación se deshabilita. La ventana y sus secciones mantienen su espacio al editar el tipo.

**Consecuencias si se aprueba** resume las señales más relevantes de la comparación. El color indica si el efecto favorece, perjudica o introduce incertidumbre. La flecha indica su dirección, como una flecha verde hacia abajo al reducirse la presión sobre los precios. El aviso bajo el hemiciclo identifica por separado el riesgo de perder popularidad si el pleno rechaza el proyecto. [Derrotas parlamentarias](constitucion.md#derrotas-parlamentarias).

La misma composición se usa para los demás tributos y disposiciones. Cuando la medida puede afectar al gasto, la proyección muestra ese importe con semántica de gasto. El nombre del catálogo abre el expediente y **Expediente e historial** permite consultarlo desde una propuesta en preparación.

En un escritorio con poca altura, las consecuencias aparecen junto a la propuesta. En pantallas estrechas, la ficha apila las secciones y deja el botón de presentación fijo al pie.

## Justicia y expedientes individuales

Justicia aplica la botonera de D-151 con Resumen, Legislación, Presupuestos y Construcción en la primera fila. Casos judiciales y Personalidades encarceladas ocupan las dos primeras posiciones de la segunda fila. El retrato abre el expediente común con la fase, los hechos comunicados, la resolución y las actuaciones legalmente disponibles. Las causas resueltas se pueden desplegar y las visitas penitenciarias se agendan desde el expediente o la ficha de la persona.

Al archivar una causa pública relevante, la ficha personal y los enlaces vigentes de la crónica abren la resolución resumida en la ventana judicial. La propuesta de nombramiento ministerial muestra el posible debate y permite consultar sus factores mediante el tooltip común. [Memoria pública](justicia.md#seccion-justicia-casos-memoria-pública-y-nombramientos)

La crónica, la agenda, los mensajes, Interior y las fichas de personas enlazan al mismo expediente. Los avisos judiciales que detienen el reloj usan una ventana centrada con acceso directo a la causa. El final guarda y muestra su motivo con la trayectoria disponible. Los indicadores y la leyenda del mapa comparten los datos agregados de la cartera. [Casos judiciales](justicia.md#seccion-justicia-casos) · [Mapa](mapa.md)

La ficha de una condena a multa distingue la cuantía impuesta, el cobro efectivo y el pendiente dentro de la propia resolución. La cuenta personal del jugador enlaza sus multas al expediente correspondiente. [Liquidación y permisos](justicia.md#seccion-justicia-casos-liquidación-de-multas)

### Remuneración presidencial

En **Hacienda → Legislación → Retribuciones públicas**, el expediente de remuneración presidencial usa edición directa en USD anuales completos y botones de 1.000 USD. Muestra el sueldo vigente y el propuesto, las diferencias absoluta y relativa, el cambio de gasto anual y el equivalente mensual. El hemiciclo y las reacciones reutilizan el expediente común. El tooltip del sueldo vigente da su proporción con el salario medio y el efecto sostenido en Fiscalidad. Finanzas de la ficha del jugador abre el mismo expediente. [D-158 y calibración](hacienda-publica.md#remuneración-presidencial)

## Servicios de Inteligencia — diseño pendiente

Pestaña especializada de Defensa, manteniendo cuatro pestañas por fila. Legislación y financiación permanecen en sus pestañas comunes. Gestión de agentes especiales, formación, misiones e informes mediante fichas y registros compartidos; posición económica cualitativa y atributos ocultos en las fichas personales. [D-171 a D-174](inteligencia-y-poder-reservado.md).

## Crónica y consecuencias judiciales

En Noticias, comprueba los titulares por fecha y hora y abre las referencias hacia expediente, personalidad o empresa. La ficha de una noticia revelada distingue cuándo se conoció públicamente y, cuando consta, la fecha o periodo original. Las reacciones muestran el efecto aplicado, no una estimación previa; si un límite del indicador lo recorta se identifica la limitación. El desglose de popularidad permite consultar el efecto inicial y la huella que siga vigente.

## Estabilidad de ventanas y HUD personal

D-189 mantiene la anchura, la altura y la posición del marco entre secciones. El contenido se desplaza dentro y el marco se ajusta al escritorio. Cada ventana conserva sus propias dimensiones. En Presidencia y en una reunión, las pestañas siguen accesibles al desplazar la ficha. Hacienda, Transporte, Interior y Justicia conservan la cabecera y los indicadores de la cartera al cambiar de pestaña. [Especificación](bienestar-personal.md#2-d-189--ventanas-estables)

## Etapa 1B: bienestar y estabilidad de ventanas

Bajo Popularidad, Salud se distingue por corazón y barra verde, y Estrés por cerebro y barra naranja. Los porcentajes y tooltips muestran factores actuales y el cambio estimado. Ficha propia, Presidencia y HUD comparten lecturas. Las actividades de ocio y las consultas médicas se reservan en la agenda. La cuenta muestra los últimos 30 movimientos efectivos dentro del periodo contable de 24 meses. [Bienestar y retención](bienestar-personal.md#implementación-de-la-etapa-1b)

## Ficha de personalidad y reunión

El retrato permite abrir la ficha individual, también durante una cita. La cabecera conserva retrato, nombre, contexto y relación destacada al desplazarse por el contenido o cambiar de pestaña. Las características se muestran como barras con su valor conocido o un candado con estado neutro. Los controles principales usan botones con icono y el detalle se consulta en tooltips. La reunión conserva su posición y negociación mientras se consulta la ficha. [Personalidades](personalidades.md)

Las intervenciones del jugador quedan a la derecha y las respuestas a la izquierda. Se puede elegir lectura **Normal**, **Rápida** o **Instantánea**, o completar la intervención en curso con **Mostrar todo**. Quien tenga activada la preferencia del sistema para reducir el movimiento empieza en modo instantáneo. La flecha y su frase explican la evolución observada. Los términos cerrados y los enlaces a sus compromisos se muestran junto a la respuesta correspondiente. Al terminar aparecen la despedida y la valoración. **Leer conversación** en Agenda permite recuperarlas durante el periodo de retención de la cita.

El pie de la reunión activa muestra la fecha, la hora y la duración pactada, una barra de tiempo y **Terminar reunión**. El texto indica los minutos empleados y restantes. Los segmentos usan colores por familia de conversación o tipo de actuación y siguen su orden en el hilo. Al señalar o enfocar un tramo se consultan la actuación, su naturaleza y su coste. Las consultas son gratuitas y el tramo disponible se distingue del que ya se ha empleado. En guardados anteriores se identifica como estimado el tiempo empleado que carece de intervenciones detalladas.

Las valoraciones de organizaciones y partidos muestran «Relación personal con su líder» en su desglose cuando aporta o resta puntos. Los signos y colores siguen el criterio general de la interfaz. La ayuda identifica al titular cuya relación incide en el cálculo. [Valoración por entidad](presidencia-y-sociedad.md#una-valoración-por-entidad)

En Negociaciones, **Elegir elemento** y **Modificar elemento** agrupan las actuaciones existentes. Presupuestos y leyes pasan por su ministerio o ámbito. Los cargos se eligen directamente. Las partidas muestran el nombre de la cartera, el nivel numérico sobre 50 y la asignación anual. En las comparaciones de un acuerdo, el tooltip explica la diferencia entre el nivel fijado, el importe previsto y el pago que debe registrar Hacienda.

Las dos columnas de Negociaciones admiten varias condiciones por parte. Dinero personal permite indicar el importe entero en USD y acordar un pago inmediato o a plazo. Una contraoferta señala las condiciones añadidas, retiradas y modificadas. El primer envío o aceptación consume 18 minutos y deja un solo tramo en la barra. La disposición indica cuánto margen queda para insistir. La confirmación de los términos ilegales explica el hecho y permite cancelar antes de comunicarlo. Una oferta ilegal recibida admite rechazo y denuncia cuando la persona jugable fue su destinataria.

El retrato da acceso a **Secretos** en la ficha. Los documentos distinguen el hecho, cuándo se conoció y su publicación. Solo aparece lo que conoce la persona jugable y lo que se hizo público. **Ver compromiso** abre la obligación concreta dentro de la reunión. **Pagar ahora** abona una obligación personal pendiente después de mostrar su importe y pedir confirmación. Las declaraciones públicas se consultan en Crónica y las repercusiones en el indicador de popularidad.

**Ir a partida** abre Presupuestos sobre la vista de origen, desplaza la lista y destaca la fila antes de editar. **Abrir expediente** lleva al trámite concreto o a su resolución conservada. Al cerrar el destino se recupera la vista anterior. Los borradores legislativos se conservan durante la sesión por ley. Se descartan al presentar el texto y se revalidan cuando cambia la referencia legislativa. Las organizaciones presentan **Representante** y después **Compromisos**. [Actuaciones y acuerdos](propuestas-y-negociacion.md#claridad-y-acceso-a-las-actuaciones)

### Agenda presidencial de mano

La agenda presidencial (`CalendarAgendaPanel`, [D-210](decisiones.md#d-210)) se presenta como una agenda de mano abierta en doble página vertical proporcionada para escritorio (`1920 × 1080` y `1366 × 768`), con cubierta en azul petróleo oscuro (`#26353d`), canto de páginas, pliegue central sombreado, cinta marcapáginas burdeos y tipografía editorial de alto contraste. La página izquierda muestra `PRESIDENCIA`, el mes y año y los días de lunes a jueves; la página derecha muestra `SEMANA XX`, el intervalo semanal, viernes a domingo y el bloque **Notas de la semana** con desplazamiento interno. El día actual se destaca mediante una caja rellena en tono pergamino dorado con etiqueta `HOY`, y las esquinas inferiores izquierda y derecha de las páginas (integradas con los folios) permiten pasar una semana atrás o adelante al hacer clic, además de los controles de la barra superior.

Cada turno presidencial muestra su franja (`09:00` y `16:00`), la cita o actividad reservada o el acceso a reserva en turnos libres. Solo las reuniones muestran el retrato compacto real de la personalidad (`CharacterPortrait`) junto con su nombre, organización o afiliación y visibilidad; tanto pulsar su retrato como pulsar su nombre en el detalle de la cita abre su ficha personal común sin perder el contexto de la agenda. Las citas, reservas, actividades personales, avisos y notas se detallan y editan en una ficha contextual lateral junto a la agenda para mantener despejadas las páginas.

Las nuevas citas parten de **Reunión pública**, desde un turno libre, desde **Nueva cita** o desde una ficha personal. Puede elegirse **Reunión discreta** cuando proceda. El formulario permite reservar 30, 60 o 90 minutos. Las visitas penitenciarias mantienen su modalidad discreta y las reprogramaciones parten de la modalidad ya elegida. Al llegar la hora, el aviso de pausa muestra el retrato, el cargo vigente y, si procede, el país u organización del interlocutor. [D-220](decisiones.md#d-220)

**Notas de la semana** permite anotar recordatorios personales libres con día de aviso opcional dentro de la semana (o sin aviso), editar, marcar como realizadas, eliminar y mover notas pendientes a la semana siguiente (`+7` días). Cuando llega la fecha de un aviso personal, aparece mediante el aviso común de agenda (`DueAgendaNotice`) identificando su origen (`Agenda presidencial`), el texto completo de la nota y acciones directas para **Abrir agenda**, **Marcar realizada** o **Posponer** a una fecha futura.

### Crónica Nacional y Mundial

La información pública de partida se organiza en dos herramientas complementarias conectadas a `state.newsFeed` ([D-211](decisiones.md#d-211) a [D-213](decisiones.md#d-213)):

- **Carrusel de actualidad (`TopHudBar`):** situado inmediatamente debajo de la barra superior del HUD (`34 px` de altura, respetando avisos de agenda, plenos, agenda presidencial y ventanas superpuestas), acompaña al jugador durante la partida con la misma línea editorial: fondo azul petróleo (`#26353d`), etiqueta fija izquierda **ÚLTIMA HORA** en granate apagado (`#934c43` sobre texto `#fff0df`), titulares en marfil (`#f4eedf`), fechas compactas (`DD/mmm`, p. ej. `02/mar`) y separadores discretos en pergamino (`#b6a486`), bordes `#56636a` e icono fijo del periódico a la derecha. Muestra los últimos cinco despachos reales en desplazamiento horizontal continuo de derecha a izquierda a velocidad constante proporcional a la longitud de los titulares, con pausa automática al situar el cursor o el foco sobre la zona de titulares y reanudación al retirarlo. Cada entrada presenta la bandera real (`NationFlag`), la fecha de publicación (`DD/mmm`, con fecha completa en tooltip), la anotación explícita **Sin confirmar** cuando `certainty === 'rumor'` y el titular; ante ausencia de despachos muestra el estado neutro *«Sin nuevos despachos informativos»*. Pulsar **ÚLTIMA HORA**, el fondo, los espacios, los separadores o el icono del periódico abre la portada de la crónica; pulsar un titular concreto abre directamente su lectura ampliada dentro de la misma ventana.
- **Crónica Nacional y Mundial (`NewsChroniclePanel`):** adopta una estética editorial contemporánea coherente con la agenda presidencial ([D-210](decisiones.md#d-210)): marco exterior en azul petróleo oscuro (`#26353d`), canto de papel, superficie de lectura en papel marfil cálido (`#f4eedf`), tipografía serif para titulares y cuerpo, y sans-serif sobria para fechas, etiquetas y metadatos. Junto con la agenda presidencial de mano, *Estado de la nación* y *Opinión pública*, constituye una referencia visual de la línea editorial e institucional contemporánea de Mandate para escritorio (`1920 × 1080` y `1366 × 768`).

La portada del periódico incluye cabecera de edición con `Servicio de información` y fecha real de campaña, título centrado con filete doble y exclusivamente tres filtros de ámbito con conteo discreto: **Todas**, **Nacional** e **Internacional**. El contenido se organiza sin duplicados a partir de `state.newsFeed` en tres niveles que se adaptan dinámicamente al volumen real disponible:

- **Noticia destacada:** prioriza el acontecimiento reciente con `priority === 'alta'` o, en su defecto, la noticia más reciente del ámbito activo.
- **Noticias secundarias:** hasta dos noticias en cuadrícula editorial de dos columnas (o a ancho completo si solo existe una).
- **Resto de la actualidad:** bloque cronológico compacto con fecha, hora, bandera, ámbito, titular y resumen breve del resto de despachos registrados.

Toda noticia muestra la bandera real del país correspondiente (`NationFlag`) y solo presenta el retrato real de personalidad (`CharacterPortrait`) cuando la noticia gira inequívocamente alrededor de un protagonista personal identificable; nunca se rellena con retratos genéricos ni con el del presidente si no corresponde. Cuando una noticia tiene `certainty === 'rumor'`, se advierte explícitamente tanto en el carrusel como en la portada, **Resto de la actualidad** y la vista completa, sin revelar si el rumor es cierto ni anticipar efectos ocultos.

Al pulsar cualquier noticia (desde la crónica o directamente desde el carrusel) se abre su lectura completa dentro del mismo marco editorial con el botón **← Volver a la crónica**, que restaura exactamente el filtro activo y la posición de desplazamiento. La vista completa muestra titular, entradilla, desarrollo, fecha de publicación y periodo o fecha del hecho cuando consta, **Repercusiones registradas** separadas visualmente del relato con la polaridad semántica de [D-205](decisiones.md#d-205) adaptada al contraste sobre papel marfil, **Información relacionada** y **Noticias relacionadas**. Todas las entidades reconocibles (países, personalidades, leyes, artículos constitucionales, obras públicas, empresas, partidos, organizaciones, regiones, asuntos de opinión pública, expedientes judiciales y noticias relacionadas) enlazan directamente a su destino contextual mediante el motor común (`EntityLinkedText` y `newsReferenceDestination`). Al abrir una ficha o ventana desde una noticia, la crónica conserva su estado sin perder la lectura ni los borradores legislativos activos y vuelve automáticamente a la misma noticia al cerrar el destino consultado.

La Fase 3 estabiliza las dimensiones del marco entre la portada y los artículos. La entradilla puede dar paso a párrafos y cifras destacadas con su procedencia al señalar el dato. La lectura distingue **Antecedentes** del mismo expediente o elemento y **Continuación** cuando un despacho posterior enlaza expresamente con el anterior. Al volver se recuperan también la posición de lectura y el enlace seleccionado. Una referencia de prensa abre una consulta. Si la ventana de destino admite actuación, sus propios controles aplican la competencia y muestran la causa de la restricción. Los informes que citan publicaciones pueden abrirlas y recuperar su selección al cerrar Crónica. Un despacho histórico conserva su texto aunque haya caducado un destino. [Fase 3](revisiones/rev-ui-002-fase-3.md)

---

<a name="seccion-indicadores-y-graficos"></a>
<a name="seccion-indicadores-y-graficos-indicadores-y-gráficos"></a>
# Estado de la nación, indicadores y gráficos

El antiguo menú **Indicadores** de 14 ventanas independientes queda sustituido por una única ventana panorámica **Estado de la nación** ([D-201](decisiones.md#d-201) a [D-203](decisiones.md#d-203)), accesible en un solo clic desde el dock inferior. La ventana nacional de **Obras públicas** se traslada al menú **Territorio** (conservando el panel existente y un resumen con acceso directo desde *Estado de la nación*).

### Organización y niveles de consulta

**Estado de la nación** usa pestañas superiores sobre un registro extensible (`NATION_STATE_SUBJECTS`) con siete materias iniciales:

1. **Visión general:** lectura panorámica inmediata (economía, finanzas públicas, empleo, población, sociedad, seguridad y justicia, y resumen con acceso a obras públicas).
2. **Economía:** panorama de producción, precios, empleo y cuentas del Estado, con estructura productiva por sector y distribución territorial del PIB. Integra *Comercio exterior*, *Turismo*, *Inversión*, *Empresas* y *Desarrollo*.
3. **Finanzas públicas:** selector de periodo (*Último mes*, *Este año*, *Último año cerrado*, *Últimos doce meses*), barras comparadas de ingresos y gastos con distinción visual de déficit/superávit, relación explicativa «Por cada 100 USD…», gráfico circular interactivo de gasto por ministerio, evolución real distinguiendo cierres de campaña y referencia heredada 2026, y cuenta detallada desplegable.
4. **Empleo:** separación explícita entre población activa y población en edad laboral, ocupación sectorial, disponibilidad frente a vacantes por cualificación en escala común y diferencias territoriales.
5. **Población:** población total, distribución real por grandes grupos de edad disponibles (sin inventar pirámides por sexo), diagrama de flujo demográfico (*Nacimientos* e *Inmigración* → *Crecimiento neto* → *Fallecimientos* y *Emigración*), integración de inmigración y situación administrativa, evolución real y tabla regional.
6. **Sociedad:** *Popularidad* con desglose del valor vigente, *Estabilidad* con enlace directo al mapa temático, *Corrupción percibida* y un **resumen compacto de Opinión pública** con las seis inquietudes principales. *Visión general* destaca tres asuntos y permite abrir cada uno directamente.
7. **Seguridad y justicia:** presenta la delincuencia estimada y la registrada, la cobertura y confianza policial, la respuesta ante emergencias, la carga judicial y las plazas penitenciarias físicas y operativas. La ocupación usa las plazas físicas como denominador. Las capas temáticas y partidas concretas de Interior y Justicia se abren desde sus respectivos datos.

Cada materia se estructura en tres niveles progresivos: **comprender** (cifra principal y visualización directa), **explorar** (composición, evolución real y desglose regional/subvistas) e **investigar** (tablas desplegables con cifras exactas y trazabilidad mediante tooltips). El lenguaje visual panorámico sigue `estado-nacion-referencia.html` (cabecera con bandera y fecha, pestañas sobrias, paleta oscura con acentos en oro envejecido, desplazamiento interno y marco estable adaptado a `1920 × 1080` y `1366 × 768`). La armonización visual general del resto de ventanas de Mandate queda reservada como una línea de trabajo posterior independiente.

El **Panorama nacional** identifica las cifras iniciales de la campaña. Con dos balances mensuales consecutivos, describe el cambio de la producción a precios comparables y la evolución del paro. Los gráficos identifican el periodo al señalar cada dato o recorrerlos con el teclado. Los enlaces del gasto abren la cartera seleccionada en el informe de Hacienda.

### Panorama económico y conceptos fundamentales

Mandate presenta al jugador una única magnitud monetaria denominada **PIB**. El crecimiento económico comunica la evolución de la producción descontando las variaciones de precios. El motor conserva internamente las magnitudes económicas necesarias para garantizar el rigor de la simulación. Las tasas distinguen las comparaciones de un mes a otro, las interanuales y las expresadas a ritmo anual a partir de un intervalo más corto. [D-218](decisiones.md#d-218)

En **Estado de la nación → Economía**, el panorama reúne los principales indicadores y abre **Finanzas públicas** desde las cuentas del Estado. La tesorería y la deuda corresponden al día actual. Los ingresos, gastos y saldo abarcan hasta doce balances mensuales cerrados, con la referencia heredada identificada al empezar. Las ayudas de cada cifra explican su procedencia y periodo. La previsión usa las hipótesis vigentes de Hacienda.

| Concepto | Qué mide |
| --- | --- |
| Tesorería | Dinero del que dispone hoy el Estado para afrontar sus pagos. La caja incorpora cobros y pagos, incluidos los movimientos de financiación. |
| Ingresos públicos | Recursos que obtiene el Estado mediante impuestos, cotizaciones y otras fuentes de ingresos públicos. Los préstamos se registran como financiación. |
| Gastos públicos | Recursos destinados a servicios, prestaciones, salarios, inversiones, intereses y otras obligaciones. Devolver el principal de un préstamo reduce la deuda. |
| Déficit o superávit | Diferencia entre ingresos y gastos del periodo. Hay déficit si se gasta más de lo que se ingresa y superávit si se ingresa más de lo que se gasta. |
| Deuda pública | Dinero que el Estado aún debe devolver a sus acreedores. |
| PIB | Valor de los bienes y servicios finales producidos en el periodo, a sus precios. |
| Crecimiento económico | Cuánto aumenta o disminuye la producción al descontar el efecto de los cambios de precios. |
| Inflación | Evolución de los precios de los bienes y servicios que consumen los hogares. |
| Desempleo | Porcentaje de la población activa que no tiene empleo. |
| PIB por habitante | PIB dividido entre la población. Indica cuánto se produce por persona, con independencia del salario o patrimonio de cada hogar. |

La deuda sobre PIB compara el saldo pendiente con el PIB a ritmo anual. El déficit o superávit sobre PIB usa el saldo del periodo identificado y su PIB de referencia. Los conceptos compartidos están en [`src/game/concepts.ts`](../src/game/concepts.ts).

<a name="seccion-opinion-publica"></a>
### Opinión pública (**Sociedad → Opinión pública**) y significado visual semántico

**Opinión pública** es la primera entrada del menú **Sociedad** y se abre como ventana independiente movible con marco estable adaptado a `1920 × 1080` y `1366 × 768` ([D-204](decisiones.md#d-204) a [D-206](decisiones.md#d-206)). Los enlaces a asuntos sociales desde noticias y desde los resúmenes de **Estado de la nación** abren directamente esta ventana enfocada en el asunto seleccionado:

- **Columna izquierda (inquietudes ciudadanas):** lista desplazable de todos los asuntos reales de la partida (83 asuntos) con buscador insensible a tildes y mayúsculas, ordenación por *Mayor preocupación* o *Menor satisfacción*, icono representativo por ámbito y dos barras independientes sobre escala 0–100 (preocupación en tono rojo apagado con flecha de tendencia semántica y satisfacción en tono verde apagado).
- **Columna derecha (asunto seleccionado):** preocupación y satisfacción con sus respectivos factores y referencias. **Colectivos relacionados** muestra las organizaciones con interés superior a `0,2`, su alcance, valoración, movilización y contribución al malestar. Cada colectivo y su representante disponible abren su ficha correspondiente. El aporte agregado coincide con *Malestar de los grupos afectados* y explica la parte de los colectivos fuera de la lista y el redondeo cuando corresponda.
- **Bloque inferior (orientación ideológica de la población):** ambos ejes reales de la simulación (**Eje económico** y **Eje social**) presentados con colores categóricos propios distintos del rojo/verde semántico, medias actuales, aclaración explícita frente a la popularidad del Gobierno y la intención de voto, y tabla plegable de evolución mensual disponible.
- **Convención cromática semántica:** los valores, tendencias y factores se colorean por su significado favorable (`--semantic-favorable`), desfavorable (`--semantic-unfavorable`) o neutro (`--semantic-neutral`) —nunca por el signo aritmético en bruto— manteniendo siempre los signos `+` / `−`, flechas y valores de referencia neutros sin signo. [Principio permanente](principios-diseno.md#significado-visual-semántico-frente-al-signo-matemático)

### Consulta regional y retorno contextual

La ficha regional compara la tasa de desempleo local con la del país para el mismo mes e identifica la actividad de mayor peso por valor añadido. **Servicios y cuentas** reúne el gasto regional reconocido por Hacienda, los servicios de Interior y Justicia y las capas temáticas que tienen datos para el territorio. La consulta abre el diálogo común de actuación con la región ya seleccionada. Las competencias vigentes del jugador determinan los controles disponibles. [Modelo territorial](mapa.md#seccion-gestion-territorial)

La ficha compacta mantiene el país sobre la región, los indicadores y el inventario plegable. En la ampliada, **General** destaca el PIB nominal y compara desempleo con una escala común. **Economía** usa el color de cada sector para relacionar su participación en el valor añadido con la tabla. **Empleo** muestra cómo se reparte la población activa. **Evolución** añade una serie mensual cuando hay varios balances y conserva las tablas completas. **Energía y recursos** distingue la potencia instalada de la generación y el consumo de electricidad del mes. [D-225](decisiones.md#d-225)

Los enlaces de Estado de la nación, Sociedad y Territorio mantienen abierta la consulta de origen en segundo plano. Al cerrar el destino se recuperan la materia, la selección, los filtros, el desplazamiento y el foco. En el mapa, **Volver a la consulta** recupera esa misma vista. Las fichas superpuestas y las carteras siguen usando sus controles habituales.

<a name="seccion-indicadores-y-graficos-lectura-de-las-secciones"></a>
## Lectura de las secciones y materias integradas

| Sección | Evolución | Consulta del último cierre o dato disponible |
| --- | --- | --- |
| [Comercio](comercio-y-economia-mundial.md) | Exportaciones, importaciones, saldo y crecimiento del resto del mundo ponderado por PIB | Bienes y servicios, cobertura, envíos interiores, aranceles, compradores, proveedores, sectores, productos, precios, exposición y acuerdos |
| [Turismo](comercio-y-economia-mundial.md#seccion-turismo) | Viajes de residentes, llegadas internacionales y gasto de ambos grupos en destino | Noches, estancia, plazas, ocupación, regiones por visitas, gasto y saturación, procedencias y destinos exteriores |
| [Inversión](comercio-y-economia-mundial.md#seccion-inversion-extranjera) | Ejecución por financiación pública, privada nacional y exterior, entradas y repatriaciones | Origen de fondos, actividad, sector y región, proyectos, empleo y enlaces a empresas |
| Economía | PIB a ritmo anual, crecimiento económico, inflación y evolución de las seis ramas por magnitud | Composición del VAB y cifras de la economía territorial |
| Demografía | Población y movimientos migratorios | Menores, personas en edad laboral y mayores |
| Empleo | Paro y ocupación | Puestos por sector y personas ocupadas por cualificación |
| Desarrollo | Índice nacional | Comparación de índices regionales |
| Corrupción | Índice de percepción | Ficha y antecedentes disponibles |
| Opinión pública | Popularidad y media de satisfacción de los temas sociales | Asuntos, valoraciones y evolución política disponibles. La popularidad mide la valoración actual del Gobierno |
| Obras públicas | Gasto ejecutado, proyectos en curso y finalizados | Listado nacional y enlaces a los proyectos |
| Seguridad ciudadana | Delitos registrados e incidencia estimada por 100.000 habitantes al año, con series mensuales y anuales | Categorías, esclarecimiento, agentes, percepción, confianza, emergencias, consumo problemático estimado y consulta regional |
| Inmigración | Entradas, salidas, saldo y población extranjera | Flujos regulares e irregulares estimados, solicitudes de asilo y cambios de estatus dentro del mismo total de residentes |

La clasificación distingue agricultura, industria convencional, alta tecnología, comercio y servicios, energía y construcción. El peso de cada sector es su VAB real dividido por la suma de los VAB reales. El PIB incluye además los impuestos netos del modelo. La cobertura comercial es el cociente entre ventas y compras al exterior. Si no hay importaciones se indica expresamente. Cada variación compara dos cierres consecutivos antes de redondear.

<a name="seccion-indicadores-y-graficos-fechas-magnitudes-y-agregación"></a>
## Fechas, magnitudes y agregación

El cierre del **1 de febrero de 2027** recoge los flujos de enero. El primero de enero de cada año recoge los de diciembre y cierra el ejercicio anterior. Las tarjetas y clasificaciones siguen mostrando el último mes aunque se cambie el periodo del gráfico. La primera observación permite leer un valor. Las líneas aparecen a partir de dos puntos.

- **Último año** muestra hasta doce cierres mensuales. Tras el duodécimo aparece el histórico mensual disponible, limitado a 24 observaciones para las nuevas series.
- **Últimos cinco**, **diez** y **veinte años** aparecen cuando se han registrado esos ejercicios. La opción de todos los ejercicios disponibles pasa a **Últimos treinta años** al completar la ventana. El ejercicio en curso se consulta en la vista mensual. Los periodos ausentes quedan fuera del gráfico. [Conservación de históricos](fase-8.1.md#conservación-de-históricos).
- Se suman los flujos del ejercicio, incluidos viajes, noches, gasto, comercio, aranceles, migración e inversión. El empleo, las tasas, el PIB anualizado, la popularidad, la satisfacción, los índices y la cartera de obras conservan el valor de cierre. El saldo se calcula con los flujos del mismo periodo.
- Las tarjetas en **M USD** expresan millones de dólares. Las líneas monetarias están en miles de millones de USD. En productos físicos se conservan cantidades y precios en EUR por unidad. Los índices sin unidad indican la base o escala. Las cantidades en pantalla se redondean después del cálculo.
- La financiación nacional suma la parte pública y la privada de origen nacional. La aportación exterior se reconoce al aplicarse a la inversión. El importe recibido ya está incluido en la ejecución. El presupuesto de una implantación y las repatriaciones se consultan aparte.

<a name="seccion-indicadores-y-graficos-rutas-y-decisiones"></a>
## Rutas y decisiones

En **Indicadores → Comercio** se puede seleccionar un sector, acotar por producto, consultar cada socio y presentar o cancelar medidas con sus condiciones. Los riesgos combinan déficit, concentración y dependencia. La sustitución activa también eleva la alerta. La clasificación de riesgo es orientativa. El panel de turismo ordena visitas, gasto, ocupación y saturación por separado. En inversión, el interés privado permanece identificado como tal. La apertura se distingue del anuncio y del gasto ya desembolsado.

| Cartera en la pestaña Mercados | Datos y acciones compartidos |
| --- | --- |
| Economía | Comercio, turismo e inversión |
| Exteriores | Acuerdos, abastecimiento y restricciones |
| Hacienda | Caja, ingresos, gastos, impuestos, crédito, acreedores y acuerdos arancelarios |
| Industria, Agricultura y Ciencia | Intercambios, proveedores e inversión del sector correspondiente |
| Transporte | Accesibilidad y flujos interiores |

La ficha regional identifica la especialización principal, los envíos y destinos, recepción, acceso, turismo, implantación de empresas e inversión. La de un país extranjero muestra niveles agregados, crecimiento, capacidad, comercio bilateral, acuerdos y acontecimientos. Se puede llegar a esas fichas desde las comparaciones enlazadas y las noticias. Una iniciativa explica el riesgo detectado con los datos que la originaron. Los ajustes políticos se consultan en los canales de [repercusiones](acontecimientos.md). La consulta de un gráfico carece de efectos sobre el reloj, las cuentas o la opinión.

**Justicia.** Eficacia, espera estimada, confianza y carga judicial. La consulta penitenciaria añade población, plazas físicas, ocupación y flujos. El corte mensual y el ejercicio anual proceden de la cartera, con resultados regionales y los mismos umbrales que utiliza el mapa. [Justicia](justicia.md#cartera-e-indicadores)

<a name="seccion-indicadores-y-graficos-comparación-sectorial-y-explicación-del-cambio"></a>
## Comparación sectorial y explicación del cambio

En **Economía** se pueden ver los seis sectores juntos o aislar uno, incluida alta tecnología. Se elige entre peso en el VAB real, VAB real anualizado, empleo, inversión ejecutada, exportaciones e importaciones. El empleo es un nivel en miles de personas. El VAB se expresa a precios constantes. Los tres flujos monetarios se suman en USD corrientes del periodo. Una subida de ventas nominales puede incorporar inflación. Los periodos sin desglose se omiten.

[Las diferencias mensuales](../src/game/exchange/explanations.ts) utilizan dos observaciones. El cambio del número de parados equivale a la variación de activos menos la de ocupados. Se muestran también las vacantes. En Comercio aparecen las tres ramas con mayor variación absoluta de exportaciones, respetando el signo. En Economía se distinguen las presiones calculadas sobre la inflación antes de aplicar límites. Son aportaciones del modelo y diferencias contables. Por sí solas no identifican la causa política de un cambio.

En **Comercio**, al abrir un producto con cuenta de oferta y demanda, se comparan consumo, necesidades intermedias, producción y compras a precios base. La orientación expresa la proporción que se intenta colocar fuera. Los importes finalmente intercambiados dependen de compradores, oferta, precios y rutas. [Cuenta comercial](comercio-y-economia-mundial.md)

<a name="seccion-indicadores-y-graficos-implementación-y-límites"></a>
## Implementación y límites

[IndicatorCharts.tsx](../src/components/IndicatorCharts.tsx) comparte tarjetas, barras, evolución y selector. Las líneas SVG utilizan etiquetas, distintos trazos y colores, una marca de lectura al mover el puntero y una tabla desplegable **Consultar valores** accesible con teclado. La escala se ajusta al rango visible y señala el cero si hay valores positivos y negativos. Las barras expresan magnitud relativa al máximo de su grupo y ofrecen los valores en texto. Se pueden desplegar las filas restantes.

[ExchangePanels.tsx](../src/components/ExchangePanels.tsx) y [TradePanel.tsx](../src/components/TradePanel.tsx) consultan el estado guardado. [history.ts](../src/game/exchange/history.ts) mantiene los cierres de mercado, opinión, corrupción y obras. La [economía territorial](economia-territorial.md) conserva las series de producción, desarrollo, demografía y empleo. Los gráficos no mantienen otra copia persistente ni requieren servicios en línea o dependencias nuevas.

Las partidas antiguas que admiten carga comienzan a registrar las series nuevas al siguiente cierre. Un primer año incompleto solo acumula los meses observados. Las distribuciones regionales y los socios muestran el detalle disponible en el último mes. Para una pirámide por sexo y edad se necesitarían cohortes más detalladas. Quedan pendientes el historial completo por socio, la intención de voto y la revisión artística general. [Resultados, pruebas de navegador y rendimiento](fase-7.1.md)

<a name="seccion-indicadores-y-graficos-finanzas-públicas"></a>
## Finanzas públicas

El Resumen de Exteriores muestra los gastos imputados por Hacienda, los pagos y la parte de ellos destinada a obras. El detalle abre la distribución, los compromisos y la serie de cierres. El encabezado de cuentas de Justicia usa la misma jerarquía y señala el periodo de los importes. [Financiación del servicio exterior](hacienda-publica.md#financiación-del-servicio-exterior)

En Hacienda, los puntos muestran flujos del periodo y distinguen los cierres de campaña de las referencias heredadas. La selección de un mes se refleja en el gráfico, el reparto circular y el selector de periodo. Los huecos en la serie representan cierres ausentes. Los tooltips usan el mismo importe y denominador que la consulta y dan más precisión que las etiquetas de la leyenda. El redondeo por límites acumulados conserva el 100 % y el reparto queda vacío sin movimientos. El selector de ministerio se usa en Financiación y el de ejercicio conserva el acceso a los agregados históricos. [Cuentas públicas](hacienda-publica.md#consulta-del-informe)

## Asuntos Exteriores

La cartera usa las cuatro secciones comunes, con Diplomacia, Acuerdos internacionales y el anuncio de Organizaciones internacionales. Los colores de vínculo se comparten entre mapa, selección del ministerio y fichas nacionales. Desde estas fichas se puede abrir la actuación enfocada en el país, el expediente de un acuerdo o la agenda de su gobernante. El mismo expediente muestra condiciones y liquidaciones desde un enlace de Crónica o una reunión. [Guía de Exteriores](asuntos-exteriores.md)

La orden diplomática se prepara en un único selector junto al país. Los buscadores de destino flotan sobre el contenido y mantienen la selección hasta confirmar. Cada ficha de diplomático abre su ventana de gestión, y **Consultar candidatos** abre el proceso de selección. **Construcción** muestra dos bloques de inventario y abre el coste, el plazo y la aprobación al elegir una actuación. [D-220](decisiones.md#d-220)

El bloque bilateral destaca la relación sobre 100 y reúne las sedes, la previsión mensual, la orden rápida y las consultas del país. Las banderas y los nombres abren la ficha nacional y permiten retomar el mismo punto de Exteriores al cerrarla. **Negociar un acuerdo** lleva del país a la agenda de su gobernante y abre **Negociaciones** al acudir. **Medios del Servicio Exterior** presenta la plantilla, la financiación efectiva y el último balance ordinario mediante cifras, una barra de ocupación y ayudas contextuales. [D-221](decisiones.md#d-221)

Las entradas de **Diplomacia** y **Acuerdo comercial** abren composiciones de actuaciones y contratos que conservan las dos columnas de la negociación común. Una alianza no disponible conserva su botón y una ayuda accesible con ratón o teclado. Al preparar un contrato se consulta el balance del producto junto a las condiciones y se puede abrir su ficha y volver al borrador. **Producción y comercio** se abre desde Estado de la nación y Exteriores. [D-222](decisiones.md#d-222)

### Consultas económicas de Estado de la nación

Comercio exterior, Turismo, Inversión, Empresas y Desarrollo comparten la tipografía, las cifras destacadas, los colores y los accesos contextuales de Producción y comercio. Las pantallas identifican el mes del balance y el periodo de comparación. Las series históricas, los desgloses territoriales y las cuentas completas se abren en sus propias ventanas. Al seguir un enlace a una ficha se puede volver a la consulta original. [D-223](decisiones.md#d-223)

El acceso **Actividades económicas** forma parte de **Producción y comercio**. Su buscador y filtros quedan en el catálogo al abrir una ficha. La misma ventana de actividad se abre desde producción nacional, productos, regiones, empresas y referencias informativas. Sus accesos enlazan las empresas de esa actividad, los mercados correspondientes y las regiones productoras. El catálogo conserva la selección al regresar. Desarrollo ofrece una lectura breve y **Ver factores del desarrollo** para abrir los componentes en su propia ventana. La ficha territorial ofrece el mismo acceso para su región. [D-224](decisiones.md#d-224)

En Exteriores, **Consejo rápido** abre un diálogo con recomendaciones y acceso a preparar una negociación. La consulta de un producto o país permite volver al consejo o mensaje. **Sanciones** presenta la exposición del último balance, el requisito concreto aplicable y el resultado de la tramitación. El inventario propio conserva las medidas en vigor y pendientes. [Guía de Exteriores](asuntos-exteriores.md#sanciones-y-asesoramiento)

Comercio exterior usa banderas y barras para mostrar compras y ventas por socio. Turismo presenta el origen de las llegadas y la distribución de las estancias. Inversión muestra cómo se financia y dónde se ejecuta. Empresas reúne altas, bajas y distribución por actividad. Desarrollo combina los índices existentes con comparaciones territoriales y productivas.
### Jerarquía ministerial universal

Todas las carteras utilizan `MinisterialWindow` como marco común. La cabecera presenta el ministerio y su titular, seguida de la valoración, el Consejo del ministro y la botonera. En Resumen, las cuentas constituyen siempre el primer bloque, seguidas de los indicadores y contenidos propios de la cartera. Los indicadores especializados no se muestran antes de las pestañas. Las pestañas comunes conservan el orden Resumen, Legislación, Presupuestos y Construcción, y las especializadas se añaden después cuando existen capacidades reales.

La construcción mantiene el orden de infraestructuras estratégicas localizadas, dotaciones agregadas y seguimiento de actuaciones. La personalidad temática se expresa mediante iconografía y matices moderados sobre los componentes compartidos, no mediante ventanas paralelas.

El menú ministerial usa una ordenación de presentación independiente del orden interno de la simulación. Durante esta intervención comienza por Hacienda, Economía, Justicia, Interior, Asuntos Exteriores y Transportes. El resto conserva su orden relativo anterior.

