# Fase 7.1 · Consolidación y equilibrio a largo plazo

**12 de diciembre de 2026** · España, enero de 2027 · referencia de la [Fase 7](fase-7.md) en `6fce21b7cb0fdf20f2c2d515da49bb239258e3a9`.

En las dos campañas de veinte años el empleo absorbe una parte mayor de las incorporaciones y las empresas extranjeras consiguen completar más proyectos. La semilla 731 termina ese ejercicio sin entrada de capital exterior, con 16 aperturas acumuladas. La de 42 recibe fondos y alcanza 15 aperturas. Más adelante, la escasez eléctrica y la reducción de la inversión real siguen poniendo a prueba la economía. Las cifras siguientes son resultados del juego con parámetros provisionales. Carecen de valor predictivo sobre España.

**B y C quedan resueltos en la escala solicitada.** La construcción avanza por frentes regionales y los expedientes muestran el consejo actualizado sin alterar el mensaje inicial. El nuevo eje personal del poder queda como [diseño aprobado para desarrollo posterior](poder-corrupcion-y-patrimonio.md).

## 1. Archivos y alcance

Se mantienen el motor de juego, el calendario, la única campaña inicial, las identidades y el guardado local. No se añaden dependencias. Se conservan las pruebas anteriores.

### Seis archivos nuevos

- **docs** · `fase-7.1.md` (este informe), [poder-corrupcion-y-patrimonio.md](poder-corrupcion-y-patrimonio.md)
- **scripts** · [compare-exchange.mjs](../scripts/compare-exchange.mjs)
- **src/game/exchange** · [consolidation.test.ts](../src/game/exchange/consolidation.test.ts), [demand.ts](../src/game/exchange/demand.ts), [explanations.ts](../src/game/exchange/explanations.ts)

### 57 archivos modificados

- **Raíz** · [AGENTS.md](../AGENTS.md), [README.md](../README.md)
- **docs** · [acontecimientos.md](acontecimientos.md), [arquitectura.md](arquitectura.md), [comercio-y-economia-mundial.md](comercio-y-economia-mundial.md), [construccion-infraestructuras.md](construccion-infraestructuras.md), [decisiones.md](decisiones.md), [economia-territorial.md](economia-territorial.md), [empresas.md](empresas.md), [generacion-de-identidades.md](personalidades.md#seccion-generacion-de-identidades), [indicadores-y-graficos.md](interfaz.md#seccion-indicadores-y-graficos), [iniciativa-y-demandas.md](iniciativa-y-demandas.md), [interfaz.md](interfaz.md), [inversion-extranjera.md](comercio-y-economia-mundial.md#seccion-inversion-extranjera), [presidencia-y-sociedad.md](presidencia-y-sociedad.md), [principios-diseno.md](principios-diseno.md), [recursos-energia-medioambiente.md](recursos-energia-medioambiente.md), [roadmap.md](roadmap.md), [simulacion.md](simulacion.md), [turismo.md](comercio-y-economia-mundial.md#seccion-turismo), [vision.md](vision.md)
- **scripts** · [check-exchange.mjs](../scripts/check-exchange.mjs)
- **src/components** · [ConstructionEstimate.tsx](../src/components/ConstructionEstimate.tsx), [EnterprisePanels.tsx](../src/components/EnterprisePanels.tsx), [ExchangePanels.tsx](../src/components/ExchangePanels.tsx), [IndicatorCharts.tsx](../src/components/IndicatorCharts.tsx), [InitiativeDetails.tsx](../src/components/InitiativeDetails.tsx), [TradePanel.tsx](../src/components/TradePanel.tsx), [exchange.css](../src/components/exchange.css)
- **src/game** · [construction.ts](../src/game/construction.ts), [constructionPublicity.ts](../src/game/constructionPublicity.ts), [constructionWork.ts](../src/game/constructionWork.ts), [initiativeTypes.ts](../src/game/initiativeTypes.ts), [initiatives.ts](../src/game/initiatives.ts), [news.ts](../src/game/news.ts), [personnel.ts](../src/game/personnel.ts), [simulation.ts](../src/game/simulation.ts)
- **src/game/economy** · [demography.ts](../src/game/economy/demography.ts), [model.ts](../src/game/economy/model.ts), [production.ts](../src/game/economy/production.ts), [reporting.ts](../src/game/economy/reporting.ts), [types.ts](../src/game/economy/types.ts)
- **src/game/enterprises** · [accounts.ts](../src/game/enterprises/accounts.ts), [foreign.ts](../src/game/enterprises/foreign.ts), [investment.ts](../src/game/enterprises/investment.ts), [lifecycle.ts](../src/game/enterprises/lifecycle.ts), [model.ts](../src/game/enterprises/model.ts), [shares.ts](../src/game/enterprises/shares.ts), [types.ts](../src/game/enterprises/types.ts)
- **src/game/exchange** · [events.ts](../src/game/exchange/events.ts), [history.ts](../src/game/exchange/history.ts), [pricing.ts](../src/game/exchange/pricing.ts), [signals.ts](../src/game/exchange/signals.ts), [trade.ts](../src/game/exchange/trade.ts), [types.ts](../src/game/exchange/types.ts), [world.ts](../src/game/exchange/world.ts)
- **src/game/resources** · [reporting.ts](../src/game/resources/reporting.ts)

## 2. Diagnóstico de partida

| Síntoma observado | Causa identificada | Cambio y forma de comprobarlo |
| --- | --- | --- |
| Una actividad sin oferta propia podía quedar fuera del comercio | Se omitía la liquidación sin producción vendible y se escalaban las compras con ella | Cesta de demanda independiente. Se prueba con electrónica y semiconductores |
| Una expansión podía encontrar ventas por construcción de la fórmula | Necesidad, producción y proporción exportadora evolucionaban casi juntas | Límite comprador y excedentes explícitos. Las dos caras de cada balance se concilian |
| El paro repuntaba de forma parecida en dos décadas de simulación | Inmigración acumulativa, respuesta laboral insuficiente y menos inversión real por unidad de trabajo | Seguimiento conjunto de cohortes, vacantes, empleo e inversión |
| Una inversión larga ocupaba toda la entrada exterior | Un único expediente, tope nominal y competencia por recursos | Estudios diferenciados y presupuesto a precios de apertura |
| Algunas inversiones se quedaban a las puertas de abrir | Prioridad por orden de recorrido y descuento reiterado de eficiencia sobre el saldo final | Reparto proporcional y prueba de último pago sin doble reserva |
| La inestabilidad inducía salidas simultáneas | Se trataba la financiación inicial como condición permanente de continuidad | Prueba de filial con y sin rentabilidad y con ruptura comercial |
| Perder relevancia y cerrar tenían consecuencias demasiado parecidas | Deuda de cobertura sin límite suficiente y retorno de toda la capacidad al agregado | Crédito condicionado, deterioro y prueba con un cierre frente a un control |
| La región con menos recursos frenaba toda una obra | Bolsa fija y un solo ritmo por expediente | Tres frentes con disponibilidades distintas y control de coste, puesta en servicio y recarga |
| Un mensaje antiguo podía seguir actuando como consejo actual | El seguimiento dependía del plazo para notificar | Revisiones independientes del envío, con original y cambios guardados |

## 3. Comercio y contabilidad

La [cesta mensual](../src/game/exchange/demand.ts) guarda una referencia real por actividad. En las ramas existentes combina un 96 % de oferta observada y un 4 % de la referencia por peso sectorial. Sin oferta usa el 38 % de la referencia típica como necesidad potencial. Esta última nunca crea fábricas, puestos ni VAB. El consumo de hogares pondera población, PIB real y ocupación con 32 %, 46 % y 22 %. Los insumos combinan actividad general y evolución de las ramas compradoras con 35 % y 65 %. Costes y dependencia modifican ambas demandas.

La tecnología, la plantilla, los insumos, la productividad, la inversión, las conexiones y los precios alteran la capacidad de competir. La orientación parte de 1,2 % en construcción, 5,5 % en servicios, 23 % en alta tecnología y 17 % en el resto. Se recorre un 6,5 % de la distancia al objetivo en cada cierre. El techo de orientación es 18 % en construcción y 84 % en las demás ramas. Solo se vende lo que el mercado puede absorber. La producción sin vender reduce los ingresos y los pedidos posteriores.

Cada ruta compara el volumen anual de referencia con el PIB, capacidad sectorial, recursos, acceso y tecnología del socio antes del reparto. La sustitución adicional puede acumular 0,065 por cierre hasta 0,38, limitada también por la oferta disponible. Puede encarecer la entrega. Los balances de energía y materiales conservan sus unidades físicas. El límite es por ruta y producto. El resto del mundo funciona mediante agregados y carece de una matriz mundial completa de contratos entre terceros.

Las comprobaciones reproducibles cubren las siguientes relaciones.

- La oferta comercializable se reparte entre ventas interiores, ventas exteriores y excedentes. La demanda atendida equivale a compras nacionales más importaciones, a precios base.
- Lo enviado entre regiones coincide con lo recibido. El transporte se atribuye al destino. Los aranceles forman parte de la factura y se acreditan una vez al Tesoro.
- El gasto atendido de visitantes se concilia antes de liquidar el resto. Los viajes internacionales integran los servicios. Las ventas al exterior y la inversión recibida no se vuelven a sumar al PIB ni se ingresan como recaudación.
- Los flujos de las seis ramas suman el total de exportaciones, importaciones e inversión. La alta tecnología sigue adscrita a Ciencia. En la prueba de equipos de telecomunicaciones la importación de componentes permite invertir y abrir con financiación y tecnología suficientes. Al interrumpir los insumos o rebajar la tecnología se detiene el arranque. La fabricación nacional de semiconductores permanece a cero.

[Reglas de mercado](comercio-y-economia-mundial.md) · [Turismo](comercio-y-economia-mundial.md#seccion-turismo) · [Balances físicos](recursos-energia-medioambiente.md)

## 4. Equilibrio económico

En la repetición diagnóstica de la Fase 7, semilla 42, la inversión anual dividida por el deflactor de cierre cayó de 30,54 a 16,72 miles de millones de USD entre los años 5 y 20. Se exigían trabajadores y materiales por importe nominal, de modo que la inflación encarecía el proyecto y aumentaba sus exigencias físicas por la misma capacidad real. También se restringía la expansión mediante el tope nominal de la implantación.

Ahora el gasto monetario se convierte a precios base al calcular necesidades de obra y capacidad financiada. El desembolso conserva el valor nominal. Con las demás correcciones, la inversión deflactada en esos dos cortes pasa de 36,09 a 32,81. El resultado depende de la disponibilidad de insumos y crédito. En la prueba de 50 años baja a 20,79. La productividad aparente de las tablas es PIB real por ocupado, distinta de la productividad técnica de una actividad.

## 5. Demografía y mercado de trabajo

Antes, con la semilla 42, entre los años 5 y 20 los activos subieron de 26.403.006 a 30.075.841 y los ocupados de 24.683.342 a 25.428.995. Las vacantes bajaron de unas 642.000 a 538.000. Las llegadas anuales pasaron de unos 1,41 a 1,63 millones. El volumen de entrada se multiplicaba por la población creciente del destino y la atracción relativa entre regiones podía mantenerse aun cuando faltaban puestos en el conjunto nacional.

El flujo inicial regional sirve ahora de referencia para las llegadas. La evolución reciente del empleo y la diferencia entre vacantes y aspirantes respecto de los activos modifican el atractivo. La salida exterior depende de la población que reside en cada región. Al retirar participantes se tiene en cuenta la estructura por edad. La formación cambia la distribución por cualificación y conserva el recuento. El paro procede de las diferencias entre activos y ocupados por perfil.

En el año 20 de la semilla 42 se cuentan 28.266.064 activos y 26.694.844 ocupados. Quedan 587.137 vacantes y 1.571.220 personas sin empleo. Una vacante puede requerir otro perfil o estar en otra región. El paro vuelve a subir entre los años 10 y 20 en ambas trayectorias. No se ha fijado un objetivo de desempleo. No se ha aislado estadísticamente el efecto individual de cada fórmula.

## 6. Inversión extranjera

En el diagnóstico inicial con la semilla 42 hubo 11 proyectos en veinte años, cuatro aperturas y 153 meses con el único hueco ocupado. La Fase 7.1 comparte un límite de representación calculado con PIB real, empleo y tejido empresarial. La referencia de 68 empresas vivas puede variar con la economía. El techo de cada actividad va de dos a diez, sujeto a relevancia. La escala admite de uno a cuatro proyectos concurrentes y esperas de dos a cinco meses. En las dos campañas se observaron dos simultáneos. Deben diferir tanto la región como la actividad.

- La probabilidad base de examinar una oportunidad es 6,7 % al mes. Los acuerdos comerciales aportan 0,8 puntos y los embargos restan 1,2 por acuerdo activo, junto con estabilidad y perturbaciones. Examinar una oportunidad no garantiza encontrarla. Se exige estabilidad receptora de al menos 40 para nuevos estudios, financiación de origen, tecnología, legalidad, rentabilidad, escala y disponibilidad de al menos el 40 % de los perfiles previstos.
- El máximo de referencia por proyecto es 0,95 miles de millones a precios de inicio. Cada desembolso compite con otros usos de capital, trabajo y materiales. La eficiencia limita la partida mensual. Los últimos pagos comprometidos se agrupan tras las obras aprobadas y antes del resto de inversión empresarial. Se excluyen expedientes cerrados.
- Cuatro cierres bloqueados o el exceso del plazo de 36 meses pueden producir desistimiento. La viabilidad de una apertura ya realizada distingue necesidad de financiación externa y capacidad de sostenerse con caja y beneficio local. Se exige rentabilidad anualizada de al menos 4 % del activo y caja equivalente a una doceava parte de la deuda para resistir la perturbación financiera. Los impedimentos jurídicos, comerciales y técnicos siguen vigentes.
- En una ejecución intermedia de 30 años la semilla 42 agotó las 75 plazas disponibles. Una copia con espacio libre sí encontraba una entrada. Se espació la revisión de promociones nacionales cerca del techo mediante la fracción de plazas libres y el intervalo ordinario de seis meses. La decisión es reproducible por fecha y semilla. No hay reserva de plazas ni cuota anual por procedencia.

En la campaña final de 50 años hubo 21 proyectos y 19 aperturas, frente a las 17 aperturas de la ejecución intermedia. Las 19 se alcanzaron ya en el año 30. Después hubo un desistimiento al 73 % y un proyecto todavía en curso. El último ejercicio recibe 1,245 miles de millones de USD. En la semilla 731, las 16 implantaciones siguen operativas en el año 30 con estabilidad 25 y sin nuevas entradas ese año. **La saturación y los intervalos largos entre aperturas siguen siendo posibles.**

[Identidad, etapas y límites](comercio-y-economia-mundial.md#seccion-inversion-extranjera)

## 7. Ciclo empresarial

Una empresa pequeña o debilitada puede perder visibilidad, conservar su actividad y regresar. Se revisan dificultades a partir de cinco cierres adversos y relevancia a partir de catorce. A partir de 26, un cierre necesita además deterioro financiero persistente, deuda excesiva o falta de capacidad. La recuperación exige seis meses favorables y la escala pertinente. Se conserva la identidad y el historial de la dirección.

El cierre efectivo de actividad ordinaria retira en el siguiente corte el 38 % de la capacidad atribuida, o el 62 % con fallos de financiación. Una deslocalización retira el 65 %. El resto vuelve al agregado y se ajustan las cuotas de los demás titulares. Los activos físicos individualizados mantienen su ciclo. Estas fracciones son simplificaciones configuradas en el motor.

En una prueba de insolvencia inducida de la rama textil se comparó la misma partida con y sin la retirada pendiente. Un cierre después se observaron 4,609 frente a 4,845 unidades de capacidad del modelo y 62.755 frente a 64.687 puestos. Tras cinco cierres adicionales, 62.729 frente a 65.746. La prueba de regresión comprueba el primer corte, el guardado y la ausencia de una segunda retirada. Las personas pueden volver a contratarse por el procedimiento laboral habitual.

## 8. Financiación

El crédito comercial provisional considera activo, estabilidad, capacidad de servicio y deuda viva. El máximo bruto es el 75 % del activo. El flujo de caja limita la devolución y una pérdida sin cubrir deteriora los activos. Las ayudas, préstamos públicos, intereses y recuperaciones conservan sus asientos. La propiedad pública por sí sola no sufraga pérdidas. En las campañas sin intervención la deuda empresarial agregada disminuye con fuerza, hasta 4,36 miles de millones en el año 50. Las empresas rentables tienden a financiarse con recursos propios. Falta representar la demanda ordinaria de crédito a largo plazo. [Cuentas empresariales](empresas.md)

## 9. Capacidad constructiva y frentes · B

La cuota fija del 23 % se sustituye por una capacidad regional por cualificación. Se usa plantilla ya ocupada en construcción, pedidos, capacidad ociosa, inversión reciente y un índice de equipo entre 0,45 y 1,65 derivado de capital, productividad e insumos. La parte movilizable oscila entre 12 % y 54 %. El resto sigue atendiendo actividad ordinaria. La cartera financiada influye en la demanda, las vacantes y la reinversión. La formación y la movilidad siguen en el motor laboral.

Cada región conserva su parte del trabajo, personas-mes, avance, gasto, cobertura y motivo del retraso. El progreso agregado pondera los frentes por su parte del proyecto. La estimación combina 55 % de ritmo anterior y 45 % del avance reciente y espera al último frente. Una paralización sin ritmo fiable deja la fecha en suspenso. Se requiere completar todos los tramos para poner en servicio la obra.

La regresión con tres territorios deja uno sin plantilla y otro con suministro parcial. Comprueba que se trabaja donde es posible, el gasto total coincide con los frentes y la vía sigue fuera de servicio. El ensayo de veinte años de la sección 13 comprueba el aumento del empleo y la capacidad movilizable bajo demanda sostenida. [Motor común de obras](construccion-infraestructuras.md#capacidad-constructiva-y-frentes)

## 10. Iniciativas · C

La revisión mensual conserva la observación original y actualiza la evaluación vigente aunque no se envíe un segundo aviso. Se guardan hasta doce cambios significativos, además de la apertura. Se anotan cambios de responsable, tipo, título o acción, la vuelta del seguimiento, variaciones de cinco puntos de prioridad y cortes de seis meses. Una vacante puede dejar en suspenso la acción. La comunicación anterior mantiene su texto, referencias y fecha.

Se permiten diez expedientes abiertos, dos plazas para prioridades de al menos 73 y dos envíos por revisión, con un mínimo de 60 para el segundo. La repetición de una propuesta espera seis meses y exige nueva información relevante. Se conservan como máximo 48 cerrados de los últimos 36 meses. La prueba sigue un déficit del 12 al 33 y al 48 %, verifica la actualización durante el silencio del canal, vuelve a cargar y comprueba la resolución tras la recuperación.

Trabajo compara la escasez de perfiles con el paro, Ciencia detecta dependencia de componentes, Economía puede señalar una oportunidad exportadora o advertir de la presión turística e Industria propone estudiar reservas. Coinciden con demandas empresariales y sociales que pueden tener intereses opuestos. La acción disponible remite al sistema competente. [Expedientes y recomendaciones](iniciativa-y-demandas.md)

## 11. Acontecimientos, medios y consecuencias políticas

Se amplía el calendario común con oportunidades y pérdidas de mercados, cambios de demanda, incidencias territoriales, congresos, muestras culturales y reconocimientos de personas y empresas. La retirada o fallecimiento de perfiles simulados usa la gestión de personal y sus relevos. Los titulares internacionales de referencia quedan al margen de esas salidas ficticias. Hay noticias informativas sin modificación automática del PIB o de la popularidad.

Se combinan variantes reproducibles, contexto y los últimos 40 titulares para reducir repeticiones. En el diagnóstico de veinte años con la semilla 42 se contaron 4556 noticias, 1520 titulares distintos y hasta 74 repeticiones de un mismo título. Ahora hay 4743 noticias, 2507 titulares distintos y un máximo de 24. Más variedad de texto no implica por sí sola más variedad de decisiones.

Los cambios de estado de proyectos, instalaciones y vías se incorporan a la cobertura enlazada y a la cola común de repercusiones. La entidad, el cambio y el mes evitan reiteraciones del mismo aviso. Se mantienen los canales públicos y privados de empresas, acuerdos y agenda. La negativa privada a una petición puede cambiar la relación sin producir una noticia. Las pruebas verifican también el arancel, la reacción diferida tras recarga y posturas contrapuestas. La revisión alcanza las actuaciones económicas afectadas. No se ha certificado individualmente cada actuación gubernamental del juego.

[Catálogo](acontecimientos.md) · [Repercusiones y límites de la memoria política](presidencia-y-sociedad.md)

## 12. Indicadores y lectura

**Indicadores → Economía** permite comparar los seis sectores o aislar uno. Se puede cambiar entre peso en el VAB, VAB real anualizado, empleo, inversión, exportaciones e importaciones. Se ajustan escala, unidades y valores consultables. Se omiten periodos sin desglose. La variación de parados se explica con activos y ocupados, las ventas exteriores con los mayores cambios por sector y la inflación con las presiones calculadas antes de límites. Estas diferencias no demuestran causalidad política.

Comercio muestra la oferta y las necesidades de cada bien, incluidas las ramas ausentes. Las implantaciones explican el obstáculo observado. El expediente de obra indica el frente y los recursos que condicionan su avance. Los enlaces conducen a las fichas correspondientes. [Indicadores y gráficos](interfaz.md#seccion-indicadores-y-graficos) · [Interfaz](interfaz.md)

## 13. Comparación de campañas

### Método y referencia

Se avanzó desde enero de 2027 con el calendario diario, elecciones y agenda. El arnés atiende las votaciones pendientes y sus resultados. No aplica una estrategia económica diseñada para maximizar el empleo ni garantiza que el jugador conserve el Gobierno. Dos semillas llegan a 30 años y la 42 continúa hasta 50. Los cortes de una misma trayectoria comparten su pasado. Cada fila corresponde al 1 de enero posterior al ejercicio indicado. Los importes se expresan en miles de millones de USD salvo indicación distinta.

**Fase 7 → Fase 7.1.** Los valores de partida proceden del [informe original](fase-7.md). El PIB real es anualizado a precios de 2027. La inversión y el aporte exterior son flujos corrientes del último ejercicio. Las aperturas se cuentan desde el inicio.

| Semilla | Año | Paro % | PIB real | Empleo | Inversión | Aporte exterior | Aperturas |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 10,91 → 10,03 | 1770,00 → 1786,38 | 22.818.512 → 22.997.281 | 31,247 → 32,300 | 0,526 → 0,522 | 0 → 0 |
| 42 | 5 | 6,51 → 5,75 | 2015,10 → 2020,76 | 24.683.342 → 24.744.241 | 36,957 → 43,432 | 0,111 → 0,090 | 2 → 4 |
| 42 | 20 | 15,45 → 5,56 | 2334,54 → 2455,35 | 25.428.995 → 26.694.844 | 36,708 → 70,333 | 0,000 → 1,558 | 4 → 15 |
| 731 | 1 | 10,91 → 10,06 | 1770,90 → 1787,00 | 22.819.096 → 22.988.309 | 29,288 → 31,284 | 0,000 → 0,439 | 0 → 0 |
| 731 | 5 | 7,17 → 6,01 | 1999,12 → 2012,49 | 24.501.408 → 24.642.408 | 37,067 → 43,493 | 0,443 → 0,823 | 2 → 4 |
| 731 | 20 | 15,71 → 6,33 | 2326,26 → 2423,49 | 25.333.779 → 26.371.634 | 36,679 → 58,117 | 0,000 → 0,000 | 3 → 16 |

### Actividad y precios

El VAB sectorial es real y anualizado. El deflactor es un factor respecto al precio de partida. La inflación y el crecimiento exterior son tasas del último cierre. El crecimiento exterior se pondera por PIB y excluye al jugador.

| Semilla | Año | PIB real | PIB nominal | Deflactor | Inflación % | Crec. exterior % | VAB industrial | VAB alta tecnología |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 1786,38 | 1853,83 | 1,038 | 3,66 | 1,98 | 199,83 | 55,74 |
| 42 | 5 | 2020,76 | 2431,99 | 1,204 | 3,71 | 2,77 | 221,82 | 62,25 |
| 42 | 10 | 2244,19 | 3266,59 | 1,456 | 4,01 | 3,23 | 240,98 | 67,81 |
| 42 | 20 | 2455,35 | 5262,74 | 2,143 | 3,85 | 3,43 | 205,98 | 57,62 |
| 42 | 30 | 2851,59 | 9069,79 | 3,181 | 3,83 | 3,03 | 228,60 | 63,85 |
| 42 | 50 | 3406,48 | 23.974,87 | 7,038 | 4,27 | 3,40 | 267,26 | 75,75 |
| 731 | 1 | 1787,00 | 1856,85 | 1,039 | 3,91 | 3,05 | 199,71 | 55,97 |
| 731 | 5 | 2012,49 | 2430,91 | 1,208 | 3,74 | 3,16 | 221,10 | 62,09 |
| 731 | 10 | 2234,55 | 3256,22 | 1,457 | 3,87 | 3,35 | 238,98 | 67,61 |
| 731 | 20 | 2423,49 | 5135,23 | 2,119 | 3,88 | 3,29 | 205,01 | 57,23 |
| 731 | 30 | 2781,42 | 8644,65 | 3,108 | 3,85 | 3,49 | 224,12 | 62,69 |

### Cohortes y movimientos

La dependencia demográfica se calcula aquí como menores de 16 más personas de 65 o más por cada cien de 16 a 64. Los movimientos se refieren al último ejercicio. Se cuenta cada traslado interno una vez. En la semilla 42, los mayores pasan de 10,64 a 16,66 millones y el saldo natural sigue siendo negativo. La inmigración neta sostiene el crecimiento observado.

| Semilla | Año | Habitantes | Menores | 16 a 64 | 65 o más | Dependencia % | Nacimientos | Defunciones | Llegadas exteriores | Salidas exteriores | Traslados internos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 49.900.068 | 6.726.540 | 32.531.204 | 10.642.324 | 53,39 | 321.345 | 445.514 | 1.152.793 | 747.178 | 76.369 |
| 42 | 5 | 51.756.505 | 6.708.567 | 33.564.487 | 11.483.451 | 54,20 | 331.382 | 476.707 | 1.283.689 | 740.914 | 52.110 |
| 42 | 10 | 53.678.391 | 6.717.273 | 34.552.432 | 12.408.686 | 55,35 | 341.146 | 510.975 | 1.309.312 | 761.761 | 44.018 |
| 42 | 20 | 56.921.173 | 6.833.088 | 36.152.497 | 13.935.588 | 57,45 | 357.257 | 567.781 | 1.300.513 | 810.940 | 40.989 |
| 42 | 30 | 59.348.445 | 6.972.700 | 37.290.572 | 15.085.173 | 59,15 | 368.755 | 610.521 | 1.306.322 | 844.446 | 40.880 |
| 42 | 50 | 62.951.646 | 7.258.737 | 39.034.743 | 16.658.166 | 61,27 | 386.154 | 669.406 | 1.329.484 | 889.186 | 43.150 |
| 731 | 1 | 49.897.714 | 6.726.209 | 32.529.385 | 10.642.120 | 53,39 | 321.330 | 445.509 | 1.150.876 | 747.605 | 76.540 |
| 731 | 5 | 51.710.762 | 6.702.297 | 33.529.836 | 11.478.629 | 54,22 | 331.055 | 476.492 | 1.274.194 | 742.558 | 53.590 |
| 731 | 10 | 53.601.935 | 6.707.180 | 34.496.834 | 12.397.921 | 55,38 | 340.626 | 510.519 | 1.300.313 | 762.911 | 46.160 |
| 731 | 20 | 56.715.904 | 6.806.601 | 36.006.975 | 13.902.328 | 57,51 | 355.885 | 566.353 | 1.279.642 | 813.957 | 40.276 |
| 731 | 30 | 58.893.156 | 6.915.011 | 36.975.566 | 15.002.579 | 59,28 | 365.735 | 607.093 | 1.267.492 | 849.427 | 39.603 |

### Empleo y capacidad de trabajo

Las vacantes suman los tres perfiles. El personal movilizable es la bolsa regional conjunta previa a la asignación. Forma parte de la plantilla del sector.

| Semilla | Año | Activos | Ocupados | Paro % | Vacantes | PIB real por ocupado en USD | Empleo en construcción | Personal movilizable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 25.560.702 | 22.997.281 | 10,03 | 589.372 | 77.678 | 1.448.428 | 406.001 |
| 42 | 5 | 26.254.552 | 24.744.241 | 5,75 | 645.250 | 81.666 | 1.478.859 | 385.161 |
| 42 | 10 | 26.962.992 | 25.806.360 | 4,29 | 704.860 | 86.963 | 1.459.688 | 376.743 |
| 42 | 20 | 28.266.064 | 26.694.844 | 5,56 | 587.137 | 91.978 | 1.416.265 | 360.536 |
| 42 | 30 | 29.194.680 | 28.005.520 | 4,07 | 749.747 | 101.823 | 1.411.268 | 366.933 |
| 42 | 50 | 30.609.063 | 29.564.211 | 3,41 | 666.550 | 115.223 | 1.225.730 | 299.962 |
| 731 | 1 | 25.559.374 | 22.988.309 | 10,06 | 592.225 | 77.735 | 1.452.745 | 408.421 |
| 731 | 5 | 26.217.028 | 24.642.408 | 6,01 | 633.718 | 81.668 | 1.480.392 | 386.493 |
| 731 | 10 | 26.920.158 | 25.700.539 | 4,53 | 695.776 | 86.946 | 1.463.542 | 379.149 |
| 731 | 20 | 28.153.893 | 26.371.634 | 6,33 | 501.661 | 91.898 | 1.419.029 | 362.405 |
| 731 | 30 | 28.950.099 | 27.362.870 | 5,48 | 694.342 | 101.649 | 1.406.801 | 368.363 |

### Flujos exteriores, turismo e inversión

Se suman bienes y servicios. Las llegadas miden viajes. El gasto en destino incluye residentes y extranjeros. La inversión deflactada aproxima el poder de compra del total anual mediante el índice de fin de ejercicio. La entrada exterior ya está en la inversión. En el año 20 la Fase 7 registraba exportaciones e importaciones de 1371,46 y 1275,89 con la semilla 42 y de 1342,20 y 1286,59 con la 731. El incremento actual de ambos flujos es significativo y conviene contrastarlo con más perfiles antes de calibrar Hacienda.

| Semilla | Año | Exportación | Importación | Saldo | Llegadas turísticas internacionales | Gasto en destino | Inversión | Inversión deflactada | Entrada exterior |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 422,57 | 461,80 | -39,23 | 101.140.057 | 212,63 | 32,30 | 31,12 | 0,522 |
| 42 | 5 | 860,86 | 852,71 | 8,15 | 106.697.939 | 250,93 | 43,43 | 36,09 | 0,090 |
| 42 | 10 | 1316,13 | 1228,38 | 87,75 | 115.383.086 | 326,85 | 52,53 | 36,09 | 1,185 |
| 42 | 20 | 2351,23 | 2088,43 | 262,80 | 127.375.112 | 534,83 | 70,33 | 32,81 | 1,558 |
| 42 | 30 | 3914,67 | 3392,77 | 521,90 | 135.121.825 | 846,00 | 84,78 | 26,65 | 0,000 |
| 42 | 50 | 11.609,36 | 10.060,96 | 1548,40 | 146.390.893 | 2044,23 | 146,34 | 20,79 | 1,245 |
| 731 | 1 | 423,23 | 460,14 | -36,91 | 102.202.516 | 213,27 | 31,28 | 30,11 | 0,439 |
| 731 | 5 | 830,89 | 832,63 | -1,74 | 104.195.479 | 247,02 | 43,49 | 36,01 | 0,823 |
| 731 | 10 | 1299,41 | 1226,63 | 72,78 | 110.944.427 | 316,44 | 52,98 | 36,36 | 1,532 |
| 731 | 20 | 2260,93 | 2075,92 | 185,01 | 115.407.374 | 479,78 | 58,12 | 27,43 | 0,000 |
| 731 | 30 | 3687,70 | 3313,85 | 373,85 | 122.073.673 | 738,92 | 52,07 | 16,75 | 0,000 |

### Empresas y capital

Los activos y la deuda son saldos contables. El beneficio se acumula durante el ejercicio. La capacidad empresarial se expresa en unidades de producción potencial anual del modelo. Las identidades incluyen las históricas. Los proyectos exteriores incluyen los estudios que no llegaron a abrir. Los meses ocupados cuentan meses con al menos un proyecto pendiente desde el inicio.

| Semilla | Año | Activos | Deuda | Beneficio | Capacidad | Identidades | Sin cerrar | Proyectos ext. | Abiertas | En operación | Meses con estudio u obra | Máx. simultáneas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 2169,65 | 477,78 | 164,38 | 1734,51 | 18 | 18 | 2 | 0 | 0 | 8 | 2 |
| 42 | 5 | 2158,70 | 327,08 | 259,57 | 1827,06 | 30 | 30 | 6 | 4 | 4 | 39 | 2 |
| 42 | 10 | 2157,60 | 202,93 | 392,28 | 1938,86 | 44 | 44 | 10 | 8 | 8 | 99 | 2 |
| 42 | 20 | 2293,49 | 77,58 | 741,04 | 2165,55 | 70 | 70 | 17 | 15 | 15 | 216 | 2 |
| 42 | 30 | 2528,09 | 29,63 | 1299,32 | 2366,99 | 75 | 75 | 19 | 19 | 19 | 291 | 2 |
| 42 | 50 | 3350,58 | 4,36 | 3756,24 | 2709,87 | 80 | 79 | 21 | 19 | 19 | 347 | 2 |
| 731 | 1 | 2168,54 | 477,77 | 164,52 | 1734,88 | 17 | 17 | 1 | 0 | 0 | 7 | 1 |
| 731 | 5 | 2144,83 | 327,08 | 260,17 | 1820,58 | 29 | 29 | 5 | 4 | 4 | 47 | 2 |
| 731 | 10 | 2147,52 | 202,79 | 391,85 | 1932,78 | 45 | 45 | 11 | 9 | 9 | 107 | 2 |
| 731 | 20 | 2201,25 | 77,40 | 727,72 | 2133,78 | 69 | 69 | 16 | 16 | 16 | 168 | 2 |
| 731 | 30 | 2321,74 | 29,56 | 1252,58 | 2308,08 | 74 | 74 | 16 | 16 | 16 | 168 | 2 |

### Energía y contexto político

Electricidad, déficit y gas se expresan en TWh del **último mes**, con gas en equivalente energético. Las reservas positivas cuentan depósitos con remanente. No se suman toneladas, MWh y otras unidades. Estabilidad y popularidad son puntuaciones del juego sobre cien.

| Semilla | Año | Electricidad servida | Déficit eléctrico | Gas servido | Reservas positivas | Estabilidad | Popularidad | Posición del jugador |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 26,846 | 0,000 | 33,948 | 51 | 76 | 52,0 | Gobierno |
| 42 | 5 | 29,195 | 0,069 | 39,972 | 52 | 73 | 50,7 | Gobierno |
| 42 | 10 | 31,175 | 0,203 | 44,913 | 53 | 82 | 51,4 | Gobierno |
| 42 | 20 | 35,207 | 0,331 | 45,459 | 48 | 96 | 52,4 | Gobierno |
| 42 | 30 | 36,439 | 2,418 | 45,833 | 45 | 96 | 51,9 | Oposición |
| 42 | 50 | 35,937 | 9,085 | 45,833 | 44 | 90 | 49,3 | Oposición |
| 731 | 1 | 26,825 | 0,000 | 33,747 | 52 | 70 | 50,8 | Gobierno |
| 731 | 5 | 29,112 | 0,036 | 39,060 | 52 | 65 | 49,4 | Oposición |
| 731 | 10 | 31,078 | 0,044 | 43,837 | 53 | 53 | 47,2 | Oposición |
| 731 | 20 | 34,887 | 0,042 | 44,830 | 49 | 39 | 42,0 | Oposición |
| 731 | 30 | 35,671 | 2,068 | 45,598 | 44 | 25 | 38,4 | Oposición |

### Iniciativas, contactos y prensa

Personas y expedientes son registros conservados en el corte. Las noticias y los sucesos se acumulan desde el inicio a partir de los eventos diarios. Los sucesos identificados por el prefijo `suceso-` son un subconjunto. La repetición se mide por coincidencia exacta del titular.

| Semilla | Año | Personas | Expedientes retenidos | Noticias | Titulares distintos | Máxima repetición | Sucesos | Titulares de sucesos distintos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 518 | 10 | 251 | 210 | 5 | 13 | 13 |
| 42 | 5 | 569 | 20 | 1169 | 829 | 8 | 66 | 65 |
| 42 | 10 | 653 | 14 | 2348 | 1454 | 12 | 129 | 121 |
| 42 | 20 | 751 | 14 | 4743 | 2507 | 24 | 261 | 235 |
| 42 | 30 | 785 | 8 | 7122 | 3465 | 35 | 384 | 338 |
| 42 | 50 | 815 | 8 | 11.977 | 5373 | 56 | 641 | 529 |
| 731 | 1 | 518 | 10 | 258 | 218 | 5 | 14 | 14 |
| 731 | 5 | 563 | 15 | 1170 | 814 | 11 | 65 | 61 |
| 731 | 10 | 630 | 7 | 2328 | 1425 | 13 | 125 | 119 |
| 731 | 20 | 701 | 8 | 4687 | 2442 | 27 | 253 | 232 |
| 731 | 30 | 762 | 8 | 7175 | 3414 | 37 | 366 | 328 |

### Cuatro ensayos controlados de veinte años

[compare-exchange.mjs](../scripts/compare-exchange.mjs) aplica 240 cierres económicos mensuales desde la misma semilla 42, sin el recorrido diario de noticias y elecciones. Solo sirve para comparar condiciones iniciales de laboratorio. No añade escenarios jugables ni comprueba si el Parlamento autorizaría las intervenciones forzadas.

- **Abierta** mantiene las condiciones iniciales.
- **Restricciones** aplica un embargo general a los seis primeros mercados industriales de la clasificación inicial.
- **Tecnología** establece tecnología 94, investigación 6, ayuda industrial 5 y becas 3. Es una intervención conjunta.
- **Infraestructuras** prepara hasta doce modernizaciones de autovía de coste 8 cada una, con referencia de 180 meses y perfiles de 3800, 7600 y 1900 trabajadores. Compiten por la financiación y los materiales del modelo.

En el año 20, exportaciones e importaciones se dividen por el deflactor de cierre. Capital exterior y obras suman los desembolsos de los veinte años deflactados mes a mes. Las obras incluyen la inversión ejecutada del conjunto de proyectos.

| Ensayo | PIB real | Paro % | VAB industria | VAB tecnología | Exportación | Importación | Aperturas | Capital exterior acumulado | Obras acumuladas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Abierta | 2441,50 | 5,85 | 205,24 | 56,26 | 1004,63 | 892,70 | 16 | 15,76 | 1,67 |
| Restricciones | 2404,15 | 5,56 | 203,05 | 54,74 | 510,85 | 446,56 | 1 | 0,91 | 1,67 |
| Tecnología | 2533,94 | 8,65 | 233,25 | 81,30 | 1135,13 | 969,50 | 16 | 14,69 | 1,67 |
| Infraestructuras | 2324,24 | 7,46 | 198,90 | 54,02 | 992,74 | 893,05 | 14 | 12,91 | 51,35 |

La orientación media se pondera por la oferta comercializable de cada actividad con cuenta de mercancías. El porcentaje mide la propensión a exportar. Las exportaciones son ventas de la rama deflactadas al cierre del ejercicio. La capacidad efectiva suma el personal movilizable multiplicado por la eficiencia regional. Es una equivalencia de trabajo.

| Ensayo | Año | Orientación industrial % | Orientación tecnológica % | Export. industria | Export. tecnología | Empleo construcción | Personal movilizable | Capacidad efectiva |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Abierta | 1 | 20,45 | 25,58 | 90,37 | 22,22 | 1.446.130 | 406.387 | 395.394 |
| Abierta | 10 | 30,98 | 35,06 | 178,75 | 38,78 | 1.465.679 | 377.571 | 341.377 |
| Abierta | 20 | 26,57 | 29,47 | 159,05 | 34,10 | 1.418.886 | 359.330 | 309.844 |
| Restricciones | 1 | 10,03 | 13,33 | 51,26 | 13,20 | 1.396.943 | 384.049 | 353.305 |
| Restricciones | 10 | 9,41 | 10,46 | 45,48 | 10,08 | 1.412.028 | 353.006 | 302.806 |
| Restricciones | 20 | 9,40 | 9,48 | 53,33 | 10,44 | 1.382.156 | 345.422 | 297.303 |
| Tecnología | 1 | 21,66 | 27,34 | 94,76 | 23,53 | 1.442.723 | 405.482 | 393.861 |
| Tecnología | 10 | 36,77 | 52,26 | 226,56 | 70,70 | 1.435.361 | 372.848 | 341.886 |
| Tecnología | 20 | 32,57 | 52,27 | 201,53 | 77,90 | 1.367.292 | 352.336 | 316.912 |
| Infraestructuras | 1 | 20,40 | 25,56 | 90,05 | 22,21 | 1.465.755 | 455.869 | 414.112 |
| Infraestructuras | 10 | 30,10 | 33,83 | 169,77 | 36,38 | 1.490.800 | 458.991 | 408.818 |
| Infraestructuras | 20 | 30,41 | 33,21 | 185,91 | 38,92 | 1.471.328 | 454.679 | 388.994 |

Las restricciones reducen los flujos y dejan una apertura frente a 16 en la economía abierta. El paro también resulta algo menor, con menos ocupados. La tecnología eleva VAB y ventas de su rama y coexiste con más paro. Las obras elevan el empleo de construcción de 1.418.886 a 1.471.328 y la capacidad efectiva de 309.844 a 388.994. El PIB del ensayo de obras queda por debajo del control. La inversión compite por recursos y este ensayo no mide por separado la rentabilidad de cada corredor.

## 14. Pruebas y recorrido de interfaz

Con Node.js 24.12.0 se ejecutaron los 23 archivos de pruebas. **186 pruebas superadas, ninguna fallida, cancelada u omitida** en 109,71 segundos. Se conservaron las 172 anteriores. Las [14 regresiones nuevas](../src/game/exchange/consolidation.test.ts) cubren demanda sin fábricas, sustitución y balance, especialización, cohortes, empleo, lectura sectorial, frentes independientes, consejo vigente, financiación y cierres, sucesos, repercusiones, arranque tecnológico, reparto de insumos, última partida, competencia por plazas y continuidad de filiales. La suite incluye avance normal y acelerado, comicios, reuniones y persistencia.

- `npm.cmd run lint` ejecutó `tsc --noEmit` sin errores.
- `npm.cmd run build -- --outDir tmp/fase71-build` terminó correctamente en 6,51 s. Vite avisó del paquete principal de 1116,44 kB minificado y 386,56 kB en GZIP, y del tiempo de transformación del complemento de Tailwind. El directorio de prueba está ignorado.
- En las campañas se verificó en cada corte la existencia de doce meses, valores finitos de los agregados revisados, PIB mundiales no negativos, igualdad de traslados interiores, evolución poblacional anual, ocupados por perfil dentro de los activos, activos dentro de la población adulta, noches y gasto, cuotas empresariales y límite de historia mensual del mercado.

### Reproducción en PowerShell desde la raíz

~~~powershell
node --import tsx --test (rg --files src -g '*.test.ts')
npm.cmd run lint
npm.cmd run build -- --outDir tmp/fase71-build
$env:MANDATE_YEARS = '50'
node --import tsx scripts/check-exchange.mjs 42
$env:MANDATE_YEARS = '30'
node --import tsx scripts/check-exchange.mjs 731
node --import tsx scripts/compare-exchange.mjs 42
~~~

El [recorrido diario](../scripts/check-exchange.mjs) emite una línea JSON por corte. Para reproducir las medidas de memoria conviene ejecutar una semilla por proceso. El tiempo puede variar por concurrencia, carga del equipo y recolección de memoria.

### Navegador

Se preparó una partida local de prueba con la semilla 42, ocho cierres, una planta solar en Andalucía, una implantación y expedientes. Se guardó y se cargó mediante **Continuar**. Se observó el avance en septiembre de 2027 y se pausó la partida. Se usaron vistas de escritorio de 1366 × 768 y 1600 × 900.

- En Economía se cambió la magnitud a inversión ejecutada y el filtro a alta tecnología. En Empleo la variación de −45.985 parados correspondía a 44 activos más y 46.029 ocupados más.
- En Comercio se abrió Semiconductores con producción propia cero y compras positivas. Se siguió un proveedor a Estados Unidos. En Turismo se llegó a la ficha general de Andalucía y se comprobaron sus datos de turismo e inversión.
- En Inversión se abrió la ficha de Pragati Tours Group, con origen en India, sede prevista en Valencia y 103,92 millones de USD ejecutados. Se consultó su noticia en la crónica.
- Desde Obras públicas se abrió el proyecto de Industria y se comprobaron el avance territorial, 1012 de 2970 personas-mes, 34,1 % y 15,3 de 45 millones de USD. En la bandeja privada se contrastó la recomendación inicial de julio sobre Baleares con su revisión de septiembre.

No se observaron errores de consola en el recorrido. La comprobación de interfaz precedió a los últimos ajustes internos de promoción y continuidad empresarial, validados después por las pruebas y campañas. No se midieron fotogramas por segundo ni se recorrieron todas las combinaciones de ventanas, resoluciones y decisiones.

## 15. Rendimiento

El tiempo acumulado de Node incluye los controles de los cortes anteriores y excluye la interfaz. El heap es la memoria ocupada de JavaScript en el instante de la muestra. RSS es el pico de memoria residente del proceso desde su arranque. Un MiB equivale a 1.048.576 bytes. La prueba mantiene contadores de titulares para el informe fuera de la partida.

| Semilla | Año | Reloj acumulado en s | Heap en MiB | Pico RSS en MiB | Bytes | Guardado en ms | Lectura |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 2,68 | 151,7 | 317,6 | 907.819 | 122,3 | Sí |
| 42 | 5 | 13,47 | 92,7 | 439,9 | 1.348.535 | 155,6 | Sí |
| 42 | 10 | 28,94 | 124,3 | 484,5 | 1.583.911 | 191,0 | Sí |
| 42 | 20 | 73,38 | 192,0 | 518,6 | 2.125.271 | 255,6 | Sí |
| 42 | 30 | 120,60 | 166,8 | 601,2 | 2.547.119 | 280,1 | Sí |
| 42 | 50 | 230,49 | 77,6 | 610,6 | 3.357.675 | 398,6 | Sí |
| 731 | 1 | 2,70 | 153,8 | 311,3 | 909.171 | 126,2 | Sí |
| 731 | 5 | 13,62 | 122,2 | 461,9 | 1.335.039 | 163,7 | Sí |
| 731 | 10 | 28,48 | 131,4 | 492,8 | 1.575.495 | 178,9 | Sí |
| 731 | 20 | 69,92 | 187,1 | 520,6 | 2.120.647 | 249,2 | Sí |
| 731 | 30 | 115,38 | 68,2 | 535,4 | 2.545.943 | 289,0 | Sí |

A veinte años, los tiempos de referencia fueron 67,13 y 59,70 s. Los actuales son 73,38 y 69,92 s, un 9,3 % y un 17,1 % más en estas ejecuciones. Los dos procesos finales corrieron en paralelo y coincidieron parcialmente con otras comprobaciones. Se añadieron controles de integridad, memoria y titulares. Es una diferencia observada de extremo a extremo. Atribuirla íntegramente al motor requeriría repetir ambos códigos en condiciones de carga idénticas.

Se reutilizan los datos del último cierre para calcular demanda, se agrupan pedidos empresariales y solo se copian las filas afectadas al cambiar los excedentes. Los cortes de mercado guardan 24 meses de detalle resumido y agregados anuales. Las empresas y las identidades históricas se conservan. El crecimiento de la memoria y de los guardados merece seguimiento antes de ampliar el número de agentes.

## 16. Guardados

Las once escrituras y lecturas de campaña completaron la comprobación de fecha y la igualdad del contenido serializable de mercados, empresas e iniciativas. Se utilizaron las funciones reales de campaña con almacenamiento aislado en memoria. Los bytes incluyen la codificación de la cadena almacenada. El tiempo de guardado corresponde a una escritura por corte. La duración de lectura no se cronometró por separado.

En veinte años los tamaños pasan de 1.925.015 a 2.125.271 bytes y de 1.916.679 a 2.120.647 bytes, un aumento aproximado del 10,4 % y el 10,6 %. Los tiempos anteriores de escritura eran 217,0 y 233,3 ms. En la prueba de estrés se alcanzan 3.357.675 bytes y 398,6 ms. Puede percibirse una pausa al guardar. La recarga de la campaña breve en navegador aporta una comprobación independiente. No se ha medido la cuota real de cada navegador con una partida de cincuenta años ni se han migrado historiales antiguos.

## 17. Poder, corrupción, Justicia y patrimonio

La [visión](vision.md), los [principios](principios-diseno.md), las [decisiones](decisiones.md), las [directrices](../AGENTS.md) y el [roadmap](roadmap.md) incorporan la dimensión personal del poder. D-113 a D-116 recogen la consolidación. D-117 a D-120 registran diseño aprobado para el futuro. D-121 identifica cuestiones abiertas.

El [documento de diseño](poder-corrupcion-y-patrimonio.md) separa hechos, pruebas, conocimiento público y estado judicial. Distingue corrupción real y percepción de hechos acreditados, consecuencias materiales de actuaciones secretas, autonomía individual, favores y conflictos de interés. Contempla Justicia constitucional, fortuna por persona, remuneración votada, cuentas separadas y bienes en la ficha personal. **El juego aún no ejecuta esos sistemas.** El indicador actual conserva su función provisional.

## 18. Pendientes conservados

- **Construcción e iniciativas.** B y C se cierran dentro del [alcance regional y de seguimiento](roadmap.md#deuda-técnica). La maquinaria individual, los expedientes ilimitados y la memoria electoral detallada quedan fuera. Sigue abierta la claridad de los avisos de nuevas empresas en momentos de alta carga informativa.
- **Economía.** Fiscalidad y deuda definitivas, financiación avanzada, insolvencia formal, absorciones, reestructuraciones, titularidad completa de instalaciones y árbol tecnológico.
- **Sociedad y poder.** Competencias, procedimientos, pruebas, visibilidad, importes, valoración, venta y confiscación de bienes. La legislación ordinaria y los efectos sobre intención de voto requieren su propio diseño.
- **Territorio y mundo.** Perfiles adicionales, acuerdos avanzados, intercambios entre terceros, detalle energético, presión residencial del turismo y rediseño artístico.

## 19. Limitaciones de la evaluación

Dos semillas y cuatro ensayos muestran mecanismos y diferencias, sin validar estadísticamente el equilibrio del conjunto. Las cohortes son amplias, el deflactor es común y la maquinaria se aproxima con productividad y capacidad. Las relaciones entre insumos son selectivas. El PIB se basa en el VAB y los excedentes reducen ingresos y pedidos, sin una contabilidad completa de existencias.

Conviene vigilar el descenso de la deuda empresarial, el aumento de los flujos comerciales brutos, los periodos sin nuevas aperturas, la inversión real y el déficit eléctrico. En el último mes del año 50 faltan 9,085 TWh frente a 35,937 TWh atendidos. Es una campaña sin estrategia de ampliación energética dirigida. No demuestra que la escasez sea inevitable. La conservación de series anuales e identidades sigue aumentando el tamaño de partida y las noticias aún repiten algunas plantillas.

## 20. Recomendaciones para la Fase 8

1. Crear un libro de Hacienda con fecha, competencia, origen, destino, unidad y referencia a cada hecho. Conciliar saldo inicial, cobros, pagos, financiación y saldo final. Mantener compromisos separados de la ejecución.
2. Integrar primero los asientos ya existentes de sociedades, aranceles, dividendos, ayudas, préstamos, amortizaciones y obras. Validar que el mismo desembolso no aparece en dos partidas y separar principal e intereses.
3. Probar presupuesto insuficiente, retrasos regionales, reducción de ingresos exteriores y crisis energética. Comparar cohortes, empleo, capacidad y deuda con los cortes anteriores. Ampliar el número de semillas antes de fijar objetivos de equilibrio.
4. Medir el coste de guardado de campañas largas en navegador y la evolución del tamaño por módulo antes de incorporar nuevos históricos. Conservar la posibilidad de consultar quién decidió, qué se anunció, qué se pagó y qué se consiguió.
5. Reservar referencias contables para el futuro sueldo, multas y recuperación de fondos. Mantener separada la fortuna personal hasta que estén aprobados los instrumentos legales y sus contrapartidas.
