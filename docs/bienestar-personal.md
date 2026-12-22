# Bienestar personal, personalidad y refinamiento de patrimonio

Diseño aprobado conceptualmente por Jorge el 21 de diciembre de 2026 tras probar la primera etapa patrimonial (`f102a94`). D-189 a D-195. La etapa 1B está implementada en el alcance que recoge la sección técnica; el resto conserva su estado de diseño. Los coeficientes, probabilidades, plazos y ejemplos de balance no son cifras aprobadas salvo los límites explícitos. No sustituye D-184 a D-188.

## 1. Objetivo y alcance

El jugador interpreta una persona, no solo un Gobierno. La supervivencia física y psicológica, la personalidad y el patrimonio deben generar decisiones interesantes sin convertir Mandate en un simulador doméstico. Etapa 1B entre patrimonio ya realizado y negociación universal: estabilidad de ventanas, coherencia de ficha y HUD, bienestar, médico, utilización de bienes y retención de movimientos. Integridad en negociación ilegal y codicia en descubrimiento patrimonial se conectarán cuando existan sus motores; no simular investigaciones ficticias ni adelantar inteligencia. Conservar sueldo, mercado, identidad, relaciones, legislación y contabilidad existentes.

## 2. D-189 — Ventanas estables

Revisar el sistema común y sus consumidores, no solo la ficha propia. Secciones de una misma ventana deben conservar anchura, altura y posición coherentes al cambiar pestaña, seleccionar filas, actualizar cifras o desplegar detalles. No imponer una medida universal ni rigidez absoluta: dimensiones iniciales adecuadas a cada función, adaptación al espacio de escritorio y crecimiento controlado del contenido dentro de la ventana. Una lista de propiedades puede crecer hacia su área disponible sin recentrar ni redimensionar continuamente el marco. Desplazamiento interno cuando sea necesario; cabecera, navegación y cierre estables. Respetar posición elegida por el usuario. Menús contextuales, tooltips y pequeños diálogos pueden ajustarse a contenido. No es un rediseño artístico. Verificar 1920×1080 y 1366×768, ventanas desplazadas, listas vacías y largas, cambios de pestaña y actualizaciones durante el reloj.

## 3. D-190 — Información personal y HUD

Una fuente de verdad por atributo e identidad. Auditar antes de implementar los modelos existentes de presidente y contactos; no presumir que todos tienen salud, estrés o codicia implementados. Mostrar todos los atributos personales propios pertinentes en la ficha abierta desde el retrato, incluidos los que hoy solo aparecen en Presidencia. Mantener cifras numéricas coherentes en Presidencia y ficha personal, incluso en la futura oposición. No confundir información de Estado con información personal.

Debajo de popularidad en el HUD: dos barras compactas, Salud verde con icono de corazón y Estrés naranja con icono de cerebro, ambas con porcentaje visible. Tooltip al hover explica significado, factores reales relevantes, evolución y umbral crítico; no inventar desgloses ni probabilidades. Iconos y texto permiten distinguir sin depender solo del color. No duplicar estado ni añadir controles innecesarios. Mantener popularidad y navegación existentes.

En NPC conservar comportamiento autónomo vigente y visibilidad pública actual. Salud, estrés, patrimonio exacto, integridad, ambición, codicia y secretos reservados podrán descubrirse mediante inteligencia futura según disponibilidad y acreditación; posición económica cualitativa sigue pública. Informes fechados, potencialmente incompletos o desactualizados; no acceso omnisciente. Secretos aprovechables al estilo de los ganchos de CK3, adaptados al marco D-171–174, sin garantía de chantaje exitoso ni revelar datos ocultos por tooltips.

## 4. D-191 — Personalidad del jugador

Integridad, ambición y codicia tienen efectos específicos para el jugador, sin cambiar el comportamiento autónomo de NPC. Reutilizar atributos existentes o completar únicamente los ausentes; escala 0–100. No impedir decisiones por personalidad.

- Integridad: cuanto mayor, más difícil desenvolverse en actos y acuerdos corruptos, mayor coste personal de estrés y posible necesidad de ofrecer mayores contrapartidas. El receptor conserva su propia valoración, competencia, intereses, integridad y codicia. No imponer un precio universal de soborno. Integridad disminuye con actos corruptos efectivamente cometidos y puede recuperarse lentamente con conducta íntegra sostenida; no premiar acciones triviales repetidas. No confundir integridad con corrupción real o percibida. Conectar a negociación y evaluación legal cuando estén disponibles.
- Ambición: amplifica beneficios de salud/estrés de adquisiciones y satisfacción patrimonial, con rendimientos decrecientes. También puede amplificar alivio por éxitos políticos y estrés por derrotas relevantes. No duplicar repercusiones políticas ni premiar repetidamente el mismo hecho.
- Codicia: mayor exposición a investigaciones asociadas a compras y ostentación patrimonial; puede modular satisfacción de adquisición. Traducir a circunstancias observables, no a conocimiento mágico de un atributo. Compra legítima no constituye delito ni prueba de corrupción; posible interés periodístico o indicios contextualizados si hay hechos reales. Respetar D-168, D-186–188: no inventar culpabilidad, no subida automática de corrupción por riqueza. Conectar al motor futuro de hechos, prensa y Justicia. No cambiar fórmulas NPC por estos efectos propios.

## 5. D-192 — Salud, estrés y supervivencia

Salud y estrés 0–100, acotados. Salud 0 implica fallecimiento efectivo y final de campaña; estrés 100 puede matar, no muerte automática. Una crisis crítica puede causar pérdida de salud, hospitalización o fallecimiento, con evaluación determinista por episodio, sin tirada mortal diaria ni repetición por recargar. Definir recuperación y reactivación coherentes, avisos previos y efectos verificables. Reutilizar calendario, identidad, interrupciones críticas y final de campaña; no crear un final paralelo. Conservar finales judiciales y demás reglas vigentes.

Estrés aumenta por derrotas legislativas, manifestaciones, reacciones negativas, popularidad baja, crisis, traiciones, compromisos incumplidos, investigaciones y acciones contrarias a integridad. Distinguir acontecimientos puntuales de presión sostenida, evitar duplicar un mismo efecto o castigar diariamente el mismo hecho sin justificación. Éxitos, resolución de crisis, descanso, médico y patrimonio pueden aliviarlo. Salud puede bajar por edad, enfermedades, accidentes, atentados y estrés sostenido; no crear ahora motores completos de terrorismo o enfermedades. Salud no equivale a popularidad. Avisos de estado crítico mediante canales existentes, pausa solo cuando proceda. Los umbrales intermedios y probabilidades quedan por calibrar; como ejemplo 75–89 grave y 90–99 crítico. La riqueza no garantiza inmortalidad.

## 6. D-193 — Médico y propiedades utilizables

Reutilizar el médico personal existente y el sistema de agenda/reuniones. Acciones específicas: reconocimiento, consulta por estrés y tratamiento/recuperación de salud. Competencia, estado y tiempo dedicado condicionan resultados. Atención efectiva, no beneficio por abrir ventana o reservar/cancelar. No repetir citas instantáneas ni permitir solapamientos. Nueva emergencia no queda bloqueada por saturación de tratamientos rutinarios.

Tres beneficios diferenciados de propiedades:
1. Adquisición: compra efectiva aumenta salud y reduce estrés una vez, según tipo, valor relativo, personalidad y saturación; no por vista previa, venta ni recarga.
2. Posesión: pequeño efecto sostenido de condiciones de vida, agregado con rendimientos decrecientes y techo; no multiplicar por número de bienes sin límite.
3. Utilización: acción en el detalle del bien propio, dedicar horas o días según categoría, con beneficio de salud y/o estrés. Vivienda para descanso, chalet/mansión para estancia, coche para paseo, barco/yate para recreo, aeronave para viaje privado. Duraciones y magnitudes pendientes de balance; no todos los bienes tienen idénticos efectos.

Agenda y calendario comunes, sin simular conducción, vuelos, navegación o vida doméstica. El país sigue funcionando durante el descanso; acontecimientos urgentes pueden interrumpirlo, con beneficio proporcional al tiempo efectivamente dedicado y sin duplicación. No bloquear toda la gestión ni omitir decisiones obligatorias. Verificar propiedad y disponibilidad al comenzar y concluir; venta, muerte o pérdida del bien resuelven actividad coherentemente. No permitir beneficios por cancelar, reprogramar o ejecutar dos veces. Una actividad personal no puede ocupar simultáneamente el mismo tiempo que otra incompatible.

## 7. D-194 — Saturación, decay y prevención de abusos

Preferir costes reales, rendimientos decrecientes y recuperación temporal frente a prohibiciones arbitrarias. Mantener restricciones naturales (saldo, propiedad, tiempo, salud máxima, competencia legal). Acción repetida pierde eficacia; al dejar de realizarla recupera gradualmente el efecto completo. Modelo compartido con familias de adquisiciones, ocio/descanso y atención médica. Cambiar de bien, médico o acción equivalente no reinicia saturación; familias independientes cuando no hay motivo causal para acoplarlas. Ajustar subtipos solo si aportan valor, sin vías de evasión. La saturación médica no impide atender emergencias nuevas.

Propuesta técnica ligera: por identidad y familia, guardar saturación acotada y fecha de actualización. Recuperación bajo demanda mediante S(t)=S0·2^(-d/h), donde d es tiempo simulado transcurrido y h semivida configurable. Eficacia 1−S(t); tras uso, aumentar saturación de forma acotada, por ejemplo S'=S+(1−S)·k. k, h y umbral residual para recuperar 100% pendientes de calibración. Ejemplo no normativo: k=.35 da beneficios relativos 100%,65%,42%,27% en usos inmediatos sucesivos. Adquisiciones recuperan más lentamente (semanas/meses), descanso y médico según actividad. Duración e intensidad reales deben importar; dividir una actividad en muchas pequeñas no puede aumentar artificialmente el beneficio. Posesión usa techo y rendimientos decrecientes sin decay temporal.

No conservar históricos ilimitados para calcular saturación ni recorrer todas las propiedades o NPC diariamente por esta razón. Cálculo de consulta puro; actualizar solo al ejecutar efectos efectivos o en cierres pertinentes. Persistir en guardado por identidad; no resetear por venta, nueva compra, cambio de cargo, médico, ventana, guardado/carga. La venta al 90% existente no basta como protección. Probar alternancia de categorías, compra/venta repetida, citas repetidas, cancelaciones, recargas, avance rápido y recuperación tras inactividad. Evitar inmunidad a muerte por riqueza. Mostrar explicación comprensible del beneficio reducido, sin nueva barra permanente de saturación.

## 8. D-195 — Retención y pendientes de interfaz/cartografía

Movimientos efectivos personales: máximo de los últimos 30 realmente almacenados, además de la caducidad vigente de 24 meses. Aplicar al registrar, cargar/migrar y depurar; orden estable incluso con varios movimientos en misma fecha. No limitar solo la presentación. Saldo, inventario, multas pendientes, compromisos, hechos corruptos, pruebas y referencias judiciales conservan su propio ciclo de vida; borrar una fila no revierte operaciones ni elimina pruebas. No crear un segundo histórico ilimitado. La cifra 30 es aprobada.

Capas del mapa: rediseño futuro por crecimiento de ministerios y datos. Evitar menú gigantesco; estudiar familias funcionales, búsqueda, favoritas, accesos desde carteras y resumen de capas activas. No es un diseño visual definitivo ni autorización para rehacerlo ahora. Mantener registro común, distinción de capas temáticas exclusivas y marcadores compatibles.

## 9. Observaciones de equilibrio pendientes (no cambios aprobados)

- Principal observación de Jorge: casi desaparecen NPC de posición económica baja y muy baja en campañas largas. Semilla 42, España: 15/28/80/43/5 al inicio y 1/13/145/83/9 a 30 años; semilla 731: 17/31/79/41/3 y 1/11/125/76/4. Revisar ahorro acumulado, pérdidas, inflación, contexto nacional, umbrales y generación/relevo. No imponer cuotas ni empobrecer artificialmente; preservar diversidad económica plausible. No confundir riqueza de personalidades con población.
- Observar variedad, precios, renovación y atractivo del mercado, apreciación inmobiliaria y depreciación móvil, consecuencias políticas/sociales del sueldo, usabilidad del mapa y diversión de progresión personal. No son errores confirmados ni autorización para recalibrar.
- Antes de transferencias negociadas, revisar distinción entre patrimonio agregado NPC y liquidez realmente disponible: el saldo agregado actual no debe convertir toda riqueza en dinero gastable. Es una cuestión técnica a resolver, no fórmula aprobada.

## 10. Validación y secuencia

Auditar código actual antes de fijar coeficientes. La etapa 1B se detalla a continuación; se mantienen separadas las integraciones futuras de negociación, corrupción e inteligencia. Mantener decisiones de salario y legislación aprobadas. Pruebas de límites 0/100, muerte por salud, crisis de estrés sin reroll, avisos y fin efectivo, identidad tras relevo, beneficios únicos, tiempo real simulado, saturación y recuperación, privacidad NPC, migración de guardados, 30 movimientos y conservación de obligaciones. Recorridos de 5/10/30 años con varias semillas, medir supervivencia y dificultad sin forzar resultados, tamaño de guardado y tiempos de cierre; comprobar ambos relojes y resoluciones de escritorio. Debug bajo demanda para casos críticos, sin incluirlo en versión pública. Documentar fórmulas y resultados reales; no declarar pruebas no realizadas. No implementar sin encargo posterior de Jorge.

## Implementación de la etapa 1B

Los valores siguientes corresponden al motor, no a una nueva aprobación del balance. Salud y estrés viven en la ficha del personaje, en puntos de 0 a 100 y con tres decimales internos. Las partidas anteriores conservan valores válidos de la ficha o de Presidencia; en su ausencia, empiezan en 86/24. La codicia inicial se genera una vez con semilla de campaña, entre 18 y 90. No hay un motor nuevo de enfermedades, inteligencia ni negociación.

### Presión diaria y supervivencia

Sea C la comodidad del inventario y S el estrés antes del paso. El objetivo es 25 + impopularidad + economía + conflicto + procedimientos − 5C. Impopularidad: (45 − popularidad) × 0,98, acotada a 0–32. Economía: máximo de −4,5 × crecimiento del PIB, 1,65 × (paro − 13), 1,7 × (inflación − 6) y 2,4 × estrés financiero, acotado a 0–25; paro por defecto 10. Conflicto: máximo de 0,58 × (48 − estabilidad), 2,5 por huelga + 1,6 por protesta y 6 si hay censura, acotado a 0–23. Se añaden 13 si hay al menos un procedimiento propio activo conocido. El estrés se mueve un 4,1 % de la distancia al objetivo, como máximo ±2,05 puntos al día.

La referencia de salud es 88 − 1,25 × máx(0, edad − 52), acotada a 28–88. El cambio diario es 0,007 × (referencia − salud), acotado a ±0,30, menos 0,017 × máx(0, edad − 77), menos 0,014 × máx(0, S − 58), más 0,085C × (1 − salud/100). Ejemplo sin presión ni bienes: a 50 años con salud 70 y estrés 50, el siguiente paso deja salud 70,126 y estrés 48,975.

Eventos registrados de legislación, compromisos o transiciones políticas aportan presión o alivio, multiplicados por 0,65 + ambición/100 y con un único presupuesto absoluto diario de 10 puntos. En las audiencias existentes, el reparo al soborno o chantaje reduce su valoración en integridad × 0,08. Al registrar esas actuaciones, el estrés suma severidad × (1 + integridad/25), y la integridad baja 1,8 × severidad (1 para soborno; 0,85 para chantaje). Pasados 180 días sin esa conducta, la integridad recupera 0,35 al comenzar cada mes hasta su valor inicial. No cambia la autonomía NPC; la negociación universal y el descubrimiento por ostentación siguen pendientes.

El rechazo ordinario parte de 1 punto más el 26 % de la pérdida de popularidad ya calculada. En una reforma constitucional rechazada parte de 2 puntos más ese mismo 26 %. La aprobación ordinaria alivia hasta 1,6 puntos según la intensidad de la medida si alcanza 0,2. Una reforma aprobada alivia 2,6 puntos. Si el partido del jugador queda primero en las elecciones, el personaje recibe 5 puntos de alivio. La derrota suma 6 puntos. Una censura fallida alivia 2 puntos y pasar a oposición tras perder la votación suma 7. Los compromisos de asignación aportan el 22 % de su efecto relacional. Cada una de esas cifras se aplica antes del factor de ambición y del tope diario.

El primer aviso se activa en estrés ≥85 o salud ≤35; se rearma en estrés ≤72 o salud ≥45. Con estrés 100 y sin crisis abierta se hace una evaluación determinista por episodio. La pérdida de salud es 14 + 0,12 × (100 − salud); el riesgo simulado es mín(0,47; 0,035 + 0,34 × (1 − salud/100)² + 0,003 × máx(0, edad − 60)). Si se sobrevive aparece aviso crítico; el episodio se rearma tras bajar a estrés ≤65. Ejemplo: salud 80 y 65 años da pérdida 16,4 y riesgo 6,36 %; el resultado concreto depende de la semilla. Salud 0 termina directamente la campaña; no se sustituye ninguna de las causas judiciales.

Si una ejecución judicial ya ha causado el fallecimiento, la ficha personal registra salud cero en el final de la sentencia y conserva su expediente asociado.

### Comprar, poseer y usar bienes

Comodidad C = 1 − exp(−suma de pesos de los bienes propios): inmueble 0,90, automóvil 0,22, embarcación 0,28, aeronave 0,15. Una vivienda suma C≈0,5934 (−2,967 al objetivo de estrés); comprar o vender actualiza la cifra, no crea un bono perpetuo por cada operación.

Para una compra efectiva, la parte del patrimonio es precio/máx(100.000 USD, patrimonio bruto previo), acotada a 0–1. Magnitud = (0,15 + 0,85 × raíz(parte)) × categoría × (0,65 + 0,006 × ambición + 0,0035 × codicia) × eficacia. Categorías: vivienda 1, automóvil 0,66, embarcación 0,82, aeronave 0,92. Añade 3 × magnitud a salud y reduce 8 × magnitud de estrés, sujeto a sus límites. Una vivienda que cuesta la mitad del patrimonio con ambición y codicia 50, sin saturación, aporta +2,535 salud y −6,759 estrés. En igualdad de las demás variables, la segunda compra inmediata aporta el 45 % del primer efecto; al esperar 42 días desde una única compra, queda un 27,5 % de saturación, con un 72,5 % de eficacia para la siguiente.

| Actividad | Duraciones | Salud / alivio base por unidad |
| --- | --- | ---: |
| Descanso en vivienda | 6 h, 1 día, 2 días | 3,8 / 9 |
| Conducción | 2 h, 4 h | 0,45 / 6 |
| Recreo en embarcación | 4 h, 12 h, 1 día | 2,4 / 9,5 |
| Viaje privado | 4 h, 8 h | 1,2 / 8 |
| Reconocimiento | 1 h | 0 / 0, mensaje diagnóstico al terminar |
| Consulta por estrés | 1 h, 2 h | 1,2 / 15 |
| Tratamiento de salud | 2 h, 3 h | 14 / 5 |

Una unidad de ocio equivale a la duración mínima de la categoría. Una unidad sanitaria son 120 minutos. Un descanso completo de 6 h sin saturación aporta +3,8 de salud y −9 de estrés si hay margen. El médico multiplica por 0,55 + 0,007 × competencia y por la necesidad de cada efecto, calculada como mín(1, (100 − salud)/42) o mín(1, estrés/65), respectivamente. Una consulta de 1 h con competencia 50, estrés ≥65 y salud ≤58, sin saturación, aporta aproximadamente +0,64 de salud y −7,97 de estrés antes del paso diario. La atención urgente admite una eficacia mínima de 0,72 × intensidad durante el día de la crisis y los 7 días siguientes. Se aplica una vez por episodio abierto si la salud está por debajo de 75 o el estrés llega a 85. El reconocimiento conserva esa excepción para un posible tratamiento.

### Saturación, agenda y retención

Cada familia conserva carga y último minuto. Su carga disponible al iniciar el siguiente uso es carga previa × 2^(−días/semivida), a cero si queda por debajo de 0,015. El incremento es (1 − carga) × (1 − (1 − coeficiente)^intensidad), y el beneficio es incremento/coeficiente. Semividas/coeficientes: compras 42 días/0,55, ocio 3 días/0,56, atención 9 días/0,52. Los bienes de una categoría distinta no reinician la familia, ni se recibe el beneficio antes de dedicar tiempo. Las visitas familiares exitosas comparten ocio con intensidad 0,35 y bases 0,4 de salud y 5 de alivio. El guardado conserva la carga, no un historial de usos.

La cita ocupa un intervalo exclusivo de agenda; un evento de atención prioritaria puede interrumpirlo. Se acredita solo el tiempo activo válido, y vender el bien cancela sus reservas. No hay beneficio por abrir la ficha o reservar y cancelar antes de comenzar. El final cancela actividades pendientes y activas.

El registro de cuenta conserva a la vez el límite temporal de 24 meses (excluye las fechas iguales o anteriores al corte) y los 30 movimientos efectivos más recientes; se recorta al aplicar movimientos, al cargar y en el mantenimiento periódico. Ejemplo: 35 pagos del jugador posteriores al corte conservan los últimos 30; no se reconstruye el saldo desde esos 30, ni se borran bienes, obligaciones o asientos de Hacienda.
