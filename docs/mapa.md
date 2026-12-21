# Atlas territorial

El atlas conserva las regiones de primer nivel de `public/world-regions-10m.topo.json`. `public/world-provinces-10m.json` vincula cada provincia a su región mediante un identificador estable. El mapa carga la geometría de `public/provinces/` por país al acercarse. Las fronteras provinciales y las divisiones internas de los microestados usan un trazo discontinuo fino. En vista general se selecciona el país que controla el territorio. A partir de 4,5×, el mapa selecciona y etiqueta las regiones de primer nivel. Los nombres y superficies de las provincias se consultan en **Territorio → Regiones**.

## Control territorial

`LoadedWorldAtlas.territorialUnits` enumera las unidades que pueden cambiar de control. Si una región tiene provincias, cada provincia es una unidad independiente. En microestados y regiones sin una capa provincial compatible, la división existente es la unidad mínima. El umbral cartográfico para los microestados es de 3.000 km².

`setTerritorialController` aplica los cambios por identificador de unidad. Las partidas anteriores conservan sus cambios de control regional, que las provincias heredan hasta registrar un cambio propio. La ficha de una región muestra el reparto cuando sus provincias tienen distintas administraciones. La [economía territorial](economia-territorial.md) utiliza los identificadores de las 19 regiones españolas. El registro de control sirve al mapa y a la consulta territorial. La incorporación administrativa y económica de territorios queda para su propia fase. [Modelo de simulación](simulacion.md)

## Identidad territorial y consulta

Al pasar el cursor se ve el país o la región según el zoom. En vista regional aparecen arriba la bandera y el nombre del país del atlas, y debajo la bandera y el nombre de la región. Si el controlador difiere, se indica en otra línea. El clic abre la ventana contextual, que mantiene el mismo orden de banderas. La bandera nacional y el botón **Ver país** llevan a **Internacional → Países**. La ficha nacional enlaza las regiones al mapa. La ficha regional permite consultar el reparto territorial y el país controlador.

Las banderas nacionales se buscan mediante el código de país en `public/flags/<continente>/<país>.svg`. Las regionales usan `public/flags/<continente>/regiones/<país>/<id-de-región>.svg` con las mayúsculas del atlas. `NationFlag` y `RegionFlag` cargan el archivo cuando se muestra y conservan sus proporciones. Se mantiene la preferencia por una bandera personalizada válida. Para regiones sin recurso se usa un distintivo neutro. [Cobertura y procedencia](fase-8.1.md#biblioteca-de-banderas)

## Capitales y ciudades

Durante la partida, el mapa representa las capitales y sedes registradas con el icono de ciudad. Para las demás ciudades, la visibilidad depende de qué país controla su unidad territorial. Al acercarse aparecen las ciudades pequeñas y se deshacen las agrupaciones de iconos cercanos.

El catálogo español incluye las **50 capitales provinciales**, además de Ceuta, Melilla y las otras localidades registradas. El tamaño de una capital provincial se calcula con su población municipal de referencia. Los umbrales visuales son pequeña por debajo de 100.000 habitantes, mediana desde 100.000 y grande desde 300.000. La ficha muestra la población de referencia de 2025, que procede del padrón. El vínculo provincial se resuelve por código INE. Las coordenadas usan el anuario, los puntos ya registrados para Santander y Santa Cruz de Tenerife y la plaza de María Pita para A Coruña. [Padrón de 2025](https://boe.es/diario_boe/txt.php?id=BOE-A-2025-25362) · [Anuario astronómico, pp. 161–163](https://www.ign.es/web/resources/acercaDe/libDigPub/Anuario2027.pdf#page=161) · [Praza de María Pita](https://ograncamino.gal/wp-content/uploads/2026/04/OGC26-Mediabook-1.pdf#page=15)

`src/game/capitalLocations.ts` relaciona las coordenadas de las capitales y sedes con los identificadores del atlas y los nombres del escenario. Las coordenadas se obtuvieron de Natural Earth y GeoNames, con referencias específicas para King Edward Point y Nicosia Norte. Las Islas Heard y McDonald y el glaciar de Siachen quedan fuera del catálogo de capitales urbanas. [Natural Earth 1:10m](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/) · [Dominio público](https://www.naturalearthdata.com/about/terms-of-use/) · [GeoNames](https://www.geonames.org/export) · [British Antarctic Survey](https://psddb.nerc-bas.ac.uk/data/access/info.php?bc=1%2C1%2C4&cat=site&class=58&id=39&menu=4&type=Skiymet&year=2016) · [Wikidata](https://www.wikidata.org/wiki/Q14208315)

## Capas temáticas y de instalaciones

**Mapa temático** permite seleccionar un indicador en el grupo **Seguridad ciudadana** o volver al mapa político. Con un indicador activo, la leyenda aparece sobre la barra inferior e indica el valor nacional del corte, su unidad y los intervalos absolutos de cada color. Al pasar el cursor sobre la cifra se puede consultar su origen. El gris indica datos ausentes en una jurisdicción del país jugable. Las regiones con jurisdicción dividida conservan la representación política. Las provincias mantienen sus divisiones y la ficha de cada región consulta los mismos datos que el mapa. [Interior](interior.md#consulta-territorial-y-acuerdos)

La capa **Empresas destacadas** usa un maletín blanco sobre fondo morado por sede. Cada marcador se centra en las coordenadas de la sede, se puede superponer con otros símbolos y abre la ficha empresarial compartida. [Empresas](empresas.md#interfaz-guardado-y-límites)

**Patrimonio → Propiedades personales** activa los bienes adquiridos por el jugador. Comienza oculta y también se puede activar desde **Localizar en el mapa**. Los marcadores de inmueble, automóvil, embarcación y aeronave usan las coordenadas persistentes de ubicación. Si coinciden, el marcador agrupado permite elegir un bien. Cada elección abre el mismo detalle que el inventario. [Propiedades](patrimonio-y-negociacion.md#4-mercado-procedimental-de-propiedades)

El botón **Capas** está en la botonera inferior. **Elementos del mapa** agrupa el territorio, las empresas, la energía, la industria, los recursos naturales y el transporte. El desplegable conserva las casillas por grupo y tipo, y el botón para seleccionar o deseleccionar todo. Cada entrada muestra el símbolo y color de su familia. **Política y territorio** controla divisiones, capitales y ciudades. El botón de divisiones de la barra superior comparte ese ajuste. Las capitales con tamaño registrado usan el icono del tamaño de su ciudad, como Madrid, Barcelona y Valencia en la categoría grande.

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

Los depósitos descubiertos en campaña se integran en la capa de yacimientos con ubicación aproximada. La empresa que estudia instalarse conserva una ficha sin marcador. Al abrir y alcanzar relevancia muestra el mismo maletín blanco sobre morado en su sede local. El origen se consulta en la ficha. Las rutas comerciales se consultan desde las regiones y los indicadores. [Implantación](inversion-extranjera.md) · [Acontecimientos](acontecimientos.md)

La selección de una región bajo control ofrece **Actuación territorial** sin sumar una capa permanente al mapa. Preselecciona la región agregada incluso al partir de una provincia y orienta el servicio si se consulta una capa temática de Justicia o Seguridad. No atribuye indicadores regionales a provincias. [Expediente común](gestion-territorial.md)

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

## Escalabilidad del selector de capas — pendiente futuro

D-195: reimaginar el menú antes de que el crecimiento de carteras lo haga inmanejable. Estudiar familias funcionales, búsqueda, favoritas, accesos desde ministerios y capas activas; mantener registro común y compatibilidad temática. Sin diseño visual cerrado ni implementación inmediata. [Bienestar y refinamientos](bienestar-personal.md).
