# Fase 8.1 · Identidad territorial, fichas nacionales y conservación de históricos

**13 de diciembre de 2026.** Estado de partida del repositorio `73ed60212224235506b6299e78c9274a7d86e364`. La campaña continúa en España desde enero de 2027. [Decisiones D-127 a D-130](decisiones.md) · [Mapa](mapa.md) · [Arquitectura](arquitectura.md).

## Biblioteca de banderas

Se integró `recopilacion-flags.rar`, aportado por Jorge. Dentro de `public/flags`, las rutas de país siguen el patrón `<continente>/<país>.svg`. Las regionales siguen `<continente>/regiones/<país>/<id-de-región>.svg`. El país usa código ISO alfa-2 en minúsculas y cada región usa el nombre de archivo que coincide con su identificador de atlas. Los nombres de carpetas respetan la colección.

| Carpeta | SVG nacionales | SVG regionales |
| --- | ---: | ---: |
| Africa | 56 | 736 |
| America | 52 | 683 |
| Asia | 51 | 784 |
| Europa | 51 | 734 |
| Oceania | 25 | 0 |
| **Total** | **235** | **2.937** |

- **Coincidencia nacional.** Los 235 archivos nacionales coincidieron byte por byte con los del repositorio. Se movieron a su ubicación definitiva y se retiraron las rutas planas. Resuelven 236 de las 239 entradas del escenario porque dos identificadores del Índico comparten `io.svg`. Chipre del Norte, Somalilandia y Glaciar de Siachen usan la alternativa heredada.
- **Cobertura regional.** 2.937 de las 3.109 regiones de primer nivel resuelven un archivo, el 94,5 %. Faltan 169 regiones de la carpeta Oceania y las correspondientes a las tres entradas anteriores. Para esas ausencias se muestra un distintivo neutro y se conserva la navegación. La colección se refiere a regiones del atlas. Las provincias de segundo nivel conservan su catálogo propio.
- **Auditoría.** Se abrieron los 3.172 archivos, que ocupan 2.973.999 bytes, con un lector XML con DTD prohibido. Se comprobó el elemento SVG, su espacio de nombres, el `viewBox`, la ausencia de elementos activos y referencias externas, y las rutas exactas con sus mayúsculas. Se observaron 1.999 contenidos distintos por SHA-256. Los 1.173 archivos que comparten contenido conservan su ruta territorial. No hay colisiones de rutas por mayúsculas ni SVG regionales sin correspondencia en el atlas.
- **Procedencia.** Los diseños regionales proceden del RAR. Incluyen composiciones simplificadas, escudos estilizados y símbolos alternativos. El archivo carece de un inventario de fuentes por diseño y la comprobación fue gráfica y técnica. La interfaz los identifica como distintivos de la colección. El atlas incluido en el RAR tiene el mismo SHA-256 que `public/world-regions-10m.topo.json`. Se conservó el del proyecto y se revisaron las diez copias TypeScript del RAR sin incorporarlas.
- **Carga.** Las imágenes se sirven como archivos SVG locales. El navegador las solicita bajo demanda con `loading="lazy"` y puede reutilizar su caché. Las banderas compactas ocupan un espacio apaisado sin marco y las destacadas conservan el dibujo completo. La resolución de banderas conserva la vista previa y el símbolo personalizado válido antes de buscar un recurso del catálogo. Los recursos de la biblioteca se consultan por identificador y quedan fuera de la partida.

## Fichas nacionales

La consulta conserva el orden del mapa. Al pasar el ratón aparece información rápida. El clic abre la ventana contextual del país o de la región según el zoom. En la ventana regional la bandera nacional se sitúa arriba y la regional debajo, con sangría. **Ver país** y la bandera nacional abren la ficha de **Internacional → Países**, también accesible desde la bandera de la barra superior, el directorio y las referencias.

La ficha presenta cuatro bloques verticales.

1. **Identidad nacional.** Bandera destacada, nombre, capital, ubicación y bloque. La forma de gobierno se muestra si procede de un perfil detallado o de la Constitución de la partida. Se omite la clasificación genérica de los territorios.
2. **Organización territorial.** Nueve regiones visibles de inicio y acceso al listado completo. Cada enlace centra su región en el mapa. El país del atlas y el control efectivo se consultan por separado cuando difieren. Una región con provincias repartidas puede aparecer en las consultas de la soberanía indicada por el atlas y de los países que controlan parte de ella.
3. **Responsable ejecutivo.** Retrato, nombre, cargo y fecha de referencia para titulares extranjeros. El retrato abre la ficha personal y **Solicitar reunión** abre el calendario con el interlocutor seleccionado. Para la personalidad del propio jugador se ofrece su ficha personal.
4. **Situación nacional.** Población, PIB, crecimiento, empleo, paro, inflación, estabilidad, tecnología y deuda. España conserva el desglose de VAB y los resultados de sus actividades. El resto usa los agregados y los datos comerciales ya existentes, incluida la capacidad sectorial estimada. El PIB real detallado se indica como ausente cuando falta. Las compras y ventas aparecen como **Sin cierres** hasta que haya datos de liquidación.

## Interlocutores ejecutivos

La función común resuelve un interlocutor para las 200 entradas extranjeras que cuentan con titulares en el corte de julio de 2026. Las otras 38 entradas extranjeras aparecen sin titular registrado. Los cortes de enero y julio, sus cargos y sus identidades siguen siendo consultables. La ficha y las referencias de comercio, noticias y mensajes usan la misma selección.

El perfil del escenario establece qué cargo dirige el Ejecutivo en casos de dirección política compartida. En Francia se selecciona la Presidencia. En Reino Unido, Canadá y Andorra se consulta el titular del Gobierno. Para casos con dos titulares del mismo cargo, como Nicaragua y Esuatini, se identifica al interlocutor en los datos del escenario. Son elecciones de representación jugable. La simulación conserva las jefaturas existentes, incluidas las identidades compartidas. El relevo de un cargo mantiene los identificadores de las personas. Las vacantes se muestran como tales.

En España, el responsable ejecutivo se consulta según la Constitución vigente. La monarquía parlamentaria inicial muestra al presidente del Gobierno. Felipe VI se conserva en **Personalidades → Instituciones** con acceso a audiencias. La presentación del cargo y el retrato usan su identidad de referencia, también si se carga una apariencia generada en una partida anterior. Una reforma que atribuya dirección o plenos poderes a la jefatura del Estado cambia el interlocutor de la ficha. Las reglas de decisión y de agenda siguen las competencias vigentes.

## Conservación de históricos

La decisión D-129 conserva **hasta 30 ejercicios cerrados y 24 cierres mensuales de estadísticas ordinarias**. El calendario de la partida determina el corte. Al cerrar el ejercicio 2057, sale 2027 y quedan 2028–2057. El recorte se hace después de consolidar y se ejecuta en memoria durante la campaña. La carga comprueba los datos anteriores con la misma frontera. Se conservaron los plazos inferiores de noticias, mensajes y detalle de Hacienda.

| Sistema | Estadísticas con ventana | Datos que permanecen |
| --- | --- | --- |
| Economía, demografía, empleo y desarrollo | Cierres nacionales y regionales. Los flujos de población se agregan. El empleo, el PIB anualizado y la población conservan su valor de cierre. | Corte inicial y estado de cada región, actividades, parámetros y año en curso. |
| Comercio, turismo, inversión y opinión | Serie mensual y anual común. Incluye popularidad, satisfacción, corrupción percibida y cierres de los mercados. | Acuerdos, sucesos relevantes, ofertas y posiciones actuales, último detalle y acumulador. |
| Ideología | Hasta 24 cortes mensuales y una lectura inicial separada. | Distribuciones, modificadores vigentes y referencia de inicio. |
| Empresas e industria | Cuentas de empresas destacadas, tejido regional y agregado nacional. Una empresa cesada conserva su última posición fuera de la serie cuando expira su detalle. | Empresas activas, identidad de las cerradas, intervenciones, balances, préstamos, fundación, cierre y otros hechos del expediente. |
| Recursos, energía y medio ambiente | Reservas, flujos y capacidades registrados en balances. La capacidad y los índices corresponden al cierre. | Reservas vigentes, instalaciones, proyección inicial y acumulador del ejercicio. |
| Obras públicas | Series anuales de red, instalación y gasto acumulado. | Expedientes, frentes, hitos de obra, infraestructuras entregadas y estado operativo. |
| Hacienda y deuda | Agregados por ministerio, región e impuesto. Detalle reciente y hasta doce pagos por obligación dentro de la ventana. | Principal, acreedor, plazos, interés acumulado, compromisos, atrasos, archivo extraordinario y mes abierto. |

Se mantuvo la retención breve de las comunicaciones ordinarias y el mecanismo de noticias históricas. Las reformas constitucionales aprobadas, las leyes, los mandatos y las referencias personales conservan sus identificadores. El historial electoral sigue su límite previo. Las marcas existentes identifican los hitos. Las emisiones automáticas y amortizaciones ordinarias nuevas se conservan en su agregado y en la obligación correspondiente. Los hitos extraordinarios y los archivos previos marcados como históricos mantienen su trazabilidad.

Los indicadores muestran los plazos disponibles de uno, cinco, diez, veinte o treinta años según la serie. Los ejercicios se identifican con el año que representan. Los filtros y gráficos consultan solo cierres existentes. El año en curso se conserva por separado. El corte inicial de economía, recursos e ideología sirve para comparar con la partida actual.

## Ajustes de Hacienda y persistencia

La noticia **Regularización de pagos** se publica cuando el cierre pasa de tener impagos a estar al corriente. La regresión reproduce una recuperación efectiva y ocho cierres normales posteriores con una sola noticia de regularización.

El guardado sigue usando `localStorage` por origen, JSON y compresión GZIP de las partidas grandes mediante `fflate`. El resultado de la escritura distingue éxito, falta de cuota, almacenamiento inaccesible y otros fallos. El aviso da la fecha de la última copia confirmada cuando existe. Si la escritura se rechaza, la partida en curso sigue en memoria y la copia anterior puede volver a cargarse. La prueba simula una cuota agotada y comprueba la copia anterior y el siguiente guardado correcto.

Una futura transición a IndexedDB tendría sentido al ofrecer varias campañas por origen o si las mediciones de cuota y latencia del navegador muestran pérdidas de guardado o pausas perceptibles. Requeriría escrituras asíncronas y transaccionales, un esquema versionado, pruebas de cuota y recuperación, y una transición que valide la nueva copia antes de retirar la anterior.

## Campañas prolongadas

Se ejecutó el guion de comprobación con el reloj diario, los plenos y los cierres comunes del juego. [check-history.mjs](../scripts/check-history.mjs). En ambas semillas se aprobó inicialmente una instalación fotovoltaica de 200 MW en Andalucía por la vía ordinaria. La prueba conserva su referencia. Los actores privados y las instituciones siguieron sus procesos de campaña. Se registraron dos recorridos, con semillas 42 y 731. El primero llegó a 100 años y el segundo a 50.

```powershell
node --import tsx scripts/check-history.mjs 42 100
node --import tsx scripts/check-history.mjs 731 50
```

En cada cierre mensual se contrastaron apertura y caja, cobros y pagos, deuda por emisiones y principal amortizado, y los totales de ingresos y gastos por fuente y ministerio. En cada corte se verificaron los ejercicios dentro de la ventana, referencias de personas, obras y obligaciones, valores económicos finitos y la igualdad de los modelos guardados tras recarga. Se comprobó la permanencia de las referencias iniciales.

### Tamaño, memoria y tiempo

Los bytes corresponden al valor escrito por la función de guardado en un almacenamiento en memoria. Heap, memoria residente y pico son lecturas de Node. La simulación se ejecutó en el mismo equipo que otras comprobaciones, sin interfaz gráfica. Los tiempos de escritura y lectura son muestras de la serialización, descompresión y validación reales sin latencia del navegador. La duración acumulada incluye los controles de los cortes anteriores.

| Semilla | Año | Guardado en bytes | JSON en MiB | Heap en MiB | RSS en MiB | Pico RSS en MiB | Simulación en s | Escritura en ms | Lectura en ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | 1 | 972.095 | 2,74 | 76,62 | 265,48 | 323,8 | 6,49 | 367,0 | 380,4 |
| 42 | 10 | 1.719.063 | 4,87 | 207,67 | 408,28 | 509,1 | 59,10 | 324,9 | 305,8 |
| 42 | 20 | 2.300.343 | 6,37 | 45,84 | 414,37 | 517,8 | 135,79 | 553,0 | 595,7 |
| 42 | 30 | 2.763.215 | 7,59 | 184,87 | 435,06 | 565,4 | 232,23 | 445,7 | 455,9 |
| 42 | 31 | 2.781.203 | 7,65 | 94,80 | 439,48 | 570,7 | 239,59 | 529,8 | 511,0 |
| 42 | 50 | 3.019.231 | 8,29 | 194,48 | 447,37 | 584,3 | 351,59 | 375,7 | 410,8 |
| 42 | 100 | 3.159.991 | 8,59 | 154,50 | 460,58 | 593,1 | 619,75 | 453,0 | 449,7 |
| 731 | 1 | 972.747 | 2,75 | 148,34 | 287,89 | 322,5 | 6,41 | 371,3 | 410,8 |
| 731 | 10 | 1.718.379 | 4,81 | 215,79 | 408,14 | 503,5 | 57,50 | 296,5 | 314,5 |
| 731 | 20 | 2.296.543 | 6,33 | 235,83 | 402,03 | 510,2 | 126,57 | 500,7 | 567,9 |
| 731 | 30 | 2.763.611 | 7,59 | 195,50 | 420,88 | 546,6 | 217,92 | 818,0 | 885,6 |
| 731 | 31 | 2.778.443 | 7,64 | 144,69 | 418,52 | 555,8 | 228,30 | 452,3 | 457,5 |
| 731 | 50 | 3.005.331 | 8,31 | 182,85 | 434,84 | 572,0 | 343,20 | 446,7 | 434,7 |

Tamaño de cada módulo en JSON **antes de la compresión conjunta**. Los campos aislados omiten las claves del objeto exterior y los detalles ajenos a la tabla.

| Módulo | Unidad | 42 · año 20 | 42 · año 30 | 42 · año 50 | 42 · año 100 | 731 · año 50 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Economía | KiB | 1.149,4 | 1.309,8 | 1.309,6 | 1.308,2 | 1.307,6 |
| Recursos | KiB | 751,8 | 885,2 | 886,9 | 894,5 | 886,3 |
| Empresas | KiB | 2.750,3 | 3.501,3 | 4.036,4 | 4.249,5 | 4.019,2 |
| Intercambios | KiB | 292,6 | 305,0 | 303,4 | 301,4 | 302,0 |
| Hacienda | KiB | 645,0 | 803,2 | 962,2 | 987,9 | 1.009,1 |
| Sociedad | KiB | 585,5 | 605,2 | 617,7 | 674,3 | 642,5 |
| Obras | KiB | 25,9 | 34,1 | 34,0 | 37,1 | 35,9 |
| Instituciones | KiB | 35,0 | 49,4 | 49,8 | 49,8 | 49,4 |
| Prensa | KiB | 41,6 | 44,3 | 52,3 | 55,6 | 43,2 |
| Países | KiB | 114,6 | 114,6 | 114,6 | 114,3 | 114,6 |
| Agenda | KiB | 1,1 | 2,0 | 3,4 | 6,8 | 3,4 |
| Iniciativas | KiB | 133,2 | 122,6 | 120,0 | 120,0 | 95,8 |
| Control territorial | KiB | 0,0 | 0,0 | 0,0 | 0,0 | 0,0 |

### Registros

Meses y ejercicios centrales representan las series de economía, recursos, comercio, empresas nacionales y Hacienda, que alcanzan el mismo número de cierres en estos cortes. Las obras conservan los mismos ejercicios y carecen de serie mensual propia. Los pagos guardados corresponden a detalles por deuda. Aumentar el número de entidades puede incrementar el total de registros aunque cada serie tenga una ventana limitada.

| Semilla | Año | Meses centrales | Ejercicios centrales | Meses y años de empresas | Meses y años del tejido regional | Deudas | Pagos guardados | Proyectos |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | 20 | 24 | 20 | 1.587 / 867 | 456 / 380 | 162 | 1.887 | 6 |
| 42 | 30 | 24 | 30 | 1.776 / 1.601 | 456 / 570 | 252 | 2.978 | 6 |
| 42 | 31 | 24 | 30 | 1.782 / 1.660 | 456 / 570 | 260 | 3.074 | 6 |
| 42 | 50 | 24 | 30 | 1.848 / 2.252 | 456 / 570 | 467 | 4.332 | 6 |
| 42 | 100 | 24 | 30 | 1.925 / 2.377 | 456 / 570 | 917 | 3.540 | 8 |
| 731 | 20 | 24 | 20 | 1.618 / 888 | 456 / 380 | 162 | 1.887 | 7 |
| 731 | 30 | 24 | 30 | 1.776 / 1.621 | 456 / 570 | 272 | 3.186 | 7 |
| 731 | 31 | 24 | 30 | 1.776 / 1.679 | 456 / 570 | 284 | 3.330 | 7 |
| 731 | 50 | 24 | 30 | 1.848 / 2.239 | 456 / 570 | 512 | 4.884 | 7 |

### Economía y conciliación

PIB real a precios de 2027. PIB nominal, caja, saldo e impagos en miles de millones de USD corrientes. El PIB corresponde al nivel anualizado de cierre. Los impagos reúnen atrasos de gastos e intereses y principal vencido.

| Semilla | Año | PIB real | PIB nominal | Población M | Paro % | Tesorería | Saldo fiscal | Deuda/PIB % | Impagos |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | 10 | 2.209,1 | 3.214,0 | 53,45 | 4,37 | 25,71 | 11,09 | 48,79 | 0,00 |
| 42 | 20 | 2.437,8 | 5.219,2 | 56,64 | 5,78 | 41,75 | 3,40 | 28,93 | 0,00 |
| 42 | 30 | 2.825,4 | 8.975,5 | 59,04 | 4,35 | 71,80 | 13,89 | 16,15 | 0,00 |
| 42 | 50 | 3.377,8 | 23.711,1 | 62,67 | 3,34 | 189,69 | -161,33 | 14,62 | 0,00 |
| 42 | 100 | 4.241,8 | 221.599,1 | 64,97 | 7,07 | 0,00 | -28.676,05 | 61,23 | 414.801,19 |
| 731 | 10 | 2.227,2 | 3.245,2 | 53,40 | 4,50 | 25,96 | 13,48 | 48,36 | 0,00 |
| 731 | 20 | 2.415,0 | 5.121,0 | 56,51 | 6,43 | 40,97 | -17,79 | 30,40 | 0,00 |
| 731 | 30 | 2.786,2 | 8.679,5 | 58,76 | 5,16 | 69,44 | -85,43 | 24,93 | 0,00 |
| 731 | 50 | 3.327,9 | 22.337,4 | 61,70 | 4,86 | 178,70 | -720,04 | 38,52 | 0,00 |

Pasado el año 30 las series centrales se mantienen en treinta ejercicios. En la semilla 42, los pagos de deuda detallados bajaron de 4.332 en el año 50 a 3.540 en el año 100, mientras se conservaron las identidades de las 917 obligaciones. En una pasada anterior con las mismas reglas de simulación y el detalle viejo de esos pagos, el guardado del año 100 ocupó 3.219.107 bytes. Con su recorte pasó a 3.159.991 bytes. Ambas pasadas dieron los mismos resultados económicos y fiscales en ese corte.

Los 50 años se alcanzaron en las dos semillas sin impagos en el corte. A los 100 años la semilla 42 termina con caja agotada, déficit y obligaciones vencidas elevadas. La deuda/PIB queda en 61,23 %, porque esa razón mide el principal pendiente y el PIB nominal y no resume los atrasos. El índice de precios se multiplica por 52,24 en esa trayectoria. El resultado representa un caso de estrés y deja la calibración a muy largo plazo como cuestión abierta.

## Verificación

- **205 pruebas superadas** en la batería completa. Se añadieron nueve casos sobre rutas, control territorial, interlocución, cierre, recarga, cuota y regularización. Las 26 pruebas específicas de personalidades y atlas volvieron a pasar tras ajustar la presentación de las fichas. `npm.cmd run lint` y la compilación final de Vite completaron correctamente. Vite informó del tamaño de un paquete y del uso de `__dirname` en la configuración.
- **Límites de guardado.** Las pruebas previas conservaron sus topes. El ensayo económico de veinte años ocupó 2.305.935 de 2.500.000 bytes. El ensayo de recursos de treinta años ocupó 2.995.309 de 3.000.000. Las campañas de este informe usan el reloj diario y una obra inicial. Por eso sus tamaños se informan aparte.
- **Frontera de la ventana.** Se probó el cierre anterior a la poda, el primer corte que supera treinta años y los siguientes. Un estado de prueba al 31 de diciembre de 2057 conservó obras, empresa, obligación y referencias iniciales. Tanto el reloj ordinario como el acelerado llegaron al mismo cierre. Se comparó el estado completo con otro en el que se habían retirado previamente las estadísticas destinadas a expirar. Coincidieron. Se verificaron también la carga de un guardado antiguo y la última posición de una empresa cesada.
- **Navegador.** Se recorrieron el hover, el clic y el acceso a la ficha de Francia, sus 19 regiones y el enlace a Bretaña. Se comprobaron Andorra con siete regiones, Australia con distintivos neutros y España con la composición del VAB. La bandera grande se mostró completa en 1.024 × 768, 1.366 × 768 y 1.920 × 1.080. Se abrió la ficha de Macron y se reservó una cita en la agenda. Tras recargar, la cita se conservó y pausó el reloj. Felipe VI se consultó como rey desde Instituciones con acceso a su agenda. Se comprobó el primer cierre y la serie mensual de Finanzas públicas hasta abril de 2027. Los límites anuales se comprobaron en las series del motor.
- **Ajustes de banderas.** La bandera de la barra superior se mostró a 1.024, 1.280, 1.366 y 1.920 píxeles de ancho y abrió la ficha de España. En las fichas de Andalucía y Bretaña se comprobó el orden de las banderas y el acceso al país correspondiente.
- **Recarga de la compilación.** Una pestaña que seguía abierta durante la reconstrucción intentó cargar un fragmento de la compilación anterior. Se recargó la página y se verificó la apertura de Hacienda, incluidos conciliación y libro. No se probó la cuota real de una partida de cien años en un navegador.

```powershell
node --import tsx --test --test-concurrency=3 (rg --files src -g '*.test.ts')
npm.cmd run lint
npm.cmd run build -- --outDir tmp/fase81-build
```

## Limitaciones y fases pendientes

Las banderas regionales proceden de una colección de referencia con cobertura incompleta y diseños de distinta naturaleza. El generador de banderas y el editor de retratos quedan como proyectos independientes. Las fichas extranjeras muestran agregados y titulares de escenario. El relevo autónomo, la diplomacia detallada y la simulación de nuevos países jugables siguen pendientes.

El peso de los hechos, las identidades, los expedientes y las obligaciones puede crecer con el mundo. La fase acota la estadística ordinaria. Los guardados largos siguen mereciendo mediciones de latencia y cuota en navegadores. Las causas del deterioro financiero del ensayo a cien años quedan para la calibración económica.

## Archivos

Las 235 rutas nacionales se reorganizaron y se añadieron 2.937 SVG regionales bajo [public/flags](../public/flags/). Los archivos de código y documentación de la fase son los siguientes.

- **Raíz** · [AGENTS.md](../AGENTS.md) · [README.md](../README.md)
- **docs/** · [arquitectura.md](../docs/arquitectura.md) · [comercio-y-economia-mundial.md](../docs/comercio-y-economia-mundial.md) · [constitucion.md](../docs/constitucion.md) · [construccion-infraestructuras.md](../docs/construccion-infraestructuras.md) · [decisiones.md](../docs/decisiones.md) · [economia-territorial.md](../docs/economia-territorial.md) · [empresas.md](../docs/empresas.md) · [hacienda-publica.md](../docs/hacienda-publica.md) · [indicadores-y-graficos.md](interfaz.md#seccion-indicadores-y-graficos) · [interfaz.md](../docs/interfaz.md) · [mandate-brainstorming-poder-territorio-identidad.md](../docs/mandate-brainstorming-poder-territorio-identidad.md) · [mapa.md](../docs/mapa.md) · [presidencia-y-sociedad.md](../docs/presidencia-y-sociedad.md) · [recursos-energia-medioambiente.md](../docs/recursos-energia-medioambiente.md) · [roadmap.md](../docs/roadmap.md) · [simulacion.md](../docs/simulacion.md) · [fase-8.1.md](../docs/fase-8.1.md)
- **src/** · [App.tsx](../src/App.tsx)
- **src/components/** · [ContactCard.tsx](../src/components/ContactCard.tsx) · [ContactPortrait.tsx](../src/components/ContactPortrait.tsx) · [EnterprisePanels.tsx](../src/components/EnterprisePanels.tsx) · [ExchangePanels.tsx](../src/components/ExchangePanels.tsx) · [IndicatorCharts.tsx](../src/components/IndicatorCharts.tsx) · [NationFlag.tsx](../src/components/NationFlag.tsx) · [PersonalityDirectory.tsx](../src/components/PersonalityDirectory.tsx) · [ReferenceWindow.tsx](../src/components/ReferenceWindow.tsx) · [RegionDetails.tsx](../src/components/RegionDetails.tsx) · [ResourcePanels.tsx](../src/components/ResourcePanels.tsx) · [WorldMap.tsx](../src/components/WorldMap.tsx) · [CountryProfile.tsx](../src/components/CountryProfile.tsx) · [TopHudBar.tsx](../src/components/TopHudBar.tsx) · [finance.css](../src/components/finance.css)
- **src/game/constitution/** · [profiles.ts](../src/game/constitution/profiles.ts) · [rules.ts](../src/game/constitution/rules.ts) · [transitions.ts](../src/game/constitution/transitions.ts)
- **src/game/** · [construction.ts](../src/game/construction.ts) · [flags.ts](../src/game/flags.ts) · [foreignLeaderData.ts](../src/game/foreignLeaderData.ts) · [foreignLeaders.ts](../src/game/foreignLeaders.ts) · [ideology.ts](../src/game/ideology.ts) · [personalities.ts](../src/game/personalities.ts) · [presidency.test.ts](../src/game/presidency.test.ts) · [privateMessages.ts](../src/game/privateMessages.ts) · [regions.ts](../src/game/regions.ts) · [retention.ts](../src/game/retention.ts) · [simulation.ts](../src/game/simulation.ts) · [society.test.ts](../src/game/society.test.ts) · [worldData.test.ts](../src/game/worldData.test.ts) · [worldData.ts](../src/game/worldData.ts) · [statisticalHistory.test.ts](../src/game/statisticalHistory.test.ts) · [statisticalHistory.ts](../src/game/statisticalHistory.ts)
- **src/game/economy/** · [model.ts](../src/game/economy/model.ts)
- **src/game/enterprises/** · [accounts.ts](../src/game/enterprises/accounts.ts) · [model.ts](../src/game/enterprises/model.ts) · [types.ts](../src/game/enterprises/types.ts)
- **src/game/exchange/** · [history.ts](../src/game/exchange/history.ts) · [policy.ts](../src/game/exchange/policy.ts)
- **src/game/finance/** · [debt.ts](../src/game/finance/debt.ts) · [finance.test.ts](../src/game/finance/finance.test.ts) · [ledger.ts](../src/game/finance/ledger.ts) · [model.ts](../src/game/finance/model.ts) · [news.ts](../src/game/finance/news.ts)
- **src/game/resources/** · [history.ts](../src/game/resources/history.ts) · [model.ts](../src/game/resources/model.ts)
- **src/utils/** · [storage.ts](../src/utils/storage.ts)
- **scripts/** · [check-history.mjs](../scripts/check-history.mjs)
