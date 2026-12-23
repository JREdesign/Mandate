# Fase 7 · Comercio, turismo, inversión extranjera y evolución mundial

**Revisión local del 12 de diciembre de 2026.** La base es la Fase 6.1, revisión `2c2c37d`. España sigue siendo el único país jugable y el inicio sigue siendo el 1 de enero de 2027. Las cifras de campaña de este informe son resultados de simulación. El equilibrio a largo plazo sigue abierto.

## Dónde probarlo

1. Iniciar una partida y avanzar hasta el **1 de febrero** para ver enero en **Indicadores → Comercio**, **Turismo** e **Inversión**. Avanzar al 1 de marzo para comparar dos meses. Los gráficos anuales comienzan con el primer ejercicio cerrado.
2. En Comercio, seleccionar un suministro como el gas, revisar el principal proveedor, los volúmenes y los precios, y abrir su ficha. Tramitar una propuesta y comprobar el anuncio, la fecha de aplicación y los cierres posteriores.
3. En Turismo, contrastar las regiones por llegadas, gasto y ocupación. Abrir la ficha del destino para consultar plazas, saturación, estancia y accesibilidad. Comparar invierno y verano.
4. En Inversión, distinguir proyectos y desembolsos. Al surgir una implantación, abrir la ficha de su empresa y comprobar origen, dirección, sede, etapa y empleo. La aparición de una empresa depende del mercado y de la semilla. Una destacada en actividad usa el maletín blanco sobre morado.

## Sistemas y decisiones técnicas

| Sistema | Implementación e integración |
| --- | --- |
| [Mundo y datos nacionales](comercio-y-economia-mundial.md#escenario-y-fuentes) | El motor separa por identificador la simulación detallada de los 238 perfiles extranjeros del atlas. Usa el catálogo de población, PIB, tecnología y estabilidad y añade desarrollo, empleo, seis capacidades sectoriales, recursos, acceso, atractivo, fondos de inversión y relación. El escenario distingue especializaciones, proveedores, red eléctrica y mercados emisores de visitantes. |
| [Comercio y precios](comercio-y-economia-mundial.md) | La liquidación común enlaza ventas regionales, costes de acceso, disponibilidad, demanda, previsión de precios y sustitución de proveedores. Los balances físicos existentes fijan cantidades. Los envíos interiores se cuentan una vez y el PIB procede del VAB y los impuestos netos. El saldo exterior y las entradas de capital se mantienen separados del Tesoro. |
| Gobierno | Acuerdos comerciales y de suministro, aranceles y embargos se someten a los controles de autoridad, compatibilidad y compromisos. Se distinguen admisibilidad, respuesta, entrada en vigor, cancelación y vencimiento. El dictamen europeo y el ingreso fiscal por arancel son simplificaciones provisionales. |
| [Turismo](comercio-y-economia-mundial.md#seccion-turismo) | Diecinueve perfiles territoriales distinguen temporadas, alojamiento y tipos de destino. Las noches consumen plazas, agua y electricidad. El gasto alimenta actividades existentes y los viajes internacionales entran en la balanza de servicios. El atractivo se adapta progresivamente. |
| [Inversión y cuotas](comercio-y-economia-mundial.md#seccion-inversion-extranjera) | Se sustituye el máximo de una empresa por actividad por un límite según dimensión, empleo, capacidad e interés estratégico, con máximo configurable de cinco por actividad y 68 vivas en conjunto. Las cuotas se concilian con el tejido residual. Una única identidad sigue el estudio, la decisión, ejecución, apertura y posible salida. Se distinguen capital recibido, inversión realizada, dividendos y retirada. |
| [Acontecimientos](acontecimientos.md) | Once clases nacionales y nueve internacionales amplían las tiradas deterministas originales. Incluyen prospecciones, revisiones de reservas, hallazgos culturales, llegadas de personalidades, accidentes, clima, avances, crisis, cambios de demanda y cortes de proveedores. La entidad afectada, su estado y el tiempo desde el último suceso condicionan el efecto. |
| [Política y sociedad](presidencia-y-sociedad.md) | Las observaciones de Economía, Exteriores y direcciones empresariales usan el registro de iniciativas, las citas y los mensajes privados. Las noticias públicas enlazan entidades. La cola de repercusiones diferencia expectativas y resultados, actores y colectivos, relaciones personales, satisfacción y popularidad. |
| [Indicadores y gráficos](interfaz.md#seccion-indicadores-y-graficos) | Tres secciones nuevas y siete existentes comparten componentes React y SVG, periodos disponibles y desglose textual. Siete carteras consultan los mismos mercados. Las fichas de región, país y empresa incorporan los datos aplicables. Se mantiene la navegación y la simbología del mapa. |

El [orden mensual](arquitectura.md#orden-mensual-desde-la-fase-7) utiliza el cierre anterior para evitar que las previsiones de demanda y la producción se alimenten mutuamente dentro del mismo cálculo. La inversión financiada entra en producción después de la ejecución. Se reutilizan calendario, Constitución, economía, recursos, obras, transporte, empresas, generador de identidades, medios, relaciones, referencias, almacenamiento y compresión. No se han añadido dependencias ni servicios externos en tiempo de juego.

Las fichas de [fuentes económicas](comercio-y-economia-mundial.md#escenario-y-fuentes) y [turísticas](comercio-y-economia-mundial.md#seccion-turismo-punto-de-partida-y-estimaciones) distinguen referencias de Enagás, Red Eléctrica, INE, FMI, UN Comtrade y normativa europea de las estimaciones propias. La conversión de divisa, los pesos de rutas, las especializaciones, los perfiles turísticos y las respuestas de los actores son parámetros de juego.

## Verificación reproducible

Desde la raíz, en PowerShell con Node y las dependencias del proyecto disponibles, se ejecutaron estas comprobaciones.

```powershell
npm.cmd run lint
node --import tsx --test (rg --files src -g '*.test.ts')
npm.cmd run build -- --outDir tmp/fase7-build
node --import tsx scripts/check-exchange.mjs
```

- TypeScript terminó correctamente. La última ejecución completa registró **172 pruebas aprobadas**, cero fallidas, omitidas o canceladas, en 124,66 segundos. Incluye diez [pruebas específicas](../src/game/exchange/exchange.test.ts) y las comprobaciones previas de calendario, economía, obras, recursos, instituciones, empresas, identidades, opinión y mapa.
- Vite generó el cliente con 1.859 módulos. Avisó del uso de `__dirname` en la configuración ante un futuro cambio de cargador y del tamaño del paquete principal, 1.089,87 kB minificado y 377,23 kB con GZIP.
- La comparación de 90 días a ritmo ordinario y por avance mensual acelerado, con serialización en los cortes, produjo los mismos datos de mercados y empresas. La equivalencia de ambos modos no se midió durante los veinte años completos.

### Casos controlados separados

Las pruebas provocan situaciones concretas fuera de las campañas prolongadas. Los ejemplos cuantitativos adicionales parten de la semilla 42 y usan el cierre económico directo.

| Caso | Resultado observado |
| --- | --- |
| Pérdida de un proveedor | Argelia representaba el 33,83 % del volumen de gas importado. Las entregas argelinas pasaron a cero. La escasez fue del 20,33 %, 1,66 % y 0 % en los tres cierres siguientes. El coste pasó de 37,44 a 46,58 EUR/MWh en el primer cierre y seguía en 43,01 en el tercero. Con todos los proveedores afectados, las compras fueron cero. |
| Nuevo yacimiento | Una prospección simulada añadió 4.695 t de petróleo crudo estimado en La Rioja. El depósito conservó coordenadas y reservas al serializar, sin instalación extractiva automática. |
| Hallazgo y turismo | Tras cinco cierres, Aragón registró un atractivo de 74,69 y 170.083 llegadas internacionales frente a 68,83 y 167.417 en el control. También se verificaron las curvas opuestas de Baleares y Canarias, la capacidad por días y el tratamiento del gasto. |
| Implantación | El estudio controlado de Gestum Diensten, de origen neerlandés, se abrió en febrero de 2027. La empresa empezó a operar en Madrid en abril de 2028 con 949,97 M USD ejecutados y 4.716 ocupados atribuidos a su cuota. Se verificaron identidad, residencia, petición privada y conservación al recargar. |
| Desistimiento y deslocalización | La prohibición de actividad privada antes de la ejecución llevó al desistimiento sin desembolso. El deterioro sostenido de la relación tras la apertura produjo retirada y dejó la empresa sin capacidad local. |
| Dos firmas en biotecnología | Se promovieron dos destacadas en Cataluña y se cerró una. Las cuentas comprobaron cuotas, empleo, capacidad, activos, deuda, caja, facturación, resultado e inversión. |
| Personalidades | Una llegada generó identidad, nacionalidad de origen, residencia en España, categoría y referencias persistentes. Se descartó un accidente portuario con Madrid como objetivo. |
| Acuerdos y autoridad | Se aceptó un acuerdo comercial con Estados Unidos y se rechazó el suministro interrumpido. Se probaron un conflicto dentro del mercado único, la falta de cauce legislativo, el embargo, el aplazamiento de efectos del arancel, su cancelación y el ingreso fiscal único. |
| Reacciones | Con el arancel, los consumidores y las empresas reaccionaron en sentidos opuestos y la valoración del dirigente extranjero cambió. Tras recargar y resolver de nuevo, el historial y la popularidad conservaron una sola repercusión. Rechazar una solicitud privada de la dirección cambió la relación sin producir noticia. |
| Iniciativas | En seis cierres directos con revisión de iniciativas aparecieron alertas de presión en Canarias y Baleares y una recomendación sobre el suministro de estaño. |

### Campañas completas con calendario diario

[check-exchange.mjs](../scripts/check-exchange.mjs) avanzó desde enero de 2027 hasta el **1 de enero de 2047** con cada semilla, 7.305 días por recorrido. Resolvió los plenos con las funciones de juego. No inyectó las situaciones anteriores ni eligió una política comercial. Los cortes de uno, cinco y veinte años corresponden al 1 de enero de 2028, 2032 y 2047. En cada uno se comprobaron doce meses, valores finitos, PIB nacionales no negativos, límites de plazas, gasto y cuotas. Se guardó y se volvió a cargar con las funciones de campaña y almacenamiento aislado en memoria. Las seis recargas conservaron la fecha y los datos serializados de mercados y empresas.

**Magnitudes al cierre.** El PIB se expresa en miles de millones de USD anualizados. Ocupación en personas. El crecimiento exterior es la media de tasas de los demás países ponderada por su PIB.

| Semilla | Años | PIB real | PIB nominal | Ocupados | Paro % | Inflación % | Crecimiento exterior % |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 1.770,00 | 1.837,26 | 22.818.512 | 10,91 | 3,83 | 2,06 |
| 42 | 5 | 2.015,10 | 2.438,22 | 24.683.342 | 6,51 | 3,75 | 3,06 |
| 42 | 20 | 2.334,54 | 5.126,70 | 25.428.995 | 15,45 | 3,96 | 3,61 |
| 731 | 1 | 1.770,90 | 1.841,03 | 22.819.096 | 10,91 | 3,99 | 3,09 |
| 731 | 5 | 1.999,12 | 2.430,33 | 24.501.408 | 7,17 | 3,86 | 3,34 |
| 731 | 20 | 2.326,26 | 5.142,31 | 25.333.779 | 15,71 | 4,24 | 3,46 |

**Flujos del último ejercicio cerrado.** Importes en miles de millones de USD, llegadas internacionales en viajes. El gasto es el de residentes y visitantes internacionales dentro del país. El aporte exterior ya forma parte de la inversión ejecutada.

| Semilla | Años | Export. | Import. | Llegadas | Gasto | Inversión | Aporte exterior |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 450,901 | 501,046 | 103.218.909 | 215,203 | 31,247 | 0,526 |
| 42 | 5 | 635,237 | 690,213 | 110.510.927 | 259,250 | 36,957 | 0,111 |
| 42 | 20 | 1.371,456 | 1.275,887 | 126.210.559 | 541,525 | 36,708 | 0,000 |
| 731 | 1 | 462,505 | 510,229 | 104.274.225 | 215,946 | 29,288 | 0,000 |
| 731 | 5 | 623,972 | 679,352 | 106.760.157 | 252,915 | 37,067 | 0,443 |
| 731 | 20 | 1.342,197 | 1.286,590 | 124.025.278 | 535,196 | 36,679 | 0,000 |

**Actividad acumulada y coste de ejecución.** Las empresas incluyen todas las identidades registradas, también estudios y cierres. Las aperturas cuentan las implantaciones extranjeras que llegaron a operar. Personas corresponde al directorio completo. Noticias cuenta los eventos devueltos por el avance diario y sucesos identifica su subconjunto del nuevo catálogo. No incluye en ese recuento los titulares añadidos directamente por otros sistemas.

| Semilla | Años | Empresas | Aperturas | Personas | Noticias | Sucesos | Tiempo (s) | Guardado (ms) | Bytes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 42 | 1 | 17 | 0 | 518 | 255 | 15 | 2,41 | 125,2 | 895.043 |
| 42 | 5 | 27 | 2 | 574 | 1.153 | 63 | 13,06 | 154,9 | 1.285.579 |
| 42 | 20 | 65 | 4 | 749 | 4.556 | 239 | 67,13 | 217,0 | 1.925.015 |
| 731 | 1 | 16 | 0 | 517 | 259 | 15 | 2,14 | 107,3 | 896.143 |
| 731 | 5 | 27 | 2 | 558 | 1.157 | 64 | 11,02 | 167,4 | 1.272.271 |
| 731 | 20 | 66 | 3 | 703 | 4.558 | 232 | 59,70 | 233,3 | 1.916.679 |

El tiempo se midió en Node desde el inicio de cada recorrido hasta cada corte, incluidos los controles anteriores. Excluye el renderizado del navegador. La duración del guardado corresponde a una escritura en memoria por corte y los bytes son los de la cadena almacenada, incluida la codificación. La simulación conserva 24 cierres mensuales recientes, agregados anuales y el último detalle por socio y región. Se mantiene la compresión habitual de nivel 1. Estos tiempos dependen del equipo y de la carga. El guardado síncrono de una partida larga puede producir una pausa perceptible.

### Navegador

Se probó una partida nueva a 1.280 × 720, se avanzaron dos meses y se revisaron las tres secciones. En enero la pantalla mostró 34.622,4 M USD exportados, 39.147,7 M USD importados, un saldo de −4.525,3 M USD y una cobertura del 88,4 %. Se comprobó la separación en seis sectores, la aprobación de un acuerdo con Argelia con efecto previsto el 1 de mayo, el bloqueo de la repetición, la noticia enlazada, la ficha del país, la ficha de Canarias, las repercusiones y la navegación de Iberdrola a su sede en Bilbao. El acuerdo permaneció tras volver al menú y recargar.

En una vista temporal aislada con los componentes del juego y 120 cierres mensuales de la semilla 42, los filtros mostraron 2032–2036 y 2027–2036. Se abrieron los siete indicadores anteriores y la ficha de Bakker Handel con sede en Madrid, dirección de nacionalidad neerlandesa y residencia española. Ambas comprobaciones terminaron sin errores de consola observados. No se recorrió manualmente cada reunión, iniciativa, cartera ni combinación de medidas. Las iniciativas y la confidencialidad se comprobaron también mediante pruebas de lógica. No se midieron fotogramas por segundo ni la cuota de almacenamiento de cada navegador.

## Límites y pendientes conservados

- Las dos trayectorias reducen el paro en los cinco primeros años y superan el 15 % en el año veinte pese al aumento de ocupados. Conviene revisar la evolución de la población activa frente a la creación de puestos. La inversión extranjera es intermitente y en ambas campañas el aporte de 2046 fue cero. Las dos semillas permiten comprobar estabilidad y detectar tendencias, sin establecer una calibración definitiva.
- La simulación entre terceros usa agregados y los flujos detallados se concentran en los mercados relevantes para el jugador. La geología, la logística y el mercado turístico son aproximaciones. El proyecto conserva un único país jugable. La administración europea, la recaudación y la transferencia de conocimiento son provisionales.
- Las partidas previas compatibles empiezan a registrar los nuevos flujos desde su siguiente cierre. Se conservan las identidades referenciadas. Los históricos diarios completos, las cohortes detalladas para una pirámide y las matrices internacionales completas quedan fuera de esta versión.
- El [roadmap](roadmap.md) conserva **B, capacidad constructiva**, y **C, actualización de iniciativas y recomendaciones**. Registra el alcance resuelto en empresas y lo que queda sobre cierres, financiación avanzada, insolvencia, adquisiciones y fusiones.
- Se mantienen pendientes ciencia e investigación, árbol tecnológico, presupuestos, fiscalidad y deuda, legislación ordinaria, memoria política, intención de voto y comportamiento electoral, organizaciones internacionales, diplomacia avanzada, conflictos y rediseño artístico integral.

## Archivos de la fase

Las [decisiones D-106 a D-112](decisiones.md) recogen las reglas de la fase y la sustitución de D-096 por D-109. Se actualizaron la visión, los principios, las directrices del proyecto y las referencias de los sistemas afectados. El listado incluye este informe y excluye las salidas temporales de compilación y verificación.

### Creados

| Carpeta | Archivos |
| --- | --- |
| `docs/` | `acontecimientos.md`, `comercio-y-economia-mundial.md`, `fase-7.md`, `indicadores-y-graficos.md`, `inversion-extranjera.md`, `turismo.md` |
| `scripts/` | `check-exchange.mjs` |
| `src/components/` | `ExchangePanels.tsx`, `IndicatorCharts.tsx`, `TradePanel.tsx`, `exchange.css` |
| `src/game/enterprises/` | `foreign.ts`, `shares.ts` |
| `src/game/exchange/` | `events.ts`, `exchange.test.ts`, `history.ts`, `policy.ts`, `pricing.ts`, `profiles.ts`, `signals.ts`, `tourism.ts`, `trade.ts`, `types.ts`, `world.ts` |

### Modificados

| Carpeta | Archivos |
| --- | --- |
| `./` | `AGENTS.md`, `README.md` |
| `docs/` | `arquitectura.md`, `constitucion.md`, `decisiones.md`, `economia-territorial.md`, `empresas.md`, `generacion-de-identidades.md`, `iniciativa-y-demandas.md`, `interfaz.md`, `mapa.md`, `presidencia-y-sociedad.md`, `principios-diseno.md`, `recursos-energia-medioambiente.md`, `roadmap.md`, `simulacion.md`, `vision.md` |
| `src/` | `App.tsx` |
| `src/components/` | `EconomyPanels.tsx`, `EnterprisePanels.tsx`, `MinistryDock.tsx`, `MinistryPortfolioWindow.tsx`, `PoliticalAudience.tsx`, `ReferenceWindow.tsx`, `TopHudBar.tsx` |
| `src/game/` | `construction.ts`, `initiativeTypes.ts`, `initiatives.ts`, `ministries.test.ts`, `navigation.ts`, `simulation.ts`, `types.ts`, `worldData.ts` |
| `src/game/economy/` | `model.ts`, `production.ts`, `types.ts` |
| `src/game/enterprises/` | `accounts.ts`, `initialize.ts`, `initiatives.ts`, `interventions.ts`, `investment.ts`, `lifecycle.ts`, `model.ts`, `publicity.ts`, `queries.ts`, `rules.ts`, `types.ts` |
| `src/game/naming/` | `campaign.test.ts` |
| `src/game/resources/` | `market.ts`, `model.ts`, `types.ts` |
| `src/utils/` | `storage.ts` |
