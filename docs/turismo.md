# Turismo

El sistema simula viajes con estancia en cada región. Las llegadas cuentan visitas. Una persona que viaja dos veces genera dos visitas. Las pernoctaciones cuentan las noches de todos los visitantes. El padrón de residentes y la población activa conservan su propia dinámica.

## Punto de partida y estimaciones

Las referencias de contraste para España proceden del INE. [FRONTUR, diciembre de 2025](https://www.ine.es/dyngs/Prensa/es/FRONTUR1225.htm) publicó 96.770.515 llegadas internacionales y [EGATUR](https://ine.es/dyngs/Prensa/es/EGATUR1225.htm) situó el gasto anual de visitantes internacionales en 134.712 millones de euros, en ambos casos con datos provisionales. La [encuesta de residentes](https://ine.es/dyngs/Prensa/ETR4T25.pdf#page=5) registró 175,7 millones de viajes en 2025 sumando destinos nacionales y exteriores.

Las cifras del juego son estimaciones mensuales sintéticas. Se distinguen viajes internos, llegadas internacionales y gasto de residentes en el exterior. La partida registra el último como importe y destino, sin simular a cada viajero. Las cantidades de gasto se expresan en USD. Una comparación con las referencias del INE debe igualar periodo, divisa y cobertura.

## Cierre mensual

[profiles.ts](../src/game/exchange/profiles.ts) contiene los pesos regionales de costa, patrimonio, ciudad, medio rural, montaña, negocios y plazas por unidad de capacidad. [tourism.ts](../src/game/exchange/tourism.ts) calcula el mes transcurrido, incluidos febrero y los años bisiestos.

1. El mercado potencial depende de la población, la actividad, los precios y las condiciones de los países de procedencia. La referencia española usa 3,13 viajes internos por habitante y año y un factor internacional de 1,67 antes de aplicar pesos, atractivo y límites. Las crisis y restricciones alteran las procedencias.
2. El atractivo depende de desarrollo, accesibilidad de viajeros, estabilidad, personal, inflación, presión ambiental, saturación previa y hechos culturales. Se incorpora el 19 % de la distancia al objetivo en cada cierre. El reparto combina atractivo y plazas elevadas a 0,78. La costa mediterránea concentra más actividad en verano, Canarias mantiene demanda invernal y los perfiles de montaña, negocios, cultura y ciudad tienen otras curvas.
3. Las plazas disponibles parten de la capacidad de alojamiento y su cobertura laboral. Donde falta esa rama se usa una aproximación del 35 % de la capacidad de restauración. Se limita la estancia conjunta de residentes y extranjeros a las plazas por los días del mes. Ocupación = noches / plazas-noche. Estancia media = noches / visitas.
4. Los precios diarios de partida son 89 y 181 USD por noche para residentes y visitantes internacionales. Se aplican deflactor y perfil de destino. El reparto inicial destina el 32,5 % al alojamiento, el 23 % a restauración, el 9,5 % a servicios turísticos, el 11,5 % al comercio minorista y el resto al transporte y el ocio. Los pesos se normalizan entre las actividades presentes.
5. Cada importe queda limitado al 87 % de las ventas estimadas de la rama del cierre anterior y se vuelve a contrastar con sus ventas efectivas. Los cambios estacionales modifican la demanda de trabajo y de producción conservando la tendencia de base. La expansión permanente depende del motor de [inversión](inversion-extranjera.md).
6. Cada noche añade consumos temporales de 0,0025 MWh y 0,09 m³ de agua al balance de hogares. Las empresas mantienen sus propios insumos. El gasto en destino de los extranjeros figura una vez como exportación de servicios. El gasto exterior de residentes es una importación. El PIB deriva del VAB de las actividades que prestan el servicio.

## Presión local y decisiones

La saturación se acota entre 0 y 100. Combina ocupación por encima del 78 %, visitantes diarios respecto a la población adulta, demanda sin atender y accesibilidad de pasajeros. Reduce el atractivo posterior. Dos observaciones de presión suficiente pueden activar una iniciativa de Economía. Una saturación más intensa puede llegar a la prensa y afectar de forma opuesta a empresas y consumidores. Hay un plazo de recuperación de ocho meses para una nueva repercusión del mismo tipo.

Las infraestructuras de pasajeros, el estado del entorno y las medidas dirigidas a actividades existentes pueden modificar el resultado. Un hallazgo arqueológico eleva el potencial del destino y la afluencia se adapta progresivamente. No se gestionan hoteles individuales. La presión sobre vivienda, los excursionistas sin noche y la identificación de personas únicas quedan fuera de esta versión.

**Indicadores → Turismo** permite comparar viajes, gasto, procedencia, ocupación y saturación de forma independiente. La ficha de la región muestra también estacionalidad, noches y estancia. Se conserva el último detalle por territorio y los flujos nacionales mensuales y anuales. [Gráficos](indicadores-y-graficos.md) · [Pruebas y campañas](fase-7.1.md)

En la liquidación comercial se apartan las ventas cubiertas por el gasto turístico antes de ofrecer el resto de la producción. El seguimiento de la presión territorial puede actualizar el consejo de Economía aunque no se envíe otro mensaje. La propuesta original queda en el [expediente](iniciativa-y-demandas.md#actualización-de-las-recomendaciones).
