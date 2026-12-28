# Patrimonio personal y motor común de negociación

Diseño aprobado por Jorge el 21 de diciembre de 2026 y ampliado con D-185 después de D-217. D-185 reúne los acuerdos, las transferencias, los secretos y el núcleo de responsabilidad por la conducta negociada. [Entrega y alcance](#d-185--el-arte-de-negociar) · [Propuestas operativas](propuestas-y-negociacion.md) · [Personalidades](personalidades.md)

## 1. Filosofía

La complejidad está en las opciones que se generan y sus consecuencias, no en dar al jugador millones de cosas en las que pensar. Mandate es un juego de estrategia política, no una hoja de cálculo ni un simulador doméstico. El jugador encarna una persona que ejerce poder y conserva su identidad, bienes y relaciones al cambiar de cargo. Un conjunto reducido de elementos combinables debe producir situaciones variadas, decisiones difíciles y resultados emergentes. Reutilizar relaciones D-179, reuniones D-180, compromisos D-181, comunicaciones D-182, Hacienda, Justicia y calendario. No introducir IA externa ni sistemas paralelos por ministerio o modo de juego.

## 2. Cuenta personal y remuneración

Una partida nueva se inicia con 100.000 USD en la cuenta del jugador y un inventario vacío. Las partidas guardadas conservan el saldo, aunque sea cero o supere ese importe. El patrimonio bruto suma la liquidez, los bienes sin identificar individualmente cuando los hay, y el valor actual de los bienes registrados. El neto resta las multas pendientes reconocidas. Pagar una multa reduce el saldo y la obligación. Los pagos públicos cruzan a la cuenta privada al asentarse en Hacienda.

**Resumen**, **Finanzas**, **Propiedades** y **Trayectoria** organizan la ficha del jugador. Los movimientos conservan fecha, identidad, importe y referencia durante los 24 meses de retención ordinaria. Trayectoria consulta los mandatos y los expedientes visibles ya registrados. Las adquisiciones ordinarias quedan en los movimientos personales.

En **Hacienda → Legislación → Retribuciones públicas → Remuneración presidencial** se tramita D-158. La misma ficha se abre desde Finanzas. El expediente empieza en el valor vigente, permite pasos de 1.000 USD o edición directa desde cero, y tramita el cambio por mayoría simple con las reglas de estabilidad. La obligación y los pagos se calculan cada mes desde las actas votadas y el historial de mandatos. [Devengo, conciliación y calibración aprobada](hacienda-publica.md#remuneración-presidencial)

## 3. Posición económica y evolución

La posición económica ajena comunica una banda cualitativa. De menor a mayor, los límites del escenario español comienzan en 25.000, 100.000, 500.000 y 2.000.000 USD de patrimonio neto. Las fichas y sus explicaciones reservan los importes, el perfil profesional de cálculo y los movimientos ajenos. El jugador consulta sus propias cifras exactas.

La apertura de las demás personalidades usa un perfil inferido del cargo, profesión y trayectoria ya registrados. Las seis referencias son trabajo de ingresos reducidos (5.000–120.000 USD), profesional (40.000–400.000), institucional (50.000–500.000), alta responsabilidad (150.000–1.500.000), empresario (100.000–5.000.000) y gran empresario (1.000.000–30.000.000). La edad, el PIB por habitante del escenario y dos extracciones deterministas por persona condicionan la apertura. Los intervalos admiten solapamientos, en especial por edad y variación individual. La dirección de una empresa jamás asigna su balance al titular. Los perfiles de dirigentes extranjeros usan las referencias agregadas del escenario con la escala de su país.

El cierre anual aproxima ahorro neto a partir de las bandas salariales de Hacienda (2.100, 2.900 o 4.000 USD mensuales en la apertura), con multiplicadores según perfil y precios, y una estimación del 55 % de esos ingresos para jubilados o mayores de 66 años. La propensión ordinaria va del 5 % al 20 % según variación individual y posición económica. Contracción real y desempleo pueden reducir el resultado o causar pérdidas sin crear una deuda. El jugador y quienes ejercieron la jefatura del Gobierno durante ese ejercicio usan los pagos registrados de la Presidencia. Las personas fallecidas, menores y bajo custodia no devengan este ahorro agregado. El ajuste anual del resto modifica un único saldo agregado. [Perfiles y cálculo](../src/game/estate/economics.ts)

D-185 estima inicialmente como líquido el 38 % del patrimonio agregado de un perfil asalariado, el 34 % del profesional, el 31 % del institucional, el 28 % del de alta responsabilidad, el 20 % del empresarial y el 14 % del gran empresario. Estas son hipótesis de apertura para el escenario. El primer movimiento efectivo fija la parte no líquida de esa persona. A partir de ahí el efectivo recibido entra íntegro en su cuenta y el pago solo puede tomar de ella. El cierre anual ajusta el agregado y reduce la parte no líquida si deja de caber en el saldo. No se duplica un inventario para cada personalidad. En partida, las personas ajenas siguen mostrando su banda económica. Los saldos de apertura anteriores conservan su total.

## 4. Mercado procedimental de propiedades

| Categoría | Ofertas | Tipos | Valoración anual |
| --- | ---: | --- | --- |
| Inmuebles | 10 | Apartamento, ático, casa, chalé y mansión | 60 % de la inflación más 40 % del crecimiento real del PIB. Tasa limitada a ±15 %. |
| Automóviles | 7 | Convencional, berlina de lujo, deportivo y superdeportivo | −10 %. |
| Embarcaciones | 4 | Recreo, yate y gran yate | −7 %. |
| Aeronaves | 3 | Helicóptero privado, avión privado ligero y avión privado de lujo | −5 %. |

La semilla, el trimestre y la plaza del mercado identifican cada oferta. Los tipos aportan el intervalo español de apertura, las calidades válidas, la antigüedad y la superficie cuando corresponde. El precio base combina esos rasgos, una variación individual y, en inmuebles, el tamaño de la localidad. Fuera de la apertura se aplica el índice de precios de la simulación y el cambio del PIB real por habitante elevado a 0,25 y acotado entre 0,6 y 1,65. Las cifras representan el mercado ficticio de Mandate. Los pesos, rangos y criterios están en los datos y el generador. [Catálogo](../src/game/estate/catalog.ts) · [Generación y geografía](../src/game/estate/offers.ts)

En enero, abril, julio y octubre el cierre sustituye seis ofertas vigentes y repone las plazas vacantes. Comprar retira la oferta de inmediato. Las supervivientes conservan precio, ubicación y rasgos. Un bien vendido sale del inventario y se liquida al 90 % de su valoración, redondeado a USD completos. La oferta original no vuelve a publicarse. El inventario conserva identidad, propietario, coordenadas, fecha, precio inicial y referencia de adquisición. Los bienes móviles conservan un valor residual del 20 % del precio de compra. La primera valoración anual aplica la fracción del ejercicio durante la cual se poseía el bien. Se guarda solo la última actualización explicable.

Las propiedades se pueden localizar en **Capas → Patrimonio → Propiedades personales**. La clasificación comienza oculta, muestra únicamente bienes del jugador y agrupa marcadores cercanos sin mover las coordenadas del inventario. La ficha de cada bien es la misma desde el mapa y desde la pestaña Propiedades. Las ubicaciones usan ciudades, puertos y aeropuertos del atlas. Si faltan terminales operativas, el generador puede usar la localidad cercana a una referencia del atlas, como emplazamiento geográfico sin capacidad añadida.

### Ampliar el catálogo

Añade una entrada en `PROPERTY_TYPES` con identificador estable, nombre, categoría, rango de precios y edades, calidades y superficie cuando corresponda. Para cualquiera de las cuatro categorías actuales se reutilizan generación, compra, titularidad, valoración, venta e iconos. Mantén los identificadores de tipos ya guardados. Las plazas pueden distribuir tipos distintos al renovarse sin ampliar las listas ni los guardados. Una categoría nueva necesitará además su distribución de plazas, criterio de emplazamiento, regla de valoración e icono. [Datos y tipos](../src/game/estate/catalog.ts) · [Operaciones](../src/game/estate/market.ts)

## 5. Bienes y dinero como contrapartidas

Compraventa ordinaria, venta negociada a otra personalidad, regalo, intercambio y transferencias económicas. Posibilidad de ofrecer o solicitar bienes y dinero junto a actuaciones políticas. La legalidad depende del conjunto, autoridad, finalidad y normas vigentes; una venta legítima o regalo familiar no equivale automáticamente a corrupción. No implementar confiscación ni fiscalidad doméstica avanzada sin encargo.

Inventario detallado del jugador; patrimonio agregado de NPC. Si un bien individual cambia de manos en una negociación relevante, conservar su identidad y titularidad mientras sea necesario para una transferencia, compromiso o investigación. Contabilizar su valor una sola vez en el patrimonio del receptor, sin generar dinero ni crear un inventario general de todos los personajes. Definir liquidación, valoración y eventual retorno antes de implementar transferencias. Validar disponibilidad y titularidad al presentar y ejecutar.

## 6. Motor común de negociación

Dentro de una reunión, distinguir **Conversación**, **Propuestas** y **Compromisos**. Los efectos de la conversación y los compromisos se conservan en sus motores. El editor común usa las columnas «Tú ofreces» y «Él ofrece» o «Ella ofrece». Permite añadir, configurar y retirar elementos y presentar una propuesta unilateral. La etapa 2 habilita familias con ejecución efectiva y prepara la combinación recíproca de la etapa 3. [Catálogo](propuestas-y-negociacion.md#alcance-operativo)

Registro extensible de tipos negociables con parámetros, autoridad, disponibilidad, valoración contextual, evaluación legal, ejecución y verificación. Identificadores de expedientes, leyes, votaciones, áreas presupuestarias, bienes y entidades existentes. No texto libre como sustituto de una acción verificable. Un mismo tipo funciona desde cualquier reunión compatible. El editor solo ofrece actuaciones realmente disponibles, explica restricciones y no revela atributos ocultos.

Primera ampliación funcional, después del patrimonio: dinero y bienes personales, apoyo o rechazo parlamentario, abstención cuando proceda, promover/modificar/retirar expedientes, asignaciones presupuestarias, respaldo de organizaciones y declaraciones públicas. Diferenciar prometer promover una ley de garantizar su aprobación; respetar procedimiento y capacidad real de la contraparte. No comprar votos mediante una operación legal ficticia ni aplicar resultados parlamentarios al margen del motor. El apoyo social sigue siendo el indicador único de la entidad, no una segunda relación ni un incremento arbitrario.

## 7. Respuesta de la contraparte

Aceptación, rechazo, contrapropuesta y, ante hechos ilegales, posible denuncia. Evaluación interna determinista por semilla y contexto: relación única, intereses, ideología, competencia y autoridad, posición económica, integridad, codicia, ambición, riesgo, credibilidad e historial de cumplimiento. No mostrar porcentaje exacto ni barra que permita encontrar mecánicamente el precio de aceptación. Dar respuesta narrativa breve y coherente sin revelar datos reservados. Una contrapropuesta modifica condiciones concretas; el jugador puede aceptar, modificar o abandonar. Limitar rondas y repetición abusiva; no permitir repetir tiradas por recarga. No garantizar aceptación por riqueza ni denuncia por un rasgo aislado. Pesos, límites y cadencias quedan pendientes de diseño cuantitativo.

## 8. Acuerdo, ejecución y compromisos recíprocos

Negociación es el proceso; acuerdo es la aceptación de términos; ejecución es la transferencia o actuación efectiva; compromiso es una obligación futura verificable. Separar estos estados. Validar autoridad, recursos, propiedad y condiciones al aceptar y al ejecutar. Operaciones inmediatas coherentes y atómicas, sin duplicados ni saldos negativos; si no pueden ejecutarse, explicar el impedimento y no aplicar parcialmente un intercambio indivisible.

Evolucionar el registro de compromisos D-181 para obligaciones de ambas partes vinculadas a un acuerdo común. Cada obligación identifica responsable, beneficiario, condición, plazo, visibilidad, estado y resolución. No duplicar registros en fichas, reunión y Presidencia → Compromisos. Conservar los acuerdos institucionales en relevos, distinguir compromisos personales. La contraparte puede incumplir por decisión, pérdida de competencia o imposibilidad; no garantizar su actuación. Mantener comprobaciones de pago real y votación, recordatorios, renegociación y efectos aprobados (+6/−8, +12/−15, +20/−25 pp con sus plazos) mientras no se acuerde otro ajuste. No sumar una recompensa de negociación a la misma recompensa de cumplimiento ni penalizar dos veces un hecho. Determinar consecuencias recíprocas y condiciones de resolución antes de implementarlas. No confundir apoyo prometido con voto efectivo o declaración ya publicada.

## 9. Legalidad y corrupción: decisión vigente

D-186 sustituye parcialmente D-170: se elimina la subida inmediata obligatoria de corrupción percibida por cada acto. Mantener dos índices independientes. Todo acto de corrupción efectivamente cometido aumenta la corrupción real. La percibida puede no aumentar en ese momento; puede crecer por acumulación y reiteración de corrupción real, rumores y consecuencias observables, y aumenta de forma importante al hacerse público un hecho acreditado. No hay umbral ni coeficiente definitivo. El antiguo ejemplo +1 real → +0,2 percibida deja de ser referencia por acto. La real disminuye progresivamente sin nuevos actos; la percibida conserva memoria y recuperación más lenta. No revelar hechos secretos ni penalizar directamente popularidad por su mera existencia; los resultados observables sí tienen consecuencias. No repetir efectos ya contabilizados al revelarse un caso.

Usar lenguaje sencillo: «ilegal», no «ilícito» en interfaz. Evaluador común basado en legislación y autoridad vigentes, independiente de la probabilidad de aceptación. No todo acto ilegal es necesariamente corrupción: clasificar el hecho correctamente. Advertencia previa a confirmar cualquier actuación ilegal; si constituye corrupción, indicar expresamente el aumento de corrupción real y la incertidumbre de la percibida. Texto orientativo:

> La siguiente acción es ilegal y constituye un acto de corrupción. Si la realizas, aumentará la corrupción real. La corrupción percibida puede no aumentar todavía, pero puede empeorar si acumulas actos de corrupción o si los hechos salen a la luz. Podrías enfrentarte a consecuencias penales y políticas a corto o largo plazo. La otra parte podría rechazar o denunciar la propuesta.

Cancelar devuelve al borrador. Una oferta ilegal comunicada puede constituir un hecho perseguible aunque se rechace. El registro conserva quién actuó, cuándo, quién lo supo y el vínculo con el acuerdo si se formalizó. La ejecución material pasa por la cuenta o la actuación política que corresponda. En D-185, el testimonio de la otra parte puede activar la Justicia desde el mismo hecho registrado. [Alcance y calibración aplicada](poder-corrupcion-y-patrimonio.md#evaluación-probabilística-por-acto-d-187)


### Evaluación probabilística por acto (D-187)

Aprobada el 21 de diciembre de 2026 como concreción de D-186. Cada acto de corrupción efectivamente cometido aumenta la real y activa una única evaluación probabilística de aumento de la percibida, incluso si sigue reservado. La probabilidad crece con la corrupción real acumulada. No es una tirada de descubrimiento ni acredita un delito. Usar semilla e identidad estable del hecho, sin repetir al recargar, consultar o ejecutar de nuevo una fase ya contabilizada. Sin procesos diarios adicionales, tercer indicador ni barra de riesgo. La revelación pública es independiente y no repite la erosión ya aplicada.

Referencias iniciales de equilibrado propuestas, no coeficientes definitivos: corrupción real 0–10: 10%; 10–25: 20%; 25–50: 40%; 50–75: 65%; 75–100: 85%. Usar curva progresiva sin saltos; concretar interpolación y momento de lectura del índice antes de implementar. Magnitudes orientativas por gravedad (real / percibida si se activa): leve +1/+0,5; moderada +3/+1; grave +5/+2; muy grave +8/+3 puntos de índice. Validar límites 0–100, acumulación, recuperación y revelación sin duplicidades. Las cifras requieren calibración y aprobación específica; el modelo probabilístico sí queda aprobado.

Advertencia sencilla: «La siguiente acción es ilegal y constituye un acto de corrupción. Su realización aumentará la corrupción real y podría aumentar la corrupción percibida. La acumulación de actos de corrupción incrementa el riesgo de sospechas, investigaciones y consecuencias penales y políticas a corto y largo plazo». No mostrar probabilidades exactas ni información reservada. Mantener el requisito de hechos verificables y ausencia de penalización directa de popularidad por hechos secretos.

## 10. Ampliaciones futuras

Mismo motor para investidura, coaliciones y reparto de carteras; huelgas y movilizaciones (suspensión/desconvocatoria y posibles reactivaciones); oposición jugable; acuerdos regionales; diplomacia, tratados y organizaciones internacionales; nombramientos e información reservada. Solo añadir tipos cuando exista su sistema y se autorice. El jugador en oposición puede prometer defender una medida o promoverla si gobierna, no ejecutar presupuesto estatal sin competencia. Las negociaciones no sustituyen investidura constitucional ni procesos autónomos. Futuras iniciativas de NPC reutilizarán el motor y sus cadencias, sin simular miles de negociaciones diarias ni alterar ahora la frecuencia D-182.

## 11. Rendimiento, interfaz y aceptación

Guardar bienes existentes, acuerdos relevantes, obligaciones y hechos investigables; retirar ofertas caducadas y negociaciones ordinarias sin relevancia conforme a retención común. No guardar conversaciones completas indefinidamente. Actualizaciones por periodo, no cada día. Mantener determinismo, relojes normal/acelerado, interrupciones, trazabilidad sin revelar información oculta. Pruebas de conservación monetaria y patrimonial, titularidad única, venta y regalo, rechazo/cancelación, relevos, compromisos recíprocos, cumplimiento e incumplimiento, advertencia previa, hecho real y revelación tardía. Comparar varias semillas y cortes 5/10/30 años, tamaño de guardado y tiempos; TypeScript, pruebas, compilaciones pública/interna y escritorio 1920×1080/1366×768. Debug aislado para escenarios relevantes. No alterar efectos directos legislativos, constitucionales o judiciales aprobados. Documentar resultados y límites.

## 12. Orden de trabajo

1. Patrimonio personal, cinco niveles económicos, sueldo y mercado inicial de propiedades, mapa, compra y venta ordinarias.
2. Motor común de negociación y reorganización funcional de reuniones.
3. D-185 ampliada: negociación universal, compromisos recíprocos, transferencias, secretos y núcleo jurídico necesario (véase la sección de replanteamiento).
4. Evaluación legal, advertencias y registro verificable de hechos.
5. Corrupción real y percibida, conexión con prensa y Justicia.
6. Ampliaciones de favores, Libertad y Felicidad y siguientes carteras según encargos.

El orden es una guía, no autorización de implementación. Preparar primero una base ampliable; no adelantar sistemas futuros ni rediseño artístico integral. Cifras de mercado, umbrales, fórmulas, plazos nuevos y contrapropuestas son referencias de debate hasta aprobación específica. Un manual de mecánicas para jugadores podrá desarrollarse cuando el proyecto esté maduro; por ahora mantener documentación técnica y de diseño clara, sin abrir otro encargo.

[Patrimonio y corrupción](poder-corrupcion-y-patrimonio.md) · [Presidencia](presidencia-y-sociedad.md) · [Decisiones](decisiones.md) · [Roadmap](roadmap.md)

## D-188 — Percepción social y límites del descubrimiento judicial

Aprobado por Jorge el 21 de diciembre de 2026. La corrupción percibida es el único de los dos índices que produce consecuencias sociales y políticas directas: popularidad, confianza, intención de voto, apoyo de organizaciones, movilizaciones, pérdida de apoyos parlamentarios y posibles iniciativas de moción de censura conforme a las competencias y reglas vigentes. No activar automáticamente estos acontecimientos por superar un umbral; usar los motores correspondientes cuando existan. La corrupción real nunca entra directamente en esos cálculos ni revela al público información reservada. Es indicador de conducta real para el jugador y referencia interna para posibles descubrimientos de hechos concretos, conforme a D-187. Los costes materiales efectivos de actos corruptos pueden afectar a la economía y a los servicios, y la sociedad reaccionar a resultados observables, no al índice real. Los participantes pueden reaccionar a hechos que conocen personalmente, sin trasladar ese conocimiento automáticamente a toda la sociedad.

La investigación se basa en hechos, indicios y pruebas concretos. Un caso grave suficientemente acreditado puede terminar en condena de prisión y final de partida conforme a las reglas judiciales vigentes. En D-185, la apertura, la publicidad y la resolución se tramitan por el sistema judicial ordinario. La revisión de otros orígenes, elecciones avanzadas, movilizaciones y censura parlamentaria conserva su planificación. [Poder y responsabilidad](poder-corrupcion-y-patrimonio.md#d-188--percepción-social-y-límites-del-descubrimiento-judicial)

## Comprobaciones de la primera etapa

Las campañas de referencia se compararon con `cfdb1b0`. Se utilizaron las semillas 42 y 731. Las dos campañas compraron un inmueble y un automóvil en la apertura, y vendieron y compraron más bienes durante la simulación. El guion verificó las contrapartidas en cada operación, la conservación de identidad y coordenadas, la reposición del mercado y la carga ordinaria en los cortes. Desde los cortes de 5, 10 y 30 años se recorrió el mes siguiente con ambos relojes y se compararon los movimientos y estados patrimoniales. [Guion reproducible](../scripts/check-personal-estate.mjs)

Las cinco bandas de la tabla van de Muy baja a Muy alta. Incluyen personas vivas registradas. La tabla distingue las españolas porque la presencia de dirigentes extranjeros eleva la mediana total del elenco.

| Semilla | Años | Bandas de personalidades españolas | Bandas del elenco completo | Mediana de patrimonio del elenco (USD) | Guardado base → nuevo (bytes) |
| ---: | ---: | --- | --- | ---: | ---: |
| 42 | 0 | 15 / 28 / 80 / 43 / 5 | 15 / 28 / 174 / 238 / 57 | 624.070 | 1.350.024 → 1.358.903 |
| 42 | 5 | 4 / 38 / 98 / 46 / 4 | 8 / 50 / 149 / 300 / 67 | 650.047 | 1.564.735 → 1.570.223 |
| 42 | 10 | 5 / 36 / 103 / 57 / 6 | 6 / 51 / 138 / 339 / 78 | 748.545 | 1.825.943 → 1.831.735 |
| 42 | 30 | 1 / 13 / 145 / 83 / 9 | 2 / 32 / 211 / 385 / 121 | 980.935 | 2.915.119 → 2.922.523 |
| 731 | 0 | 17 / 31 / 79 / 41 / 3 | 17 / 31 / 163 / 239 / 62 | 628.759 | 1.350.022 → 1.359.014 |
| 731 | 5 | 4 / 41 / 92 / 45 / 3 | 4 / 54 / 142 / 279 / 82 | 701.845 | 1.548.843 → 1.554.179 |
| 731 | 10 | 3 / 40 / 95 / 57 / 4 | 3 / 50 / 124 / 316 / 99 | 795.270 | 1.823.887 → 1.829.791 |
| 731 | 30 | 1 / 11 / 125 / 76 / 4 | 2 / 30 / 187 / 344 / 153 | 985.181 | 2.925.715 → 2.932.711 |

Hubo 28 operaciones y 8 bienes finales en la semilla 42, frente a 24 operaciones y 4 bienes en la 731. La liquidez final fue 147.715 y 265.247 USD. El patrimonio neto fue 3.129.711 y 1.777.352 USD. Las compras vaciaron hasta dos plazas simultáneas y cada revisión volvió a 24. A lo largo de 30 años se observaron ofertas de automóviles desde 16.853 USD y de aeronaves hasta 170,3 millones nominales. Los intervalos del catálogo aplican a la apertura. Los precios de oferta de trimestres posteriores se expresan a precios corrientes. La riqueza de las personalidades no es un dato representativo de toda la población. La popularidad final coincidió con la referencia en cada semilla, con 49,9 % y 39,1 %, respectivamente.

| Semilla | Día ordinario (ms) | Cierre mensual (ms) | Revisión trimestral (ms) | Cierre anual (ms) |
| ---: | ---: | ---: | ---: | ---: |
| 42 | 8,65 → 7,85 | 135,87 → 119,06 | 135,55 → 118,00 | 136,42 → 127,20 |
| 731 | 8,57 → 7,64 | 120,08 → 110,20 | 121,91 → 106,50 | 124,32 → 118,20 |

Las cifras son medianas de pasadas separadas con otros procesos activos. Sirven para detectar un cambio de orden de magnitud. La cuenta y el mercado añaden entre 6.996 y 7.404 bytes a los guardados a 30 años. La prueba independiente de recursos terminó con 3.007.788 bytes de estado ajeno al patrimonio y 26.027 bytes de cuenta y mercado en JSON sin comprimir. La prueba mantiene el presupuesto anterior para el resto del estado y comprueba por separado un límite de 30.000 bytes para la cuenta y el mercado en ese escenario sin adquisiciones.

### Ejemplos verificados en partida

- **Compra.** En la semilla 42, el apartamento de 87 m² de Donostia-San Sebastián costó 243.918 USD. De los 800.000 USD de apertura quedaron 556.082 líquidos. El bien entró valorado por los 243.918 USD pagados y el patrimonio bruto siguió en 800.000 USD inmediatamente tras comprar.
- **Valoración.** En el primer cierre anual de esa campaña, tras votar un sueldo de 96.000 USD, el apartamento pasó a 250.774 USD. El aumento de 6.856 USD quedó en el inventario.
- **Venta.** El 90 % de 250.774 USD se redondeó a 225.697 USD. Los 625.161 USD de liquidez antes de vender pasaron a 850.858 USD.
- **Pago presidencial.** El sueldo de 96.000 USD entró en vigor el 8 de enero. El abono de enero fue 7.982 USD, conciliado con la suma de los dos tramos de vigencia. Con un relevo durante ese mes, cada antiguo o nuevo titular conserva su propio devengo. [Reglas de Hacienda](hacienda-publica.md#sueldo-y-multas-en-el-cierre-mensual)

El recorrido se probó en Chromium a 1920 × 1080 y 1366 × 768. Incluyó nueva campaña, consulta de ficha y mercado, compra de dos categorías, localización y cambio de capa, votación vinculante, sueldo, revisión trimestral, cierre anual, guardado y reapertura, venta, cobro de una multa de 12.000 USD en el siguiente cierre y comprobación de la privacidad de dos personalidades. Los escenarios de motor cubren saldo insuficiente, concurrencia de multas, relevos, sueldo cero, pérdida patrimonial, inflación y crecimiento, depreciación y valor residual. [Patrimonio](../src/game/estate/estate.test.ts) · [Remuneración](../src/game/finance/remuneration.test.ts) · [Liquidación y atrasos](../src/game/finance/personalPayments.test.ts)

Pasaron TypeScript, las 336 pruebas automatizadas y las compilaciones pública e interna. La versión pública permitió consultar las 24 ofertas y sus archivos no incluyeron las herramientas de Debug. La interna incluye el registro de actuaciones patrimoniales. Las compilaciones conservan el aviso de Vite sobre el tamaño del paquete principal. [Herramientas internas](debug.md)

## Ampliación aprobada tras pruebas — etapa 1B

[D-189–195: bienestar personal](bienestar-personal.md) se intercala entre la primera etapa realizada y la negociación universal. Añade beneficios de adquisición, posesión y utilización, personalidad propia, médico, supervivencia, saturación y estabilidad visual. La retención de 24 meses descrita arriba sigue siendo el comportamiento implementado; D-195 añade un máximo pendiente de 30 movimientos almacenados. Las observaciones de equilibrio y liquidez NPC figuran en el nuevo documento. D-184–188 conservan vigencia.

## Etapa 1B: bienestar patrimonial sin anticipar negociación

El beneficio de adquisición se aplica al ejecutar la compra, no al abrir una oferta. El inventario propio aporta comodidad agregada y la ficha del bien permite reservar su uso por la agenda. Los beneficios comparten saturación por familia y no cambian el mercado ni la contabilidad. Movimientos: máximo 30 dentro del límite de 24 meses, sin alterar saldos, inventario ni pendientes. [Fórmulas y ejemplos](bienestar-personal.md#implementación-de-la-etapa-1b) · [Alcance de D-184 en la etapa 2](propuestas-y-negociacion.md)


## D-185 — El arte de negociar

El replanteamiento de `171f9c9` y las precisiones posteriores al encargo se aplican en esta entrega local. El coste en minutos de cada ronda que figuraba en D-217 se sustituye por un único tramo por negociación. La disposición limita las rondas y se guarda con el borrador. El catálogo común atribuye cada actuación a quien puede realizarla. [Motor y catálogo](propuestas-y-negociacion.md) · [Pruebas de entrega](handoff.md#entrega-de-d-185--el-arte-de-negociar)

**Principio permanente.** Todo aquello sobre lo que una persona tenga capacidad de actuación, disposición o influencia podrá formar parte de una negociación, sea legal o ilegal. La ilegalidad no equivale a imposibilidad material: advertir y dejar decidir cuando la actuación sea realizable; impedir lo imposible y explicar por qué. La libertad no garantiza aceptación, cumplimiento ni impunidad. Incorporar tipos negociables conforme existan sus sistemas efectivos, sin acciones ficticias ni resultados garantizados fuera de la competencia del interlocutor.

- Reutilizar reuniones D-217, sus tres pestañas, tiempo común, historial y editor bilateral. Ofertas unilaterales o recíprocas, condiciones combinables, aceptación, rechazo y contrapropuestas concretas de la otra parte; el jugador puede aceptar, modificar o abandonar. La contraparte defiende intereses propios. No crear motores paralelos por familia. Conservar borradores gratuitos, determinismo, límites de tiempo y evitar repetición abusiva. Los costes de nuevas rondas y sus límites quedan por concretar.
- Dinero, regalos, compraventas, intercambios de bienes y compromisos políticos o institucionales compatibles con las facultades reales. Liquidez NPC distinta de patrimonio agregado; titularidad única de bienes relevantes, sin inventario universal. Validar disponibilidad y autoridad al presentar y ejecutar, conservar dinero y valor sin duplicaciones, intercambios indivisibles atómicos y obligaciones futuras verificables de ambas partes en el registro común. Revisar REV-PAT-003 antes de fijar el modelo.
- Las nuevas partidas empiezan con 100.000 USD y un inventario vacío. Las compras conservan los mismos requisitos. Una compraventa, un regalo o un intercambio negocian el cambio de titularidad y el precio si lo hay. Cada bien conserva identificador, valoración y coordenadas. El uso agendado por el titular anterior se cancela al hacer la cesión.
- Adelantar el núcleo de D-186 necesario para estas operaciones: evaluación jurídica de los términos completos, advertencia previa, registro del hecho realmente cometido y posibilidad efectiva de rechazo, denuncia y persecución mediante los sistemas existentes. Ofrecer dinero o bienes a cambio de favores políticos indebidos es ilegal; una compraventa o regalo legítimos no son automáticamente corrupción. La amenaza para obtener favores también se evalúa jurídicamente. Cancelar antes de presentar no comete el acto; una oferta ilegal presentada puede constituir un hecho perseguible aunque se rechace. Separar oferta, aceptación, ejecución, conocimiento y publicidad. Integridad alta favorece el rechazo de propuestas corruptas, sin automatismos; considerar atributos, intereses, relación, situación económica y riesgo, sin revelar valores reservados ni porcentajes de aceptación. Mantener los principios aprobados D-186 a D-188; concretar antes de implementar qué integración de índices y consecuencias resulta imprescindible ahora, sin dejar acciones ilegales gratuitas ni presentar como completo un motor parcial.
- Secretos: registro común de hechos reservados y conocimiento por identidad, separado de su publicidad. Pestaña «Secretos» en las fichas de personalidades con el texto «Estos son los secretos conocidos por ti de este personaje». Representación visual como archivos o documentos confidenciales, no mera lista; mostrar solo información conocida, sin revelar número de secretos desconocidos. Estado vacío natural. Permitir incorporar secretos conocidos a negociaciones como instrumento de influencia o presión, con reacción propia de la contraparte y evaluación jurídica. No garantizar obediencia ni borrar el hecho por utilizarlo; concretar límites y consecuencias antes de implementar. No inventar hechos sobre personajes para rellenar la interfaz.
- Debug interno: generar secretos de prueba vinculados a personalidades y controlar si el jugador los conoce, utilizando el mismo registro real. Probar desconocimiento, descubrimiento, negociación y consecuencias. Excluir herramientas y datos de prueba de la compilación pública. La investigación avanzada, generación autónoma de secretos y vías sistemáticas de descubrimiento quedan para encargos posteriores de Inteligencia; aprovechar hechos conocidos reales cuando existan.
- Diplomacia futura: gobernantes extranjeros utilizarán las mismas reuniones, propuestas, contrapropuestas y compromisos, con capacidades y actuaciones específicas de tratados, paz, guerra, apoyos, logística, territorios y construcción conjunta, sujetas a competencias y sistemas reales. No implementar esas acciones ni un motor diplomático separado ahora. La iniciativa autónoma de nuevas reuniones negociadoras queda para una ampliación posterior; ahora sí se desarrolla la respuesta activa dentro del encuentro.

**Power is earned.** Los acuerdos y el cumplimiento dan acceso a influencia que se puede observar en la valoración de los colectivos, en la prensa, en la popularidad y en las elecciones. Una declaración puede producir un impacto inmediato cuya fuerza se atenúa. La confianza y el cumplimiento construyen un respaldo más duradero. [Opinión, prensa y elecciones](presidencia-y-sociedad.md#repercusión-pública-y-mediática)

La advertencia jurídica se confirma para los términos exactos. Una oferta impropia de 5.000 USD que se comunica y se rechaza queda registrada, con el dinero todavía en la cuenta. El intercambio se ejecuta en conjunto si se acepta y siguen vigentes las condiciones materiales. Un pago futuro queda a cargo del obligado hasta el vencimiento. El jugador puede abonarlo desde Compromisos y la contraparte decide conforme a su confianza, integridad, disposición y saldo. Las obligaciones de cartera siguen pendientes durante un relevo y usan la asignación y el pago ordinarios. Los acuerdos compuestos distinguen su ejecución y las obligaciones pendientes y resueltas.
