# Construcción e infraestructuras

Industria y Transporte comparten proyectos, tesorería, avance mensual y el selector de emplazamientos. En Construcción se elige una capacidad y se selecciona un punto o una sucesión de puntos del mapa. Las explotaciones se vinculan a un yacimiento del catálogo. En Operaciones se puede ampliar, rehabilitar, modernizar, suspender, reactivar, clausurar y desmantelar una instalación. La autorización pública de la campaña es provisional. La propiedad y la contratación pública tendrán sus propios sistemas.

## Arquitectura

`src/game/construction.ts` registra los proyectos con identificadores de campaña, progreso, historial de estados y desembolsos. Distingue la obra de su entrega. Las instalaciones energéticas y extractivas se incorporan al perfil físico de la partida al terminar. Las ampliaciones conservan el identificador de la instalación y ajustan la capacidad. Los emplazamientos iniciales y nuevos participan en las mismas reglas de empleo, energía, extracción y emisiones. Se conservan el catálogo inicial y los balances históricos.

`src/game/transportInfrastructure.ts` contiene la red estratégica y sus parámetros. El estado guarda solo instalaciones nuevas y cambios sobre el catálogo. Las rutas guardan coordenadas geográficas. Las distancias suman las longitudes geodésicas entre vértices. Las regiones conectadas por una ruta activa se recorren como una red agregada. La capacidad, la modernización y la conservación modifican el acceso con rendimientos decrecientes. Se calcula la diferencia respecto al catálogo inicial antes de trasladarla al VAB territorial, manteniendo su calibración de partida.

| Transporte inicial | Inventario de juego |
| --- | ---: |
| Autovías y autopistas | 9 corredores, 4.410,39 km de trazado simplificado |
| Alta velocidad | 7 corredores, 2.398,54 km de trazado simplificado |
| Puertos | 5 |
| Aeropuertos | 5 |

Los corredores representan una selección estratégica. Sus longitudes son las de las polilíneas del juego. Puertos y aeropuertos tienen límites de capacidad y utilización calibrada con el PIB regional y la población. Las cifras de operación son estimaciones configurables. [Red viaria de la DGT](https://mapamovilidad.dgt.es/) · [Adif Alta Velocidad](https://www.adifaltavelocidad.es/sobre-adif-av/declaracion-red) · [Puertos del Estado](https://www.puertos.es/datos/estadisticas/anuales) · [Aena](https://www.aena.es/es/pasajeros/nuestros-aeropuertos.html)

Las obras disponibles en Industria son parques eólicos y fotovoltaicos, centrales de ciclo combinado e hidroeléctricas, minas y canteras. El litio de Valdeflórez y la caliza de Morata tienen existencias ficticias de 650.000 y 4.000.000 t para ensayar nuevas explotaciones. La mineralización y las referencias territoriales proceden del inventario físico y de la documentación geológica. [Inventario](recursos-energia-medioambiente.md) · [Memoria de El Alto](https://www.comunidad.madrid/transparencia/sites/default/files/regulation/documents/memoria_tecnica_proyecto_explotacion_el_alto_2021.pdf#page=26)

## Cierre mensual

1. Las órdenes activas y financiables añaden demanda de áridos, derivados, cobre y electricidad al balance de la Fase 3. Los coeficientes representan una aproximación intermedia a la cadena de construcción.
2. El cierre actualiza personal, actividad y disponibilidad física. Los proyectos compiten por una fracción de los trabajadores de la construcción ya empleados en la región, con sus cualificaciones existentes. La asignación es por orden de aprobación.
3. La ejecución aplica la menor disponibilidad de personal, financiación y abastecimiento, junto con la efectividad ministerial. El gasto sigue el trabajo ejecutado y se descuenta una vez de la tesorería en miles de millones USD. El pago acumulado se conserva al suspender o cancelar.
4. Las obras terminadas publican un despacho. La instalación resultante entra en el siguiente balance mensual. La clausura afecta al estado operativo y el desmantelamiento retira la instalación activa al terminar.

## Interfaz y límites

Los directorios están en las pestañas **Construcción** y **Operaciones** de Industria y Transporte. El mapa ofrece capas de autovías, alta velocidad, puertos, aeropuertos y obras en curso. Las fichas regionales muestran el acceso a la red estratégica y el número de obras abiertas. Las intervenciones se guardan en la campaña y las partidas anteriores incorporan las nuevas referencias sin reiniciar sus reservas existentes. Las campañas con actuaciones conservan un corte anual de capacidad, pagos acumulados, modernización y acceso regional.

El trazado es esquemático. La validación territorial comprueba los puntos del proyecto. La idoneidad hidráulica usa el potencial de la región y los puertos requieren proximidad al litoral según la geometría simplificada del atlas. Quedan pendientes las restricciones detalladas de costa, relieve, trazado, urbanización y espacios protegidos. La conectividad utiliza regiones como nodos. Las infraestructuras ordinarias siguen representadas por los potenciales de la economía territorial. Puertos y aeropuertos tienen demanda y ocupación agregadas. Quedan pendientes la simulación separada de pasajeros y carga para cada tipo de terminal y la logística bilateral.

La planificación de materiales y la ejecución usan el balance del mismo mes. El mercado registra las entregas agregadas a construcción. La precisión del consumo individual por proyecto y la ocupación operativa por terminal podrán ampliarse junto al modelo de suministro. La rehabilitación recupera conservación. El deterioro periódico, mantenimiento presupuestario y efectos ambientales de ocupación de suelo tienen diseño pendiente. Los efectos de consumos y emisiones de las instalaciones productivas se calculan con el motor físico existente.

## Comprobaciones

Una planta fotovoltaica de 50 MW se completó el 1 de octubre de 2028. El pago acumulado fue de 45 millones USD y generó 5.729,84 MWh en el primer cierre operativo. La cantera de prueba se incorporó al balance y redujo su reserva al producir. La tesorería a cero detuvo el desembolso y el progreso. La prueba de transporte abrió un tramo de 16,09 km y aumentó el acceso regional. Se comprobó que la suspensión de la A-5 reduce el acceso de Extremadura. [Pruebas](../src/game/construction.test.ts)

Una ejecución de 240 cierres mensuales con una planta solar y una línea de alta velocidad terminó el 1 de enero de 2047 con ambos proyectos completados. La inversión acumulada fue de 1.316,76 millones USD, el PIB real fue de 2.669,22 mil millones USD y el guardado ocupó 2.316.324 bytes. La prueba conservó 20 cortes anuales y tardó 5,36 segundos en este equipo.

En el navegador se seleccionó un emplazamiento, se aprobó un parque eólico y su primer cierre mostró un 4 % de avance y un pago de 3,21 millones USD. En Transporte se trazó una autovía de 359,1 km entre Andalucía y Extremadura. La obra apareció sobre el mapa y se recuperó al recargar la campaña tras aprobarla con el reloj pausado.

## Archivos de la fase

- Motor, catálogo y pruebas en `construction.ts`, `transportInfrastructure.ts` y `construction.test.ts`.
- Integración territorial y física en `economy/model.ts` y `resources/{model,types,spain,operations,queries,reporting,mapLayers}.ts`. El reloj y las referencias se integran en `legislation.ts`, `news.ts` y `types.ts`. El guardado local se adapta en `utils/storage.ts`.
- Nuevos paneles en `ConstructionPanel.tsx` y `TransportConstruction.tsx`. La entrada, selección y fichas se conectan mediante `App.tsx`, `WorldMap.tsx`, `MinistryPortfolioWindow.tsx`, `PhysicalDetailWindow.tsx`, `ResourcePanels.tsx` y `RegionDetails.tsx`.
