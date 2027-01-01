# Atlas territorial

El atlas conserva las regiones de primer nivel de `public/world-regions-10m.topo.json`. `public/world-provinces-10m.json` vincula cada provincia a su región mediante un identificador estable. El mapa carga la geometría de `public/provinces/` por país al acercarse. Las fronteras provinciales y las divisiones internas de los microestados usan un trazo discontinuo fino. En vista general se selecciona el país que controla el territorio. A partir de 4,5×, el mapa selecciona y etiqueta las regiones de primer nivel. Los nombres y superficies de las provincias se consultan en **Territorio → Regiones**.

## Control territorial

`LoadedWorldAtlas.territorialUnits` enumera las unidades que pueden cambiar de control. Si una región tiene provincias, cada provincia es una unidad independiente. En microestados y regiones sin una capa provincial compatible, la división existente es la unidad mínima. El umbral cartográfico para los microestados es de 3.000 km².

`setTerritorialController` aplica los cambios por identificador de unidad. Las partidas anteriores conservan sus cambios de control regional, que las provincias heredan hasta registrar un cambio propio. La ficha de una región muestra el reparto cuando sus provincias tienen distintas administraciones. La [economía territorial](economia-territorial.md) utiliza los identificadores de las 19 regiones españolas. El registro de control sirve al mapa y a la consulta territorial. La incorporación administrativa y económica de territorios queda para su propia fase. [Modelo de simulación](simulacion.md)

## Identidad territorial y consulta

Al pasar el cursor se ve el país o la región según el zoom. En vista regional aparecen arriba la bandera y el nombre del país del atlas, y debajo la bandera y el nombre de la región. Si el controlador difiere, se indica en otra línea. El clic abre la ventana contextual, que mantiene el mismo orden de banderas. La bandera nacional y el botón **Ver país** llevan a **Internacional → Países**. La ficha nacional enlaza las regiones al mapa. La ficha regional permite consultar el reparto territorial y el país controlador.

Las banderas nacionales se buscan mediante el código de país en `public/flags/<continente>/<país>.svg`. Las regionales usan `public/flags/<continente>/regiones/<país>/<id-de-región>.svg` con las mayúsculas del atlas. `NationFlag` y `RegionFlag` cargan el archivo cuando se muestra y conservan sus proporciones. Se mantiene la preferencia por una bandera personalizada válida. Para regiones sin recurso se usa un distintivo neutro. [Cobertura y procedencia](fase-8.1.md#biblioteca-de-banderas)

El acceso a la red estratégica se representa con la escala de 0 a 100 del cálculo de Transporte. El desempleo abre la comparación con el dato nacional del mismo balance y explica la diferencia en puntos porcentuales. Los grupos del inventario permanecen plegados al abrir la ficha y enlazan las instalaciones y obras por sus identificadores. [Consulta regional](interfaz.md#consulta-regional-y-retorno-contextual)

## Capitales y ciudades

Durante la partida, el mapa representa las capitales y sedes registradas con el icono de ciudad. Para las demás ciudades, la visibilidad depende de qué país controla su unidad territorial. Al acercarse aparecen las ciudades pequeñas y se deshacen las agrupaciones de iconos cercanos.

El catálogo español incluye las **50 capitales provinciales**, además de Ceuta, Melilla y las otras localidades registradas. El tamaño de una capital provincial se calcula con su población municipal de referencia. Los umbrales visuales son pequeña por debajo de 100.000 habitantes, mediana desde 100.000 y grande desde 300.000. La ficha muestra la población de referencia de 2025, que procede del padrón. El vínculo provincial se resuelve por código INE. Las coordenadas usan el anuario, los puntos ya registrados para Santander y Santa Cruz de Tenerife y la plaza de María Pita para A Coruña. [Padrón de 2025](https://boe.es/diario_boe/txt.php?id=BOE-A-2025-25362) · [Anuario astronómico, pp. 161–163](https://www.ign.es/web/resources/acercaDe/libDigPub/Anuario2027.pdf#page=161) · [Praza de María Pita](https://ograncamino.gal/wp-content/uploads/2026/04/OGC26-Mediabook-1.pdf#page=15)

`src/game/capitalLocations.ts` relaciona las coordenadas de las capitales y sedes con los identificadores del atlas y los nombres del escenario. Las coordenadas se obtuvieron de Natural Earth y GeoNames, con referencias específicas para King Edward Point y Nicosia Norte. Las Islas Heard y McDonald y el glaciar de Siachen quedan fuera del catálogo de capitales urbanas. [Natural Earth 1:10m](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/) · [Dominio público](https://www.naturalearthdata.com/about/terms-of-use/) · [GeoNames](https://www.geonames.org/export) · [British Antarctic Survey](https://psddb.nerc-bas.ac.uk/data/access/info.php?bc=1%2C1%2C4&cat=site&class=58&id=39&menu=4&type=Skiymet&year=2016) · [Wikidata](https://www.wikidata.org/wiki/Q14208315)

## Capas temáticas y de instalaciones

Economía reúne en Elementos los complejos estratégicos junto a las empresas destacadas. Cada complejo terminado conserva sus coordenadas y abre su expediente y funcionamiento. Las dotaciones agregadas se consultan por objetivo e inventario regional. [Instalaciones económicas](economia.md#instalaciones)

El botón **Capas** de la botonera inferior abre la ventana movible **Capas del mapa**, organizada en dos pestañas independientes (**Mapas temáticos** y **Elementos**), un buscador por nombre o categoría dentro de la pestaña activa (sin distinguir mayúsculas ni tildes) y navegación lateral directa por categorías, sin desplegables ni filtros adicionales. Las categorías muestran solo las pertinentes para cada pestaña y se alinean con los ministerios responsables cuando procede. [D-199](decisiones.md#d-199) · [Registro común](../src/game/mapLayers.ts)

**Mapas temáticos** usa selección exclusiva y permite volver al **Mapa político** en cualquier momento. Incluye **General** (Mapa político), **Sociedad** (**Estabilidad**), **Interior** (Criminalidad registrada y Cobertura policial efectiva) y **Justicia** (Eficacia judicial y Ocupación penitenciaria). Con un indicador activo, la leyenda aparece sobre la barra inferior e indica el valor nacional, el periodo (corte cerrado o dato vigente), su unidad y los intervalos absolutos de cada color. Al pasar el cursor sobre la cifra se consulta su origen. En indicadores regionales el gris indica datos ausentes en una jurisdicción del país jugable, las regiones con jurisdicción dividida conservan la representación política y las provincias mantienen sus divisiones. **Estabilidad** representa los valores nacionales vigentes de `nations[id].stability` en todos los países del mapa sin alterar su cálculo ni atribuir valores nacionales a regiones como si fueran datos regionales; en zoom regional el cursor señala explícitamente el dato nacional y el modelo queda preparado para incorporar desglose regional real en fases futuras. Los otros cuatro indicadores previstos de **Sociedad** (**Felicidad**, **Libertad**, **Arraigo nacional** y **Popularidad**) quedan registrados como pendientes en el catálogo común sin exponer mapas ficticios. [D-200](decisiones.md#d-200) · [Interior](interior.md#consulta-territorial-y-acuerdos)

**Elementos** permite activar varios elementos superpuestos de forma simultánea e independiente del mapa temático activo, con activación o desactivación por grupo, ocultación general (**Ocultar todo** / **Mostrar todo**) y **Restablecer** a la configuración predeterminada. Reúne las categorías **General** (Divisiones territoriales, Capitales y Ciudades), **Economía** (Empresas destacadas), **Transporte** (Autovías, Alta velocidad, Puertos, Aeropuertos y Obras en curso), **Energía y recursos** (subgrupos Generación eléctrica, Gran industria y Recursos naturales) y **Patrimonio personal** (Propiedades personales). Cada entrada conserva el símbolo y color de su familia. El botón de divisiones de la barra superior comparte el ajuste de divisiones territoriales. Las capitales con tamaño registrado usan el icono del tamaño de su ciudad, como Madrid, Barcelona y Valencia en la categoría grande.

La capa **Empresas destacadas** usa un maletín blanco sobre fondo morado por sede. Cada marcador se centra en las coordenadas de la sede, se puede superponer con otros símbolos y abre la ficha empresarial compartida. [Empresas](empresas.md#interfaz-guardado-y-límites)

**Patrimonio personal → Propiedades personales** activa los bienes adquiridos por el jugador. Comienza oculta y también se puede activar desde **Localizar en el mapa**. Los marcadores de inmueble, automóvil, embarcación y aeronave usan las coordenadas persistentes de ubicación. Si coinciden, el marcador agrupado permite elegir un bien. Cada elección abre el mismo detalle que el inventario. [Propiedades](patrimonio-y-negociacion.md#4-mercado-procedimental-de-propiedades)

Las ciudades se dibujan por delante de los marcadores de instalaciones y yacimientos. En las zonas de solapamiento, el clic selecciona la ciudad.

| Grupo | Entidades | Marcador |
| --- | --- | --- |
| Generación eléctrica | Nucleares, térmicas, eólicas, solares, hidráulicas y otras centrales. | Cuadrado amarillo. |
| Gran industria | Minas, canteras, salinas, pozos de petróleo y gas y refinerías. | Cuadrado naranja. |
| Recursos naturales | Yacimientos sin explotación localizada. | Triángulo invertido marrón claro de 32 px. |

La explotación localizada representa su yacimiento en el mapa. El yacimiento conserva su propia ficha y el enlace para situarlo centra la explotación. Las instalaciones aparecen desde 3,8× y los yacimientos desde 5,2×. Al máximo de 640×, los marcadores próximos se colocan en posiciones separadas en pantalla, incluso si comparten coordenadas, como las dos instalaciones de Viura. Las agrupaciones de niveles anteriores abren una lista de emplazamientos. Los grupos económicos sin localización se consultan en los directorios. [Capas y agrupación](../src/game/resources/mapLayers.ts) · [Inventario](recursos-energia-medioambiente.md)

Para futuras capas se reserva el cuadrado morado para industria de alta tecnología, el pentágono verde para instalaciones militares y el cuadrado verde claro para parques, reservas y otros espacios naturales.

Las capas de Transporte y obras muestran corredores estratégicos, terminales y proyectos activos. Las autovías tienen calzada de borde cálido y mediana discontinua. La alta velocidad lleva raíles claros con traviesas. Las obras tienen trazo dorado discontinuo. Los puertos se representan con ancla en cuadrado azul oscuro y los aeropuertos con avión en el mismo estilo. El contorno de selección y los marcadores conservan su tamaño en pantalla. Cuando se solapan con ciudades u otras instalaciones, se pueden desplazar en pantalla con una línea al emplazamiento. El clic sobre líneas coincidentes ofrece elegir el corredor.

En edición continua se pueden colocar vértices mientras se mueve o acerca el mapa. El ajuste a ciudades, instalaciones y enlaces de una vía se muestra con un marcador de acceso. El siguiente tramo emplea una línea provisional y señala cruces inválidos. Las nuevas infraestructuras guardan coordenadas geográficas, referencias a los nodos funcionales y unidades atravesadas. Los vértices geométricos dan forma al trazado. El atlas provincial permite comprobar el recorrido a escala estratégica. [Transporte y construcción](construccion-infraestructuras.md)

Las futuras capas temáticas usarán colores o intensidades en regiones. El diseño prevé combinar una lectura temática de desarrollo, PIB, empleo, demografía, emisiones o presión ambiental con los iconos físicos que estén activos. Las familias pendientes incluyen **Economía**, **Demografía y empleo**, **Medio ambiente**, **Infraestructuras y servicios** y **Defensa**. La comparación del mismo territorio entre fechas queda pendiente junto a esas vistas.

Los depósitos descubiertos en campaña se integran en la capa de yacimientos con ubicación aproximada. La empresa que estudia instalarse conserva una ficha sin marcador. Al abrir y alcanzar relevancia muestra el mismo maletín blanco sobre morado en su sede local. El origen se consulta en la ficha. Las rutas comerciales se consultan desde las regiones y los indicadores. [Implantación](comercio-y-economia-mundial.md#seccion-inversion-extranjera) · [Acontecimientos](acontecimientos.md)

La selección de una región bajo control ofrece **Actuación territorial** sin sumar una capa permanente al mapa. Preselecciona la región agregada incluso al partir de una provincia y orienta el servicio si se consulta una capa temática de Justicia o Seguridad. No atribuye indicadores regionales a provincias. [Expediente común](#seccion-gestion-territorial)

## Datos y fuentes

- Las 50 provincias españolas usan límites del IGN e identificadores basados en sus códigos INE. Ceuta y Melilla conservan sus identificadores. [Capa de provincias del IGN](https://services1.arcgis.com/nCKYwcSONQTkPA4K/ArcGIS/rest/services/Prov/FeatureServer) · [Metadatos y licencia](https://www.arcgis.com/home/item.html?id=503ef1cb832f4e8bb4be7fc024ad9aa2)
- Las demás subdivisiones proceden de geoBoundaries gbOpen. Se usa ADM2 donde encaja con las regiones del atlas. Alemania e Italia usan ADM3, publicado por el BKG y el ISTAT, respectivamente. `public/province-atlas-sources.json` registra la procedencia y licencia por país. [geoBoundaries](https://www.geoboundaries.org/api) · [Alemania ADM3](https://www.geoboundaries.org/api/current/gbOpen/DEU/ADM3/) · [Italia ADM3](https://www.geoboundaries.org/api/current/gbOpen/ITA/ADM3/)
- La ficha de cada comunidad y ciudad autónoma española usa el área publicada por el IGN. Su población se obtiene de la simulación cuando hay campaña con perfil económico. La cifra de referencia del atlas corresponde al 1 de enero de 2025. En las demás fichas se estima la superficie a partir de la geometría. El juego conserva km² internamente y presenta m² en la interfaz. [España en cifras 2026](https://www.ine.es/prodyser/espa_cifras/EEC_2026_PUBLICACION_COMPLETA.pdf#page=54)
- Los territorios reducidos a un punto por la resolución del atlas usan referencias de superficie terrestre. [Laquedivas](https://ncdc.mohfw.gov.in/wp-content/uploads/2025/01/15_SAPCCHH_Lakshadweep_21-10-24.pdf#page=19) · [Territorio Británico del Océano Índico](https://thefactbook.org/british-indian-ocean-territory/area) · [Tuvalu, Tokelau e islas del mar del Coral](https://start.csail.mit.edu/mirror/cia.gov/library/publications/the-world-factbook/rankorder/2147rank.html) · [Kaafu](https://www.maldivesanalytics.com/islands) · [Paracelso](https://www.thefactbook.org/paracel-islands) · [Spratly](https://2021-2025.state.gov/wp-content/uploads/2022/01/LIS150-SCS.pdf#page=14) · [Bimini](https://cdn.bahamas.gov.bs/tenant/tenantbnsi/documents/2022-Census-Report-1st-Release-12-February-2025-FINAL-20250526040559.pdf#page=35)

## Regeneración del atlas provincial

En un directorio de trabajo, guarda el listado JSON del catálogo gbOpen ADM2 como `adm2.json`, las capas simplificadas como `<ISO3>.geojson` y la capa oficial del IGN como `esp-ign.geojson`. Usa las capas ADM3 para `DEU.geojson` e `ITA.geojson`. El servidor de desarrollo utiliza los archivos ya generados en `public/`.

```shell
npm install --prefix <directorio-de-fuentes> topojson-server@3 topojson-simplify@3 i18n-iso-countries@7
node scripts/build-province-atlas.mjs <directorio-de-fuentes>
```

## Escalabilidad del selector de capas

D-199 concreta el rediseño previsto en D-195 con una ventana estable de dos pestañas, buscador por pestaña y categorías directas alimentadas desde el registro común de `src/game/mapLayers.ts`. Cada capa declara tipo, categoría, fuente y ministerio responsable cuando procede, lo que permite añadir nuevos indicadores temáticos y elementos sin rediseñar la interfaz. Quedan pendientes de futuras fases los motores territoriales de **Estabilidad** regional, **Felicidad**, **Libertad**, **Arraigo nacional** y **Popularidad** ([D-200](decisiones.md#d-200) · [D-157](decisiones.md)), así como accesos contextuales desde ministerios y comparaciones históricas de mapas.

---

<a name="seccion-gestion-territorial"></a>
<a name="seccion-gestion-territorial-gestión-e-intervención-territorial"></a>
# Gestión e intervención territorial

D-163 aplica el mismo patrón a Transporte, Interior y Justicia. El país se administra automáticamente cuando el jugador no interviene. No hay un presupuesto autonómico nuevo: las decisiones se incorporan a las carteras, al motor de obras y al libro de Hacienda.

<a name="seccion-gestion-territorial-qué-puede-hacer-el-jugador"></a>
## Qué puede hacer el jugador

**Actuación territorial** se abre desde la selección regional del mapa, la ficha completa de una región o **Presupuestos** de la cartera. El mapa y la ficha preseleccionan el territorio; las capas temáticas de justicia y seguridad también orientan el servicio. Los ministerios preseleccionan el servicio regionalizable de la partida seleccionada o el primero de su ámbito. Los enlaces de crónica e iniciativa usan la misma ficha.

- **Prioridad de dotación**: normal, prioritaria (×1,3) o muy prioritaria (×1,65). Multiplica la necesidad para las incorporaciones o las nuevas obras compatibles, sin elevar el objetivo nacional ni ordenar un traslado instantáneo. La ficha muestra el peso de necesidad que se usa en el reparto ordinario y permite desplegar sus factores.
- **Refuerzo**: leve, medio o alto (12, 25 o 40 % de la asignación de referencia regional por cierre), durante 3, 6 o 12 cierres o hasta su retirada. La evaluación vuelve a ejecutar el cierre de Hacienda sobre copias de la situación presente, con y sin el refuerzo. Muestra el importe solicitado, la parte que se prevé pagar y el efecto en el indicador observado; los resultados futuros no quedan garantizados. No crea una compra ni mueve caja mientras se evalúa.
- **Construcción**: el evaluador de obras agregadas permite elegir **Nacional · reparto automático** (predeterminado) o una región compatible. Desde una actuación regional se abre ya con la región elegida. El objetivo regional es el inventario total tras la ampliación; al calcular la orden se descuentan las unidades entregadas y las ya encargadas. Toda la obra encargada localmente se ejecuta en esa región y cuenta una sola vez en la cartera, el objetivo y el inventario nacionales. Las grandes rutas y terminales siguen sus acciones y emplazamientos estratégicos existentes.

<a name="seccion-gestion-territorial-cómo-se-determina-el-reparto"></a>
## Cómo se determina el reparto

El peso de atribución ordinaria es **base × presión**. La base cambia con el servicio y la presión acota el efecto de sus condiciones. Los multiplicadores de prioridad se aplican al reparto de plantilla y obras compatibles, no al presupuesto ordinario.

| Servicio | Factores utilizados | Efecto y alcance material |
| --- | --- | --- |
| Conservación viaria y ferroviaria | Kilómetros servidos, actividad económica por habitante y estado de conservación. Las obras ordinarias consideran también demanda, conexión, inventario, volumen ya encargado y empleo constructivo. | El cierre modifica el estado de conservación gradualmente, afecta accesibilidad y costes de movilidad; el juego pondera el estado de tramos estratégicos por recorrido. |
| Seguridad pública | Población, incidencia estimada, cobertura, comisarías y ampliaciones en cartera. | Los nuevos agentes y una proporción acotada de traslados siguen necesidad y prioridad. Los pagos operativos afectan a la cobertura; no se contratan agentes por autorizar un refuerzo. |
| Bomberos y emergencias 112 | Unidades de servicio, habitantes, respuesta previa, incidentes vigentes y ampliaciones encargadas. | La ejecución afecta a la capacidad de respuesta calculada por Interior. Construir un parque o una central solo aumenta el inventario al entregarse. |
| Tribunales y juzgados | Asuntos ingresados y pendientes, capacidad observada y juzgados en cartera. | Distribuye nuevos jueces y reasignaciones; el funcionamiento pagado incide en capacidad de resolución, manteniendo las garantías y el marco de independencia existentes. |
| Instituciones penitenciarias | Población alojada, plazas físicas y ampliaciones en cartera. | El refuerzo mejora las plazas **operativas** solo si es limitante su funcionamiento. La construcción modifica el aforo físico al entregar la obra. |

Las bajas y las entradas se contabilizan en la plantilla nacional antes de desplegarla. El motor mueve como máximo el 0,25 % de la plantilla activa por cierre para reasignaciones ordinarias (con un mínimo de una plaza), con una banda de tolerancia del 2 % para evitar oscilaciones. No se reparten recursos fuera de las unidades regionales compatibles y bajo control. Una región que pierde control no ejecuta su refuerzo mientras no lo recupere.

<a name="seccion-gestion-territorial-cómo-lo-paga-hacienda"></a>
## Cómo lo paga Hacienda

- La **compra adicional** se liquida después de las obligaciones ordinarias, los atrasos y los vencimientos. No origina crédito automático ni atrasos si no se puede comprar. La capacidad del ministerio y del área acota su ejecución. El importe pagado se registra en la misma partida con su región y una referencia de la orden.
- La **redistribución** atribuye compras ordinarias futuras a la región beneficiaria en vez de a las aportantes, sin modificar el total planificado. No mueve nóminas, obligaciones protegidas, obras en cartera ni pagos ya devengados. Se protege como mínimo el mayor del 75 % de la compra ordinaria que habría correspondido al donante y el 60 % de su referencia mensual. Si falta caja, se aplica una proporción de pago común al grupo de la partida. Una región que aporta puede perder capacidad.
- No hay contabilidad paralela. Hacienda cierra una sola vez, los servicios reciben los pagos ordinarios sin la compra extra duplicada, y cada efecto local deriva de la desviación entre pago local y referencia ordinaria. Al retirar o caducar una orden cesan las nuevas compras de refuerzo; la capacidad operativa converge gradualmente y la infraestructura física no desaparece.

<a name="seccion-gestion-territorial-autoridad-iniciativa-y-guardado"></a>
## Autoridad, iniciativa y guardado

Desde los presupuestos ministeriales, la actuación territorial preselecciona el servicio si esa partida participa en D-164. Desde un servicio y región, la estimación de obra reutiliza la misma ficha de Construcción y permite retomar la consulta territorial con los mismos valores. El refuerzo vigente y el expediente de obra se leen en sus propios registros.

Se reutilizan las comprobaciones ejecutivas y del controlador de cada unidad territorial. Si hay provincias y el control está dividido, no se inventan series provinciales de estos servicios. La consulta de autorización es el punto de extensión de las futuras competencias del artículo 5.

Los avisos de necesidad pasan por el sistema de iniciativas existente. Son secundarios respecto a las recomendaciones ordinarias y requieren persistencia; abren el expediente común. Un refuerzo autorizado solo anuncia gasto si tiene relevancia, y el balance posterior observa pagos y resultados sin atribuirle automáticamente cualquier cambio. Se conserva el identificador de servicio, región, fecha de comienzo y, si procede, el proyecto, de modo que un futuro compromiso de un dirigente pueda consultarse en la orden vigente, en pagos liquidados o en obras reales.

Se guardan prioridades distintas de normal, órdenes activas o que aún no han comenzado y ajustes operativos actuales. No hay un histórico separado por refuerzo o servicio. Las órdenes vencidas se depuran al cerrar y la diferencia operativa que se aproxima a cero deja de ocupar espacio. Hacienda conserva el detalle ordinario reciente según su plazo, sus 24 cierres mensuales y 30 ejercicios, más compromisos e hitos según el modelo común.

Pendiente de otros encargos: autoridades autonómicas, distribución formal de competencias, presupuestos interadministrativos, negociación con dirigentes y memoria política/electoral regional. Un acuerdo futuro deberá distinguir relación personal, colaboración institucional y apoyo popular, y verificar su ejecución sobre pagos, dotaciones y obras, no sobre un bono de popularidad.

<a name="seccion-gestion-territorial-comprobaciones"></a>
## Comprobaciones

`npm run lint` · `npm run build` · `node --import tsx --test src/game/territory/territory.test.ts`.

`node --import tsx scripts/check-territory.mjs 42 30` y `node --import tsx scripts/check-territory.mjs 731 30` recorren los cierres de campaña y registran puntos a 5, 10 y 30 años, tamaño de guardado y máximos de registros; comprueban conciliación de caja, continuidad de órdenes, dotación estable y los límites de conservación. En ambas semillas se alcanzaron los tres hitos, con 24 cierres mensuales y 30 ejercicios al final. El guardado a 30 años quedó en 2.891.759 bytes (42) y 2.890.479 bytes (731); hubo como máximo 177 apuntes territoriales recientes y los ajustes y órdenes vigentes ocuparon menos de 1.600 bytes de JSON en los dos ensayos. En Chrome aislado se verificaron los accesos del mapa, la ficha regional y los tres ministerios a 1920 × 1080 y 1366 × 768, incluido el cierre con teclado, la prioridad, la evaluación y autorización de un traspaso, el paso a obra regional, su aprobación y el guardado.

<a name="seccion-gestion-territorial-incorporar-una-nueva-cartera-o-servicio"></a>
## Incorporar una nueva cartera o servicio

D-164 consolida el contrato de D-163. No se anticipan hospitales ni otros servicios cuyo motor aún no existe. Cada nueva cartera especializada (Sanidad, Educación y las siguientes) deberá incorporar **en su propio encargo** las actuaciones regionalizables mediante los sistemas comunes. No es una ampliación opcional que deba rehacerse después.

1. Exponer las partidas administrativas del plan con `MinistryPlan.serviceLines` (`id`, `item`, `base`, `executable`, `capacity`; las carteras conservan sus propios detalles). Hacienda descubre las líneas regionalizables desde el registro `territorialServices`, sin un nuevo ramal de liquidación por ministerio.
2. Registrar el servicio y sus obras compatibles en `territory/orders.ts`. Definir las necesidades con datos reales en `territory/needs.ts` y la medida observable en `territory/outcomes.ts`. Los servicios sin modelo no deben heredar las reglas de otro ni ofrecer un refuerzo ficticio.
3. Integrar el cierre del servicio con el pago ordinario y las desviaciones locales del motor compartido. Usar `advanceLocalDelivery` y `deployRoster` cuando correspondan, o el estado regional propio ya existente. Mantener el total nacional, las restricciones físicas y los efectos sobre territorios aportantes. No aplicar el dinero adicional otra vez a la prestación nacional.
4. Incorporar las instalaciones en el catálogo, inventario, evaluador y entrega de obras agregadas compartidos; el ámbito regional y el nacional usan `aggregateConstructionPosition`, `aggregateConstructionQuote` y el mismo expediente. El reparto automático usa necesidad y obras comprometidas; no es necesario un segundo objetivo persistente regional.
5. Reutilizar `TerritorialDecision` y los accesos del mapa, ficha regional y presupuesto; extender el registro y las consultas de la cartera, no duplicar ventanas. Conectar iniciativas y los indicadores de resultados cuando existan datos suficientes.
6. Comprobar previsión, pagos y recursos conservados, efecto territorial real, redistribución, vigencia, obras y persistencia acotada; comprobar también un escenario sin intervención del jugador. Solo añadir controles que aporten una decisión estratégica.

<a name="seccion-gestion-territorial-conciliación-de-consultas-y-previsiones-d-164"></a>
### Conciliación de consultas y previsiones (D-164)

Las compras ordinarias de los servicios regionalizables se atribuyen según la misma regla con o sin refuerzos. Así la autorización o retirada de una orden no hace aparecer o desaparecer de golpe el gasto ordinario de una región. Se conservan las entradas recientes en el libro existente y los totales regionales ya consolidados; no se crea una serie histórica por servicio o programa. Los periodos anteriores no se recalculan y pueden tener menor cobertura territorial.

`territorialExtraForecast` calcula las compras adicionales ejecutables de los cierres que restan, a necesidades, precios y capacidad actuales, respetando la fecha de comienzo y vencimiento de cada orden. Se suma al gasto previsto de Hacienda, Transporte, Interior y Justicia. No suma redistribuciones ni garantiza caja futura; la autorización no equivale a un pago. La previsión local detallada sigue comparando dos cierres de Hacienda en copias de la campaña.

En Transporte, la condición ordinaria es la referencia de las regiones sin ajuste. La consulta nacional y el corte histórico derivan la condición ponderada por kilómetros mediante `nationalTransportCondition`. Los efectos locales mantienen su propia referencia y no reciben el beneficio de otras regiones.

Las pruebas de regresión verifican las tres correcciones. Se ejecutaron junto a la suite de Justicia individual. El ensayo de conservación suma todas las atribuciones regionales de una partida para reproducir su pago nacional. En navegador, a 1366 × 768 y 1920 × 1080, se verificaron los accesos del mapa, la ficha regional y los ministerios, además de la autorización de un refuerzo, la obra regional y la recarga. Los resultados del escenario territorial prolongado de la sección anterior corresponden a D-163. Las campañas de casos verifican D-164 y la conciliación de Justicia en funcionamiento ordinario. [Ensayos](justicia.md#seccion-justicia-casos)

## Relaciones diplomáticas

En **Capas → Mapas temáticos → Exteriores**, la capa **Relaciones diplomáticas** representa la relación de cada país con el del jugador. La leyenda muestra los intervalos 1–20, 21–40, 41–60, 61–80 y 81–100. El azul identifica alianzas vigentes. La ficha nacional y el mapa conservan el valor bilateral consultado por el comercio y los acuerdos. [Relaciones, mapa y alianzas](asuntos-exteriores.md#relación-bilateral-mapa-y-alianzas)
