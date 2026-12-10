# Atlas territorial

El atlas conserva las regiones de primer nivel de `public/world-regions-10m.topo.json`. `public/world-provinces-10m.json` vincula cada provincia a su región mediante un identificador estable. El mapa carga la geometría de `public/provinces/` por país al acercarse. Las fronteras provinciales y las divisiones internas de los microestados usan un trazo discontinuo fino. En vista general se selecciona el país que controla el territorio. A partir de 4,5×, el mapa selecciona y etiqueta las regiones de primer nivel. Los nombres y superficies de las provincias se consultan en **Territorio → Regiones**.

## Control territorial

`LoadedWorldAtlas.territorialUnits` enumera las unidades que pueden cambiar de control. Si una región tiene provincias, cada provincia es una unidad independiente. En microestados y regiones sin una capa provincial compatible, la división existente es la unidad mínima. El umbral cartográfico para los microestados es de 3.000 km².

`setTerritorialController` aplica los cambios por identificador de unidad. Las partidas anteriores conservan sus cambios de control regional, que las provincias heredan hasta registrar un cambio propio. La ficha de una región muestra el reparto cuando sus provincias tienen distintas administraciones. La [economía territorial](economia-territorial.md) utiliza los identificadores de las 19 regiones españolas. El registro de control sirve al mapa y a la consulta territorial. La incorporación administrativa y económica de territorios queda para su propia fase. [Modelo de simulación](simulacion.md)

## Capitales y ciudades

Durante la partida, el mapa representa las capitales y sedes registradas con el icono de ciudad. Para las demás ciudades, la visibilidad depende de qué país controla su unidad territorial. Al acercarse aparecen las ciudades pequeñas y se deshacen las agrupaciones de iconos cercanos.

`src/game/capitalLocations.ts` relaciona las coordenadas de las capitales y sedes con los identificadores del atlas y los nombres del escenario. Las coordenadas se obtuvieron de Natural Earth y GeoNames, con referencias específicas para King Edward Point y Nicosia Norte. Las Islas Heard y McDonald y el glaciar de Siachen quedan fuera del catálogo de capitales urbanas. [Natural Earth 1:10m](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/) · [Dominio público](https://www.naturalearthdata.com/about/terms-of-use/) · [GeoNames](https://www.geonames.org/export) · [British Antarctic Survey](https://psddb.nerc-bas.ac.uk/data/access/info.php?bc=1%2C1%2C4&cat=site&class=58&id=39&menu=4&type=Skiymet&year=2016) · [Wikidata](https://www.wikidata.org/wiki/Q14208315)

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
