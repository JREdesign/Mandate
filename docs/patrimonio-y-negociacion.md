# Patrimonio personal y motor común de negociación

Diseño aprobado por Jorge el 21 de diciembre de 2026. Pendiente de implementación por encargos sucesivos. D-183 a D-186. No autoriza por sí solo cambios de código.

## 1. Filosofía

La complejidad está en las opciones que se generan y sus consecuencias, no en dar al jugador millones de cosas en las que pensar. Mandate es un juego de estrategia política, no una hoja de cálculo ni un simulador doméstico. El jugador encarna una persona que ejerce poder y conserva su identidad, bienes y relaciones al cambiar de cargo. Un conjunto reducido de elementos combinables debe producir situaciones variadas, decisiones difíciles y resultados emergentes. Reutilizar relaciones D-179, reuniones D-180, compromisos D-181, comunicaciones D-182, Hacienda, Justicia y calendario. No introducir IA externa ni sistemas paralelos por ministerio o modo de juego.

## 2. Primera entrega: patrimonio y sueldo

Ampliar la cuenta personal existente, sin sustituir sus movimientos ni duplicar dinero. Liquidez, valor actual de bienes, patrimonio neto, ingresos y obligaciones pendientes son conceptos distintos. USD completos; conversiones exactas con Hacienda. Compra con recursos personales, venta devuelve liquidez, transferencia cambia titularidad una sola vez. No confundir patrimonio con efectivo disponible para multas. Mantener cuentas del Estado, partido y persona separadas. No crear hipotecas, seguros, gastos domésticos, mantenimiento individual ni inventarios masivos de NPC.

Remuneración presidencial: Hacienda → Legislación → Retribuciones públicas → Remuneración presidencial, mismo expediente desde ficha personal. Aplicar D-158: importe anual no negativo en USD completos, cero permitido, sin techo artificial, votación ordinaria, consecuencias contextuales y abono efectivo único por Hacienda al titular correspondiente. No modificar magnitudes legislativas ya aprobadas. Resolver explícitamente los límites de meses parciales y obligaciones concurrentes antes de cambiar su comportamiento.

Ficha propia: Resumen, Finanzas, Propiedades y Trayectoria como organización funcional propuesta; no fijar estética definitiva. Mostrar saldo, bienes, valoración, ingresos, obligaciones y movimientos relevantes con trazabilidad. El lujo legal no es corrupción ni concede apoyo político automático.

## 3. Posición económica de las personalidades

Cinco niveles visibles: Muy baja, Baja, Media, Alta, Muy alta. Saldo y patrimonio exactos ajenos reservados. Inicialización según edad, profesión, trayectoria y contexto económico, evolución mediante ingresos y transacciones reales, multas y hechos relevantes. No simular consumo cotidiano. Codicia, integridad y ambición independientes; la necesidad económica no demuestra culpabilidad. D-171 sigue vigente.

Umbrales iniciales propuestos para España, pendientes de calibración: menos de 25.000 USD; 25.000 a menos de 100.000; 100.000 a menos de 500.000; 500.000 a menos de 2.000.000; desde 2.000.000. Adaptación futura al contexto nacional. No convertir estas cifras en valores definitivos sin aprobación. Evitar que la apertura provisional actual concentre artificialmente a todos los contactos en el mismo nivel.

## 4. Mercado procedimental de propiedades

Separar catálogo extensible de tipos y generador de ofertas. Categorías iniciales: inmuebles (apartamentos, áticos, casas, chalés, mansiones), automóviles (ordinarios, deportivos, lujo), embarcaciones (recreo, yates), aeronaves (helicópteros, aviones privados). Añadir contenido posteriormente mediante datos, no reescribir el motor. Cada oferta combina tipo, calidad, ubicación, características representativas y precio coherente con economía y categoría. No usar marcas reales obligatoriamente ni depender de imágenes externas en ejecución.

Referencia provisional: 20–30 ofertas simultáneas, revisión trimestral, sustitución del 20–35 % por trimestre, valoración anual. No renovar al abrir ventana o recargar partida. Semilla, periodo e identidad estables; ofertas no adquiridas desaparecidas no necesitan histórico. Compras retiran oferta; bienes adquiridos conservan identidad, titular, fecha, precio de adquisición, valoración y ubicación. Precio y valoración no son necesariamente iguales. Evolución anual contextual (inmuebles según economía, vehículos generalmente depreciación); sin prometer ganancias. Venta ordinaria al mercado con precio y condiciones comprensibles; no duplicar activo y efectivo ni permitir arbitraje artificial. Los coeficientes y catálogo concreto se acordarán al implementar.

Mapa: clasificación activable «Propiedades personales», iconos representativos y coordenadas persistentes plausibles. Desde inventario localizar bien; desde icono abrir ficha. Inmuebles en localidades, vehículos en ubicación habitual, barcos en puertos y aeronaves en aeropuertos; sin seguimiento diario. Reutilizar mapa existente, no crear mapa privado. Mostrar únicamente bienes cuyo conocimiento corresponda al jugador.

## 5. Bienes y dinero como contrapartidas

Compraventa ordinaria, venta negociada a otra personalidad, regalo, intercambio y transferencias económicas. Posibilidad de ofrecer o solicitar bienes y dinero junto a actuaciones políticas. La legalidad depende del conjunto, autoridad, finalidad y normas vigentes; una venta legítima o regalo familiar no equivale automáticamente a corrupción. No implementar confiscación ni fiscalidad doméstica avanzada sin encargo.

Inventario detallado del jugador; patrimonio agregado de NPC. Si un bien individual cambia de manos en una negociación relevante, conservar su identidad y titularidad mientras sea necesario para una transferencia, compromiso o investigación. Contabilizar su valor una sola vez en el patrimonio del receptor, sin generar dinero ni crear un inventario general de todos los personajes. Definir liquidación, valoración y eventual retorno antes de implementar transferencias. Validar disponibilidad y titularidad al presentar y ejecutar.

## 6. Motor común de negociación

Dentro de una reunión, distinguir conversación informal, negociación y compromisos. Mantener las conversaciones y sus efectos actuales; sustituir progresivamente las peticiones concretas por un editor común, no eliminar capacidades existentes. Dos columnas: «Tú ofreces» y «Tú solicitas» (lo que ofrece la contraparte). Añadir, configurar y retirar elementos en ambas partes; resumen comprensible antes de presentar. Permitir propuestas unilaterales legítimas (regalos, peticiones, compromisos), no exigir intercambio artificial. La interfaz debe sentirse como un juego, no un formulario contable.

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

Cancelar no comete ningún acto. Presentar una oferta ilegal puede constituir por sí mismo un hecho de corrupción aunque se rechace, si así lo clasifica el evaluador. Aceptación y ejecución son hechos distintos; registrar solo lo efectivamente ocurrido y no contar dos veces el mismo acto. No inventar culpabilidad ni transferencias. Mantener registro compacto verificable de hecho, participantes, fecha, conocimiento, evidencias, beneficio efectivo y referencia al acuerdo, conforme a D-168. Justicia y prensa descubren hechos concretos mediante sus mecanismos, no deducen delitos del índice. Conservar información reservada y publicidad separadas; aplicar D-169 y cobertura D-177. No activar un motor incompleto de corrupción bajo la apariencia de que ya funciona: la fase de advertencias y registro prepara su integración posterior, con alcance explícito.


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
3. Integración de compromisos recíprocos y transferencias entre personalidades.
4. Evaluación legal, advertencias y registro verificable de hechos.
5. Corrupción real y percibida, conexión con prensa y Justicia.
6. Ampliaciones de favores, Libertad y Felicidad y siguientes carteras según encargos.

El orden es una guía, no autorización de implementación. Preparar primero una base ampliable; no adelantar sistemas futuros ni rediseño artístico integral. Cifras de mercado, umbrales, fórmulas, plazos nuevos y contrapropuestas son referencias de debate hasta aprobación específica. Un manual de mecánicas para jugadores podrá desarrollarse cuando el proyecto esté maduro; por ahora mantener documentación técnica y de diseño clara, sin abrir otro encargo.

[Patrimonio y corrupción](poder-corrupcion-y-patrimonio.md) · [Presidencia](presidencia-y-sociedad.md) · [Decisiones](decisiones.md) · [Roadmap](roadmap.md)

## D-188 — Percepción social y límites del descubrimiento judicial

Aprobado por Jorge el 21 de diciembre de 2026. La corrupción percibida es el único de los dos índices que produce consecuencias sociales y políticas directas: popularidad, confianza, intención de voto, apoyo de organizaciones, movilizaciones, pérdida de apoyos parlamentarios y posibles iniciativas de moción de censura conforme a las competencias y reglas vigentes. No activar automáticamente estos acontecimientos por superar un umbral; usar los motores correspondientes cuando existan. La corrupción real nunca entra directamente en esos cálculos ni revela al público información reservada. Es indicador de conducta real para el jugador y referencia interna para posibles descubrimientos de hechos concretos, conforme a D-187. Los costes materiales efectivos de actos corruptos pueden afectar a la economía y a los servicios, y la sociedad reaccionar a resultados observables, no al índice real. Los participantes pueden reaccionar a hechos que conocen personalmente, sin trasladar ese conocimiento automáticamente a toda la sociedad.

La Justicia y la prensa no son omniscientes: no garantizar el descubrimiento de todos los actos, ni siquiera con corrupción real muy alta, campañas largas o instituciones eficaces. Algunos hechos pueden permanecer desconocidos para siempre. Investigar hechos verificables, indicios y pruebas concretos, no condenar por puntuación real o percibida. No imponer cuotas de descubrimiento ni inmunidad artificial a casos graves. Un solo caso grave suficientemente acreditado puede terminar en condena de prisión y final de partida según las reglas judiciales vigentes, aunque los demás actos sigan ocultos y la percepción pública sea baja. Mantener las escalas judiciales aprobadas, independencia, garantías y ejecución efectiva; reconciliar repercusiones públicas para no duplicar el mismo daño. D-188 precisa D-118, D-186 y D-187; no modifica código ni autoriza adelantar corrupción, elecciones avanzadas, movilizaciones o censura parlamentaria.
