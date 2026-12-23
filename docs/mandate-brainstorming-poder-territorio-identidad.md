# MANDATE — Cuaderno de diseño: poder, territorio e identidad nacional

> **Fecha:** 12 de diciembre de 2026  
> **Contexto:** conversaciones de diseño durante el desarrollo de las fases 7 y 7.1.  
> **Estado:** recopilación de ideas para consolidación documental y elaboración de futuros prompts de Codex. No constituye una especificación de implementación cerrada.  
> **Proyecto:** [JREdesign/Mandate](https://github.com/JREdesign/Mandate).

## 0. Cómo utilizar este documento

Este cuaderno recoge las ideas debatidas sobre la dimensión personal del poder, la corrupción, la Justicia, el patrimonio, la cohesión territorial, la independencia, la adquisición de territorios y la transformación de la identidad nacional. Su objetivo es evitar que se pierdan decisiones y matices mientras continúa el desarrollo del juego.

Se distinguen tres estados:

- **Acordado:** intención de diseño expresada o aceptada por Jorge durante la conversación. Debe preservarse al redactar los futuros prompts.
- **Propuesta:** solución de diseño o técnica sugerida durante el brainstorming. Puede modificarse antes de implementarla.
- **Pendiente:** cuestión que requiere concretarse, calibrarse, verificarse en el repositorio o esperar a otro sistema.

Una aceptación general de la idea no implica que todos sus parámetros, ejemplos, fórmulas o detalles técnicos sean definitivos. Las cifras ilustrativas de este documento no son estadísticas reales ni valores iniciales aprobados para el juego.

No se debe trasladar todo el documento a un único prompt de implementación. Conviene extraer bloques funcionales, revisar los sistemas existentes, confirmar sus dependencias y establecer pruebas específicas. No añadir sistemas auxiliares completos cuando una representación sencilla sea suficiente.

### Índice

1. [Visión y principios](#1-visión-y-principios)
2. [Corrupción real y percibida](#2-corrupción-real-y-percibida)
3. [Favores, interacciones y actores autónomos](#3-favores-interacciones-y-actores-autónomos)
4. [Justicia e investigaciones](#4-justicia-e-investigaciones)
5. [Fortuna, sueldo y propiedades personales](#5-fortuna-sueldo-y-propiedades-personales)
6. [Cohesión territorial y arraigo nacional](#6-cohesión-territorial-y-arraigo-nacional)
7. [Independencia y nacimiento de naciones](#7-independencia-y-nacimiento-de-naciones)
8. [Adquisición, cesión y reivindicaciones territoriales](#8-adquisición-cesión-y-reivindicaciones-territoriales)
9. [Transferencia de profundidad de simulación](#9-transferencia-de-profundidad-de-simulación)
10. [Identidad nacional modificable](#10-identidad-nacional-modificable)
11. [Herencia constitucional y evolución de países extranjeros](#11-herencia-constitucional-y-evolución-de-países-extranjeros)
12. [Integraciones transversales](#12-integraciones-transversales)
13. [Roadmap orientativo y futuros prompts](#13-roadmap-orientativo-y-futuros-prompts)
14. [Registro de decisiones y cuestiones abiertas](#14-registro-de-decisiones-y-cuestiones-abiertas)
15. [Escenarios de validación](#15-escenarios-de-validación)
16. [Identidad visual, envejecimiento y ciclo vital de los personajes](#16-identidad-visual-envejecimiento-y-ciclo-vital-de-los-personajes)
17. [Banderas, identidad gráfica y ambientación visual](#17-banderas-identidad-gráfica-y-ambientación-visual)

18. [Vulnerabilidad, protección presidencial y final de partida](#18-vulnerabilidad-protección-presidencial-y-final-de-partida)
19. [Conservación de históricos e interlocución](#19-conservación-de-históricos-e-interlocución)
20. [Estabilidad legislativa y plazos de reiteración](#20-estabilidad-legislativa-y-plazos-de-reiteración)
21. [Presupuestos ministeriales y financiación de políticas públicas](#21-presupuestos-ministeriales-y-financiación-de-políticas-públicas)
22. [Apoyo militar y crisis institucionales](#22-apoyo-militar-y-crisis-institucionales)
23. [Tooltips explicativos y trazabilidad de los indicadores](#23-tooltips-explicativos-y-trazabilidad-de-los-indicadores)

24. [Equilibrio de navegación e identidad de videojuego](#24-equilibrio-de-navegación-e-identidad-de-videojuego)
25. [Interacciones según el interlocutor y financiación](#25-interacciones-según-el-interlocutor-y-financiación)
26. [Valoración política de la gestión sostenida](#26-valoración-política-de-la-gestión-sostenida)
27. [Independencia tecnológica y mantenimiento](#27-independencia-tecnológica-y-mantenimiento)
28. [Escenarios procedurales, capacidades militares y consecuencias territoriales](#28-escenarios-procedurales-capacidades-militares-y-consecuencias-territoriales)

---

## 1. Visión y principios

### 1.1. La identidad de Mandate

**Acordado.** Mandate no debe limitarse a ser un simulador geopolítico. Es un simulador de nación, política, sociedad y poder. La dimensión personal del gobernante y de los personajes debe ser una característica diferenciadora del juego.

> En Mandate no solamente gobiernas un país: interpretas a una persona que ejerce el poder, tiene relaciones, intereses, ambiciones, responsabilidades y una trayectoria propia.

El jugador puede perseguir el bienestar nacional, la transformación institucional, la influencia internacional, su propia fortuna o cualquier combinación de objetivos. No debe existir una única manera correcta de jugar ni una condición de victoria automática basada en la riqueza, la ideología o un indicador abstracto de éxito.

La evolución de una campaña se debe poder apreciar en el mapa y en la historia del país: ciudades, empresas, infraestructuras, sectores productivos, composición social, instituciones, símbolos, fronteras y, eventualmente, nuevas naciones.

### 1.2. Principios que se mantienen

- **Profundidad en la simulación, sencillez en la gestión.** No obligar al jugador a administrar cada operación cotidiana.
- **Sistemas interconectados.** Los efectos deben surgir de la interacción entre sistemas, no de múltiples bonificaciones independientes que representen la misma causa.
- **Transformación progresiva.** Las decisiones pueden ser inmediatas, las reacciones rápidas, pero los cambios estructurales requieren tiempo.
- **Iniciativa autónoma.** Las personalidades, organizaciones, empresas y países detectan problemas y oportunidades, presentan propuestas y actúan según sus intereses.
- **Repercusión mediática y social.** Las acciones relevantes tienen consecuencias públicas o privadas; no todo genera un escándalo ni una penalización de popularidad.
- **Historia emergente.** Combinar decisiones, iniciativa autónoma, evolución de los sistemas y acontecimientos aleatorios nacionales e internacionales.
- **Simulación asimétrica.** Profundidad máxima en el país jugable; simulación agregada y autónoma del resto del mundo.
- **Comprensibilidad.** Indicadores visuales, causas identificables y acceso progresivo al detalle.
- **Trazabilidad de los datos.** Todo dato relevante que ve el jugador debe permitirle comprender de dónde procede y por qué tiene ese valor, mediante explicaciones contextuales al pasar el ratón. Es un principio básico permanente, no un añadido opcional. Véanse la sección 23 y los [principios permanentes](principios-diseno.md#trazabilidad-de-los-datos-y-explicaciones-contextuales).
- **Libertad de transformación.** Los resultados no deben quedar predeterminados por la ideología, el régimen político o las condiciones iniciales de una región.

### 1.3. Principios nuevos para consolidar

- La corrupción puede permanecer oculta, pero no carece de consecuencias.
- La confianza pública tarda mucho más en recuperarse que en destruirse.
- Los personajes pueden utilizar su poder y sus relaciones en beneficio propio, independientemente de las intenciones del jugador.
- La unidad territorial no es una condición inmutable: puede fortalecerse o deteriorarse con el tiempo.
- Las fronteras pueden cambiar mediante procedimientos políticos, diplomáticos o militares. El sistema militar se desarrollará en su fase correspondiente.
- La soberanía sobre un territorio no implica automáticamente la aceptación de su población.
- Los territorios conservan su identidad y su historia aunque cambien de nación.
- Una nación puede cambiar su nombre, símbolos, instituciones y fronteras sin perder su continuidad histórica.

---

## 2. Corrupción real y percibida

### 2.1. Modelo de dos indicadores

**Acordado.** Se utilizarán dos capas de corrupción; no se necesita una tercera magnitud general. Un registro de casos enlazará ambas.

**Ajuste aprobado.** La [Opción B (D-170)](decisiones.md#d-170) actualiza BD-02 y precisa BD-03. Las acciones del jugador tipificadas como ilegales requieren aviso previo y, al cometerse, causan una leve subida de corrupción percibida aunque el caso siga reservado. El salto por revelación se aplica aparte, sin repetir la erosión inicial.

| Aspecto | Corrupción real | Corrupción percibida |
|---|---|---|
| Qué mide | Prácticas corruptas efectivamente cometidas, conocidas o no. | Desgaste ambiental y repercusión de casos acreditados que han trascendido al público. |
| Cómo aumenta | Acciones ilegales del jugador, actuaciones consentidas y actos autónomos de otros actores. | Leve erosión inmediata por actos ilegales del jugador y saltos mayores al revelarse casos acreditados. |
| Ritmo de descenso | Relativamente rápido si cesan las prácticas corruptas. | Mucho más lento; condicionado por memoria, responsabilidades y recuperación de confianza. |
| Popularidad | Sin penalización directa por hechos secretos. | Puede producir desgaste político y social importante. |
| Efectos materiales | Posibles desde que se ejecuta la actuación. | Continúan según la naturaleza del caso; además aparecen efectos de reputación. |

**Propuesta:** utilizar índices de 0 a 100. No representan literalmente el porcentaje de actos corruptos ni el porcentaje de personas corruptas.

En Mandate, la corrupción percibida es un indicador de simulación. La erosión ambiental expresa desgaste agregado y cada revelación depende del conocimiento público y de las pruebas de un caso concreto. Una acusación sin pruebas puede generar incertidumbre o preocupación social y mantiene su condición de sospecha.

### 2.2. Diferentes velocidades y memoria política

**Acordado.** Un presidente puede cometer diez actos corruptos y que solo tres lleguen a conocimiento público. A mayor corrupción real, mayor exposición acumulada a posibles descubrimientos. Los dos índices conservan ritmos propios.

Un Gobierno puede comportarse limpiamente durante cuatro años y seguir sufriendo el desgaste de un gran escándalo anterior. También puede disminuir la corrupción real mientras aumenta la percibida, porque salen a la luz hechos antiguos.

Las actuaciones judiciales, las medidas anticorrupción efectivas, la restitución de fondos, la rendición de cuentas y los cambios de Gobierno podrán contribuir a recuperar la confianza, sin borrar automáticamente el pasado.

**Pendiente:** separar, cuando sea necesario, la responsabilidad del personaje, del Gobierno y de la Administración. Un nuevo presidente puede heredar una reputación institucional deteriorada sin ser responsable de los actos de su antecesor. La memoria del escándalo debe conservar la atribución original.

### 2.3. Registro común de casos

**Propuesta aceptada como base conceptual.** Cada actuación corrupta relevante generará o ampliará un caso interno. No se simularán expedientes judiciales completos ni pruebas documentales individuales.

Información mínima candidata:

| Campo | Función |
|---|---|
| Identificador, fecha y tipo | Identificar el caso y su origen. |
| Implicados y beneficiarios | Relacionar personas, empresas, cargos y organizaciones. |
| Gravedad y beneficio | Medir la magnitud de lo ocurrido, incluido el perjuicio si existe. |
| Evidencias | Representación abstracta de la solidez de los indicios y pruebas. |
| Conocimiento | Qué actores conocen los hechos y qué parte es pública. |
| Situación judicial | Investigación, archivo, resolución y otras etapas pertinentes. |
| Historial y repercusiones | Conservar hechos, responsabilidades y efectos ya aplicados. |

Flujo posible, no obligatorio:

```text
Actuación → caso oculto → indicios/denuncia → investigación
         → revelación pública acreditada → resolución → memoria social
```

Un caso puede no descubrirse nunca, descubrirse muchos años después, archivarse o resolverse sin condena. La publicación y la resolución judicial son hechos diferentes; pueden ocurrir en distinto orden. La disminución de un índice no debe borrar el caso ni impedir una investigación posterior.

### 2.4. Descubrimiento y revelaciones

Los casos podrán trascender por la prensa, jueces, denuncias, pruebas aportadas por terceros, implicados que colaboran con la Justicia o acontecimientos relacionados.

Un actor que participó en una actuación puede denunciar posteriormente a otros implicados, incluso para mejorar su situación judicial, si ese mecanismo llega a implementarse. La afinidad con el presidente no garantiza silencio ni complicidad.

**Pendiente:** reglas de descubrimiento, valor de las evidencias, confidencialidad, consecuencias de acusaciones incorrectas y rectificaciones. No se diseñará un minijuego de ocultación de pruebas.

### 2.5. Consecuencias sin conocimiento público

**Acordado:** la corrupción oculta no debe penalizar automáticamente la popularidad por su mera existencia.

**Propuesta complementaria:** sí puede causar efectos materiales reales. Ejemplos: un nombramiento incompetente reduce el rendimiento ministerial; una operación empresarial perjudicial supone un coste público; una decisión interesada deteriora la calidad de un servicio. La ciudadanía puede reaccionar al mal resultado sin conocer su origen corrupto.

Los efectos deben surgir del sistema que ejecuta la acción. No sumar una penalización económica genérica si el coste o la ineficiencia ya están contabilizados.

### 2.6. Indicadores y visibilidad del jugador

Integrar en **Indicadores → Corrupción**:

- Evolución de la corrupción real y percibida.
- Casos conocidos, investigaciones y resoluciones.
- Explicaciones de cambios y enlaces a las entidades correspondientes.

**Pendiente de decisión:** si el jugador ve la corrupción real exacta de toda su Administración o solo una estimación y los casos que conoce. La propuesta fue evitar la omnisciencia: el presidente debe conocer sus propios actos, pero no descubrir automáticamente a todos los colaboradores corruptos abriendo un indicador. El motor y las pruebas sí necesitan acceso al estado real.

---

## 3. Favores, interacciones y actores autónomos

### 3.1. Motor común de interacciones

**Acordado.** Las relaciones personales deben adquirir mayor profundidad mediante peticiones, favores, influencias, ofrecimientos y posibles actuaciones corruptas. No crear un sistema distinto para cada profesión.

Utilizar las fichas de personalidades, reuniones, agenda, relaciones, mensajes privados e iniciativas que ya forman parte del juego.

| Actor | Ejemplos de situaciones de juego |
|---|---|
| Empresario o CEO | Petición de ayuda, exención, contrato o beneficio; ofrecimiento de una contraprestación indebida; petición de un puesto empresarial. |
| Juez | Petición de una actuación judicial, incluida una intervención indebida para encarcelar o liberar a alguien. |
| Ministro o funcionario | Nombramiento, puesto administrativo, resolución o favor dentro de su ámbito de influencia. |
| Sindicalista | Negociación de una movilización o petición de dinero a cambio de no convocarla. |
| Familiar | Solicita ayuda económica o un puesto de trabajo tras perder su empleo. |
| Político | Peticiones de apoyo, cargos, nombramientos o beneficios personales. |
| Periodista | Investigación, publicación, entrevista o presiones sobre informaciones. |
| Militar | Peticiones de ascensos, destinos o nombramientos, cuando exista el sistema correspondiente. |
| Multimillonario | Ofrecimientos económicos, apoyo o solicitud de beneficios. |
| Dirigente extranjero | Propuestas económicas o políticas que pueden incluir intereses particulares. |

Los ejemplos describen posibilidades narrativas del videojuego, no una lista cerrada de acciones disponibles ni procedimientos del mundo real.

### 3.2. Legalidad y competencias

No todos los favores son corrupción. Una ayuda personal legítima, una petición de empleo ordinaria o una reunión con un empresario no constituyen por sí mismas un abuso de poder.

Distinguir:

1. Petición legítima.
2. Favor personal lícito.
3. Posible conflicto de intereses.
4. Actuación indebida o abuso de poder.
5. Actuación corrupta.

El resultado dependerá del cargo, competencias, procedimientos, legislación y beneficio particular. No confundir capacidad de influencia con autorización legal.

### 3.3. Iniciativa en ambos sentidos

**Acordado.** El jugador podrá iniciar interacciones, pero los personajes también deben actuar de forma autónoma.

Un empresario puede ofrecer una contraprestación a cambio de una ventaja; un familiar puede pedir ayuda porque ha perdido el trabajo; un dirigente sindical puede plantear un intercambio indebido; un ministro puede cometer irregularidades sin informar al presidente.

El rechazo, aceptación o comunicación a las autoridades puede cambiar las relaciones personales y originar nuevos hechos. Una solicitud privada no se convierte automáticamente en una noticia pública. Reutilizar las reglas de confidencialidad y filtraciones.

### 3.4. Personalidad y decisiones

Aprovechar atributos existentes, verificando sus nombres y significado en el código antes de crear otros: integridad, competencia, afinidad, influencia, confianza y los intereses de cada personaje.

**Principio:** afinidad, lealtad e integridad no son lo mismo.

Un personaje cercano puede rechazar un favor indebido. Un personaje corrupto puede ser desleal. Un colaborador competente puede incurrir en corrupción sin que el jugador lo sepa.

**Pendiente:** si la lealtad requiere un atributo separado o puede derivarse de las relaciones existentes. No multiplicar atributos sin utilidad jugable.

### 3.5. Corrupción autónoma de la Administración

El jugador puede ejercer el cargo honradamente y descubrir que sus ministros, funcionarios o colaboradores han cometido actos corruptos. El Gobierno puede verse obligado a gestionar las responsabilidades, destituciones, investigaciones y reacciones de la sociedad.

No atribuir al presidente automáticamente la autoría de todos los casos ocurridos durante su mandato. Sí puede haber desgaste asociado a su gestión, supervisión o respuesta pública.

---

## 4. Justicia e investigaciones

**Acordado como dirección futura.** El Ministerio de Justicia y las instituciones judiciales deben conectar con la Constitución, las competencias del Ejecutivo, las relaciones personales y la corrupción.

### 4.1. Motor judicial simplificado

Posibles funciones: recibir denuncias, iniciar investigaciones, valorar evidencias, archivar casos, absolver, condenar, imponer multas e inhabilitaciones, encarcelar, liberar, recuperar fondos y resolver recursos de forma simplificada.

No hace falta simular cada audiencia, expediente, escrito, juez de instancia o procedimiento judicial real. Utilizar personalidades judiciales relevantes y estados del caso.

El desarrollo debe ser autónomo. El jugador no administra todos los procedimientos ni controla automáticamente sus resultados.

### 4.2. Constitución y poder político

La independencia judicial, las garantías y las competencias del Ejecutivo deben condicionar las posibilidades de actuación. Una petición a un juez no equivale a una orden legítima. Las facultades directas dependerán del marco constitucional vigente; tener poder ejecutivo amplio no implica por sí mismo disponer de todas las competencias judiciales.

### 4.3. Consecuencias personales

Las resoluciones pueden afectar a la fortuna, libertad, cargos, relaciones y trayectoria de los personajes. Si se produce una vacante o inhabilitación, aprovechar los sistemas de relevos y elegibilidad existentes.

**Propuestas pendientes:** confiscación de bienes, devolución de fondos, compensaciones, recursos y efectos sobre el futuro político del personaje jugador. Concretar junto con Justicia, Hacienda, Presidencia y sucesión. No introducir todas estas mecánicas antes de que exista soporte adecuado.

---

## 5. Fortuna, sueldo y propiedades personales

### 5.1. Fortuna personal separada del Estado

**Acordado.** Cada personalidad, incluido el personaje del jugador, tendrá una fortuna personal. No debe confundirse con la tesorería nacional ni con los activos de la empresa que dirige.

El patrimonio inicial podrá depender de profesión, trayectoria, edad y circunstancias. Las variaciones deben tener un origen coherente: ingresos legítimos, operaciones personales o actuaciones ilícitas cuando se desarrollen.

No simular presupuestos domésticos, bancos personales, carteras de valores, facturas cotidianas ni declaraciones fiscales completas.

**Propuesta técnica mínima:** un saldo monetario y, para el jugador que posea bienes, un registro de propiedades. Si se muestra la fortuna total, calcularla como saldo más valor de los bienes, sin contabilizar dos veces el dinero gastado. No es necesario dar a cada NPC un inventario detallado.

### 5.2. Sueldo del personaje jugador

**Acordado.** El personaje recibe un sueldo por el cargo, modificable legalmente mediante una ley votada conforme a las competencias constitucionales.

- Debe ser un ingreso personal y un gasto del Estado una sola vez.
- Una subida o reducción salarial puede generar noticias y reacciones diferenciadas según el contexto económico y social.
- El cargo y su titular deben determinar quién cobra. El sueldo no debe seguir ingresándose por un puesto que ya no se ejerce.

**Propuesta:** abono mensual, utilizando el reloj económico y la futura contabilidad de Hacienda. Cuantías, otros ingresos de personajes y tratamiento del jugador cuando deja el cargo permanecen pendientes.

### 5.3. Propiedades como recompensa personal

**Acordado.** El jugador puede adquirir propiedades para dar valor al dinero ganado tanto lícita como ilícitamente. La finalidad principal es estética, narrativa y de progresión personal, no construir un simulador de vida.

Catálogo orientativo:

| Categoría | Ejemplos |
|---|---|
| Inmuebles | Apartamento, ático, casa, chalet, villa, mansión. |
| Vehículos | Utilitario, berlina, deportivo, coche de lujo. |
| Embarcaciones | Lancha, velero, yate, superyate. |
| Aeronaves | Avioneta, helicóptero, avión privado. |
| Colecciones y bienes especiales | Obras de arte, relojes, automóviles clásicos, finca o castillo. |

Los ejemplos más amplios son propuestas, no un catálogo mínimo obligatorio. Utilizar un catálogo pequeño, ampliable y con precios razonables para la escala monetaria personal del juego.

La compra se hará con dinero personal, no directamente con el presupuesto estatal. No añadir mantenimiento, movilidad individual, construcción de viviendas privadas o mapas de propiedades.

**Pendiente:** venta, revalorización, depreciación, bienes confiscables, procedencia de fondos y detalle de inventario. No otorgar ventajas políticas automáticas por poseer objetos de lujo.

### 5.4. Interfaz

**Acordado.** Integrar el patrimonio dentro de la propia ficha personal del personaje político, sin crear un menú principal nuevo.

Propuesta de información: fortuna total, dinero disponible, sueldo, valor de propiedades y colección de bienes con ilustración y precio. La compra se realizará desde esa ficha.

El resto de personalidades podrá mostrar una fortuna general sin necesidad de simular un catálogo de bienes individualizado para cada una.

### 5.5. Patrimonio y corrupción

Poseer una gran fortuna no constituye por sí mismo una prueba de corrupción. Un personaje puede haber sido rico antes de acceder al cargo o recibir ingresos legítimos.

**Propuesta:** un enriquecimiento difícil de explicar podría originar preguntas públicas o una investigación, sin convertirlo automáticamente en un caso acreditado. Si existe una condena, podrían aplicarse las consecuencias económicas que permita la legislación vigente.

La riqueza personal no es una condición de victoria. La progresión personal complementa la historia económica y política del país.

---
## 6. Cohesión territorial y arraigo nacional

### 6.1. Un único indicador territorial

**Acordado.** Cada región del país jugable tendrá un índice de arraigo nacional que represente la intensidad de su vinculación con la nación a la que pertenece.

No se necesita simular individualmente la identidad nacional de cada habitante ni construir un sistema completo de nacionalismos.

**Propuesta de escala:** 0–100, con cinco niveles interpretativos.

| Índice | Interpretación orientativa |
|---|---|
| 80–100 | Arraigo muy fuerte. |
| 60–79 | Arraigo fuerte. |
| 40–59 | Arraigo moderado. |
| 20–39 | Arraigo débil. Pueden ganar fuerza reivindicaciones soberanistas. |
| 0–19 | Arraigo muy débil. Mayor posibilidad de tensiones territoriales. |

Estos rangos no son umbrales de independencia aprobados. Un arraigo de 30 no significa que el 70 % de la población quiera independizarse. El índice tampoco equivale a popularidad del Gobierno nacional, aprobación del representante regional o intención de voto.

### 6.2. Condiciones iniciales y transformación

**Acordado.** Los territorios con tradiciones soberanistas o independentistas pueden comenzar con condiciones distintas, pero ninguna región tendrá un destino predeterminado.

Cataluña, País Vasco y Galicia se mencionaron como ejemplos españoles que requieren una representación contextualizada. Los valores iniciales concretos deberán documentarse y contrastarse cuando se diseñe el escenario; no se han acordado cifras ni se pretende equiparar realidades políticas distintas.

El sentimiento de pertenencia puede mejorar durante décadas incluso en regiones con fuertes reivindicaciones iniciales. También puede deteriorarse y dar origen a movimientos independentistas en territorios que inicialmente carecían de ellos.

No se trata de eliminar identidades culturales ni de asumir que prosperidad económica y soberanismo sean incompatibles. Una región rica puede mantener reivindicaciones propias. La gestión nacional es un factor, no el único determinante.

### 6.3. Factores de evolución

**Acordado:** utilizar un compendio pequeño de datos ya simulados, como presupuesto, obras, industria, empleo, tecnología, impuestos y gestión nacional. No generar una fórmula independiente para cada inversión u obra.

**Propuesta:** agrupar las causas en seis factores reutilizables.

| Factor | Contenido |
|---|---|
| Contexto histórico y cultural | Tendencia inicial e identidad territorial; no un destino fijo. |
| Prosperidad | Empleo, desarrollo, calidad de vida, actividad económica y oportunidades. |
| Atención gubernamental | Presupuestos, inversión y obras efectivamente ejecutadas. |
| Equilibrio territorial | Percepción de trato justo, financiación, impuestos y agravios relativos. |
| Marco institucional | Autonomía, competencias, derechos y libertades en el contexto de la región. |
| Relaciones políticas | Actuaciones del Gobierno, dirigentes regionales, acuerdos y promesas. |

Evitar contar dos veces la misma mejora: la industria y la tecnología ya pueden influir en empleo y desarrollo. Diferenciar anuncios presupuestarios de inversiones y resultados efectivamente ejecutados.

**Propuesta:** actualización estructural mensual o más lenta, con reacciones rápidas a acontecimientos relevantes. Un cambio de política no debe transformar de inmediato una identidad colectiva. Calibrar factores, persistencia y límites mediante campañas prolongadas.

### 6.4. Representantes regionales

**Acordado.** Cada región tendrá un interlocutor político, cuya denominación, nombramiento y competencias dependerán del sistema territorial de la Constitución.

Utilizar personalidades existentes: relaciones, ideología, integridad, competencia, influencia, intereses e iniciativa. El representante puede defender el territorio incluso si pertenece al mismo partido que el gobernante nacional.

Podrá solicitar reuniones, reclamar financiación, denunciar agravios, defender inversiones, solicitar competencias, presentar iniciativas y plantear reivindicaciones políticas.

Las conversaciones con el representante pueden mejorar o empeorar la situación. Una reunión favorable puede aliviar tensión y facilitar acuerdos, pero las promesas incumplidas pueden deteriorar la relación y la cohesión territorial. No permitir que repetir reuniones sustituya indefinidamente los resultados de la gestión.

No hace falta simular un parlamento, gobierno y burocracia completos para cada región. El diseño de representantes debe ser reutilizable en cualquier país jugable.

### 6.5. Aparición de movimientos y organizaciones

**Acordado.** El deterioro persistente del arraigo podrá favorecer la aparición de asociaciones autonomistas, soberanistas o independentistas. Usar el motor común de organizaciones, aparición de actores, directorio e iniciativas.

Secuencia posible (no obligatoria): malestar territorial → organización social → reivindicaciones → movilizaciones → conflicto institucional.

Las organizaciones pueden permanecer pacíficas durante décadas, ganar o perder fuerza, cambiar de objetivos o desaparecer. No toda región con arraigo débil tendrá una organización independentista, ni todo movimiento aspira necesariamente a la separación.

Las manifestaciones, peticiones, iniciativas y reacciones se desarrollarán con los sistemas generales de sociedad y movilización.

**Acordado para una fase posterior:** en circunstancias excepcionales, podrán surgir grupos violentos o terroristas que reivindiquen la independencia por la fuerza. Se integrará en Interior, seguridad y conflictos, no como una progresión automática del independentismo. Diferenciar claramente organizaciones políticas pacíficas de grupos violentos. El arraigo bajo por sí solo no deberá desencadenar terrorismo; harán falta circunstancias adicionales y una trayectoria del conflicto.

### 6.6. Constitución y modelo territorial

Conectar con los modelos constitucionales centralizado, descentralizado, federal y confederal ya contemplados por Mandate.

Ningún modelo garantizará por sí mismo la unidad nacional ni la independencia. El efecto dependerá de las preferencias, expectativas y condiciones territoriales. Las competencias reales del representante y del jugador deberán respetar el marco vigente.

### 6.7. Información y mapa

**Propuesta:** mostrar en la ficha regional el arraigo, tendencia histórica, causas principales, representante y organizaciones relevantes. Utilizar gráficos compartidos de Indicadores.

**Propuesta futura:** capa temática de mapa «Arraigo nacional», coloreada por niveles con una leyenda legible y valores consultables. No añadir un menú principal ni crear una capa si el rediseño cartográfico todavía no lo permite.

La cobertura mediática incluirá reivindicaciones, acuerdos, conflictos, iniciativas y cambios relevantes. Las reacciones nacionales pueden diferir de las regionales: una actuación puede ser bien recibida en una región y criticada en otra.

---

## 7. Independencia y nacimiento de naciones

### 7.1. Independencia efectiva

**Acordado.** Debe ser posible que un territorio se independice de manera efectiva, deje de pertenecer al país jugable y se convierta en una nación extranjera.

La independencia no será una mera modificación de un porcentaje o una noticia: cambiará las fronteras, el control territorial y la pertenencia de los datos. El jugador perderá las competencias sobre ese territorio y sus futuras relaciones se tramitarán mediante la diplomacia.

La nueva nación entrará en la simulación agregada del resto del mundo. No se seguirá calculando al mismo detalle que el país del jugador.

El punto de partida serán los datos reales de la región en ese momento de la campaña, no un país generado arbitrariamente desde cero.

### 7.2. Procedimiento constitucional de separación

**Acordado.** Añadir una posibilidad de reforma constitucional que permita otorgar la independencia a una región por vía legislativa o mediante referéndum. Los procedimientos concretos deberán respetar la Constitución vigente, la aritmética parlamentaria y las competencias del gobernante.

**Propuesta de artículo:** «Integridad territorial y derecho de separación».

Alternativas mutuamente excluyentes candidatas:

| Opción | Funcionamiento propuesto |
|---|---|
| Unidad territorial indivisible | No existe un procedimiento ordinario de separación. |
| Separación por vía legislativa | El Parlamento nacional puede autorizar una independencia. |
| Separación mediante referéndum | La separación puede decidirse en una consulta territorial autorizada. |
| Derecho de autodeterminación | El territorio puede iniciar un procedimiento según las reglas vigentes. |

Las cuatro alternativas exactas son una propuesta, no un catálogo cerrado. Queda por decidir si referéndum y vía legislativa pueden coexistir en una misma opción constitucional, qué mayorías se requieren, qué actor inicia la consulta y cómo se autoriza su ejecución.

No desarrollar aquí un segundo sistema legislativo. Reutilizar reformas constitucionales, votaciones, calendario y autoridad gubernamental.

### 7.3. Referéndum territorial

**Propuesta:** adaptar el sistema electoral a una consulta regional de dos opciones, independencia o permanencia, sin duplicar todo el motor electoral.

El arraigo influirá en las preferencias, pero no se convertirá automáticamente en un porcentaje de votos. Los resultados podrán depender de la situación territorial, las preferencias de la población y la influencia de actores regionales y nacionales.

Mostrar convocatoria, participación, resultado, fecha y requisitos legales. La convocatoria y su resultado pueden producir repercusiones políticas, mediáticas y personales aun cuando no se llegue a ejecutar la independencia.

**Pendiente:** censo, umbrales, participación, reglas de validez, campaña, plazo hasta la separación, reconocimiento internacional y efectos de una consulta rechazada o no vinculante. No se han definido porcentajes concretos.

### 7.4. Relaciones con la nueva nación

**Acordado:** inicialmente las relaciones diplomáticas serán desfavorables en términos generales, como consecuencia de la separación.

**Matiz propuesto y aceptado como dirección:** modular la intensidad según el proceso. Una independencia pacífica, autorizada y negociada puede dejar una relación menos deteriorada y facilitar su normalización, mientras que un conflicto prolongado puede dejar relaciones peores. No imponer enemistad perpetua.

La nueva nación tendrá nombre, bandera, capital, dirigente, ficha internacional y su propio identificador. Podrá establecer relaciones, intercambios comerciales y acuerdos mediante los mecanismos internacionales comunes.

### 7.5. Datos que se transfieren

| Datos | Regla de partida |
|---|---|
| Territorio y fronteras | Actualizar la soberanía y el control efectivo del territorio. |
| Población | Transferir habitantes y los agregados demográficos correspondientes. |
| Economía | Transferir producción y capacidad territorial, recalculando el PIB de ambas naciones. |
| Empleo y desarrollo | Conservar magnitudes fundamentales de la región. |
| Recursos naturales | Conservar depósitos, reservas y capacidad extractiva ubicados allí. |
| Infraestructuras | Conservar instalaciones y características físicas, adaptando redes y conexiones fronterizas. |
| Empresas | Mantener identidad, sede y propiedad; separar la actividad de sus distintas localizaciones cuando corresponda. |
| Instituciones y actores | Adaptar cargos y autoridades; no duplicar personas ni sus identidades. |
| Leyes y Constitución | Copia inicial de las disposiciones aplicables, adaptada a la nueva nación. Véase sección 11. |
| Históricos | Preservar el origen, fecha y circunstancias de la independencia. |

**Pendiente de diseño técnico:** reparto de deuda, tesorería, activos estatales, obligaciones, proyectos en ejecución, impuestos, tratados, ciudadanía y activos de empresas transfronterizas. No transferir automáticamente todas las obligaciones del Estado original ni crear activos duplicados. La separación debe mantener balances coherentes.

No se ha decidido todavía cómo representar fronteras disputadas, independencias no reconocidas o declaraciones unilaterales sin control efectivo. Pueden aplazarse hasta diplomacia y conflictos si el caso pacífico legal ya ofrece suficiente jugabilidad inicial.

---

## 8. Adquisición, cesión y reivindicaciones territoriales

### 8.1. Compra negociada de territorio

**Acordado.** Debe existir la posibilidad de comprar un territorio a otra nación mediante diplomacia y una compensación o incentivos adecuados. Será muy difícil, inicialmente casi imposible en casos especialmente sensibles.

El dinero no garantiza la aceptación. No convertir la diplomacia territorial en una tienda de regiones ni permitir que cualquier Estado rico compre territorios estratégicos a voluntad.

Los ejemplos de Gibraltar y las islas Malvinas/Falkland se utilizaron para ilustrar posibles escenarios de negociación en el videojuego; no constituyen una decisión sobre soberanía real, legitimidad de reclamaciones ni una garantía de que una negociación vaya a tener éxito.

### 8.2. Motor único de negociación territorial

**Propuesta:** utilizar el mismo mecanismo para adquisición mediante compensación, cesión por acuerdo e intercambio de territorios. Las dos últimas modalidades quedan pendientes de aprobación concreta.

Factores orientativos de disposición a negociar:

- Relaciones diplomáticas e historial bilateral.
- Valor económico, recursos e infraestructuras.
- Importancia estratégica y geográfica.
- Identidad territorial y voluntad de la población.
- Situación política y económica del país administrador.
- Compensación económica y otras condiciones diplomáticas.

No hace falta un sistema de negociación cláusula por cláusula. Utilizar propuestas comprensibles, respuesta del interlocutor, condiciones legales y un calendario de ejecución cuando proceda.

**Pendiente:** qué territorios pueden ser objeto de negociación, competencias de las partes, ratificación, consulta a la población, forma de compensación y mecanismo contable. Las condiciones y costes deben ser coherentes y no crear fondos públicos artificialmente.

### 8.3. Reivindicaciones territoriales

**Propuesta aceptada en el marco general:** mantener un registro sencillo de reivindicaciones entre países. Distinguir soberanía reclamada, administración efectiva y voluntad de la población. Una reivindicación no cambia automáticamente las fronteras ni concede control al reclamante.

Las reivindicaciones pueden afectar a la diplomacia, aparecer en noticias y generar iniciativas o propuestas. No es necesario que todas tengan una resolución durante la campaña.

### 8.4. Integración del territorio adquirido

**Acordado:** adquirir soberanía no implica aceptación inmediata de la nueva nación.

El territorio incorporado comenzará con datos de arraigo coherentes con su historia y las circunstancias de la transferencia. La integración podrá requerir años o décadas. Una transferencia aceptada por su población puede ser más sencilla que otra marcada por el conflicto.

Podrán surgir asociaciones, demandas de autonomía y reivindicaciones de reincorporación. Los mismos sistemas de cohesión deben servir para regiones originales y adquiridas.

---

## 9. Transferencia de profundidad de simulación

### 9.1. Arquitectura bidireccional

**Acordado.** Reutilizar la simulación asimétrica establecida en la fase 7: el país del jugador se simula en detalle; los demás, mediante agregados.

```text
Territorio bajo control del jugador — simulación detallada
            ↓ independencia / cesión
Territorio extranjero — simulación agregada
            ↑ adquisición / incorporación efectiva
Territorio bajo control del jugador — simulación detallada
```

El motor debe poder funcionar en ambos sentidos sin duplicar datos ni mantener todos los territorios del planeta simulados en detalle.

La independencia de una región no equivale a cambiar el país controlado por el jugador. La incorporación de nuevos países jugables y un posible cambio de país durante una partida son cuestiones distintas y futuras.

### 9.2. Datos territoriales latentes

**Propuesta técnica:** mantener una base territorial mínima o una instantánea compacta de los datos fundamentales de una región que pasa a simulación agregada, con fecha de salida e identidad persistente.

Mientras sea extranjera, su evolución se representará de manera general conforme a los mecanismos mundiales. No se mantendrán activos sus cálculos mensuales de empresas, personalidades o instalaciones como si aún perteneciera al país jugable.

Si la región se incorpora de nuevo años después, reconstruir o actualizar los datos detallados de forma coherente con la evolución transcurrida. No restaurar sin más una instantánea antigua ni volver a las cifras de 2027.

Ejemplo ilustrativo: una región se independiza en 2035 y se reincorpora en 2050. Durante quince años ha experimentado evolución demográfica, económica e institucional propia. Debe conservar esa historia, aunque su representación durante ese periodo haya sido menos detallada.

**Pendiente:** nivel exacto de detalle latente, algoritmo de reconstrucción, distribución regional de agregados, evolución de instalaciones y empresas fuera del país jugable. Resolver con pruebas de ida y vuelta y mecanismos explícitos de estimación, no con cifras históricas inventadas.

### 9.3. Identidad, mapa y contabilidad

Utilizar identificadores estables de territorios, países, personas, empresas e instalaciones. No utilizar nombres o banderas como claves primarias.

Al cambiar la pertenencia territorial:

- Actualizar el mapa, fichas, fronteras y acceso a actuaciones gubernamentales.
- Recalcular población, capacidad, empleo, PIB y demás totales de las naciones afectadas.
- Reclasificar intercambios interiores que pasan a ser internacionales, y a la inversa.
- Revisar redes de transporte, abastecimiento, obras, empresas y compromisos transfronterizos.
- Conservar referencias históricas, fechas y responsables.
- Impedir que el jugador siga ejecutando inversiones o decisiones sobre un territorio que ya no controla.

**Propuesta:** realizar la transferencia como una operación coherente y verificable, no como una serie de cambios inconexos que puedan dejar una partida a medio actualizar. Evaluar la arquitectura del mapa existente antes de diseñar el sistema. Las modificaciones dinámicas de soberanía pueden requerir cambios de datos cartográficos, navegación y persistencia.

---

## 10. Identidad nacional modificable

### 10.1. Elementos que pueden cambiar

**Acordado.** El jugador podrá modificar la bandera, el himno y el nombre del país mediante procedimientos constituyentes o constitucionales, cuando disponga de las mayorías o facultades necesarias.

| Elemento | Estado de diseño |
|---|---|
| Nombre del país | Acordado. |
| Bandera | Acordado. |
| Himno | Acordado. |
| Nombre oficial y denominación corta diferenciados | Propuesta técnica y de interfaz. |
| Escudo nacional | Propuesta adicional. |
| Traslado de la capital | Propuesta adicional. |
| Historial de identidad nacional | Propuesta adicional. |

La forma del Estado y los modelos políticos y económicos seguirán utilizando el sistema constitucional existente. Cambiar de régimen no deberá cambiar necesariamente la bandera o el nombre si el procedimiento no incluye esos elementos.

### 10.2. Procedimiento de reforma

Aprovechar la reforma constitucional existente, permitiendo agrupar cambios de identidad nacional si procede.

El procedimiento dependerá de las reglas vigentes en la partida: mayorías parlamentarias, mayorías cualificadas o decisión directa cuando el dirigente disponga legalmente de esa competencia. No añadir un mecanismo especial que ignore la Constitución simplemente porque el régimen sea autoritario.

Los cambios solo deberán aplicarse cuando se cumpla el procedimiento. Una propuesta rechazada no alterará la identidad nacional. Las noticias y las reacciones deberán diferenciar propuesta, aprobación y entrada en vigor.

### 10.3. Bandera e himno

**Propuesta:** editor sencillo de banderas con patrones, colores y símbolos predefinidos. Podría permitir importar una imagen personalizada. No desarrollar un editor gráfico profesional.

**Propuesta:** el himno podría representarse mediante nombre y, opcionalmente, un archivo de audio compatible. No se necesita un compositor musical. La forma de almacenar imágenes y audio en partidas guardadas queda pendiente, incluidos los límites de tamaño y el funcionamiento sin conexión. Si se incluyen archivos, respetar sus derechos de uso.

No está acordado si se permitirán archivos personalizados, diseños libres o únicamente un catálogo integrado. Estas opciones deben valorarse por coste y sencillez.

### 10.4. Repercusiones públicas

Los símbolos nacionales pueden tener importancia distinta para cada personaje, colectivo y territorio. Su modificación puede provocar apoyo, rechazo, controversia o indiferencia.

Conectar con las relaciones personales, organizaciones, opinión pública, prensa y arraigo nacional. No asignar una valoración fija a cada diseño o denominación. Los efectos dependerán del contexto y de las sensibilidades de la partida.

### 10.5. Continuidad del Estado

**Propuesta técnica esencial:** conservar el identificador de la nación cuando cambia su nombre, bandera, himno, Gobierno o Constitución. Un cambio de identidad no debe crear otro país ni romper sus relaciones comerciales, deudas, tratados, empresas o históricos.

La interfaz utilizará los datos vigentes de la identidad nacional. Los acontecimientos históricos deben poder mostrar la denominación y los símbolos de su época cuando sea relevante, sin romper sus referencias a la misma nación.

La creación de una nación nueva por independencia sí requerirá un identificador nuevo. No confundir reforma de identidad con nacimiento de un Estado.

**Propuesta:** historial nacional consultable desde la ficha del país, con reformas, cambios de símbolos, transformaciones institucionales y acuerdos territoriales. No necesita otro menú principal.

---

## 11. Herencia constitucional y evolución de países extranjeros

### 11.1. Herencia de la Constitución y leyes

**Acordado.** Cuando una región se independice, su nuevo Estado partirá de una copia de la Constitución y la legislación de su país original, tal como estaban vigentes en la fecha efectiva de separación.

Esta solución evita construir un nuevo ordenamiento desde cero y conserva la continuidad de las condiciones económicas, laborales, fiscales, sociales e institucionales aplicables.

**Propuesta técnica:** realizar una copia independiente, nunca compartir referencias mutables entre ambas naciones. Una reforma posterior del país original no debe modificar automáticamente las leyes de la nación independizada.

Adaptar los elementos que no puedan heredarse literalmente: identidad nacional, jefatura del Estado, autoridades, capital, competencias, jurisdicción y referencias a instituciones del país original. No copiar como personas distintas a todos los cargos del Estado anterior.

Las reglas de gobierno inicial, sucesión, instituciones específicas y tratamiento de disposiciones incompatibles quedan pendientes. La herencia es un punto de partida, no una obligación de mantener eternamente el mismo régimen.

### 11.2. Evolución independiente y superficial

**Acordado.** La nueva nación podrá modificar posteriormente su Constitución y sus leyes mediante la simulación agregada. No se simularán al detalle todas sus votaciones, personajes, parlamentos ni procedimientos.

**Propuesta:** extender esta lógica a los demás países no jugables mediante perfiles constitucionales e institucionales resumidos. Su evolución podrá producir cambios como:

- Cambio entre monarquía y república.
- Transformación del régimen político o de sus garantías.
- Apertura o restricción de libertades.
- Reorganización territorial.
- Cambio del modelo económico.
- Modificación de las reglas de separación territorial.

Usar cambios poco frecuentes, coherentes con el contexto y persistentes. Los hechos relevantes pueden aparecer en noticias internacionales y tener repercusiones diplomáticas o económicas. No crear un calendario parlamentario completo para cada Estado.

**Pendiente:** qué disposiciones se almacenan completas y cuáles se representan como agregados; qué leyes de la nación original pueden conservarse sin ejecutar toda su lógica en el exterior; qué desencadena una transformación constitucional extranjera; cómo preparar los datos si esa nación pasa en el futuro a simulación detallada.

### 11.3. Persistencia histórica

El nuevo Estado podrá recorrer una trayectoria distinta del país original. No dependerá para siempre de sus decisiones. Registrar cambios fundamentales, fecha y relación de origen; si posteriormente cambia de nombre, conservar el identificador.

---

## 12. Integraciones transversales

| Sistema existente o futuro | Conexión con este cuaderno |
|---|---|
| Hacienda, presupuestos, fiscalidad y deuda | Sueldo, fondos personales separados, financiación territorial, costes reales de corrupción y compensaciones territoriales. |
| Constitución y leyes | Competencias, independencia judicial, procedimientos de separación, cambios de identidad y sucesión. |
| Presidencia y personalidades | Favores, fortuna, relaciones, patrimonio, representantes regionales y responsabilidad política. |
| Justicia | Denuncias, investigaciones, resoluciones, condenas y reparación. |
| Sociedad, asociaciones y sindicatos | Iniciativa, reivindicaciones, movilizaciones y movimientos territoriales. |
| Interior y seguridad | Manifestaciones, radicalización y conflictos violentos excepcionales, en su fase futura. |
| Economía territorial y empresas | Efectos materiales de corrupción, empleo, desarrollo y transferencias de capacidad. |
| Infraestructuras y construcción | Inversión efectiva, cohesión, redes y obras en territorios transferidos. |
| Comercio, turismo e inversión extranjera | Reconfiguración de mercados tras cambios de fronteras; efectos diplomáticos y económicos. |
| Ciencia | Desarrollo regional, especialización y oportunidades, sin introducir multiplicadores territoriales redundantes. |
| Diplomacia y organizaciones internacionales | Reconocimiento, negociación territorial, acuerdos y relaciones con nuevas naciones. |
| Noticias, agenda e iniciativas | Cobertura, reuniones, demandas, confidencialidad, acontecimientos autónomos y repercusiones. |
| Indicadores e históricos | Corrupción real/percibida, arraigo, evolución de países e información visual. |
| Mapa y navegación | Soberanía, fronteras, símbolos, fichas y capa temática futura. |
| Persistencia y determinismo | Identidades, casos históricos, cambios de soberanía, semillas y evolución a largo plazo. |

### 12.1. Reglas comunes de integración

- Reutilizar motores existentes, componentes de gráficos y sistemas de noticias.
- Mantener una fuente de verdad por magnitud; no crear una contabilidad paralela.
- Separar hechos secretos, información pública y rumores.
- Distinguir decisiones, anuncios, ejecución, resultados y reacciones.
- Conservar las identidades y referencias históricas.
- Evitar dobles penalizaciones y dobles contabilizaciones.
- Utilizar el reloj y la semilla de campaña, no el reloj real, para la evolución simulada.
- Mantener la navegación sencilla: fichas personales, regionales, nacionales y secciones existentes antes de crear menús nuevos.
- Evitar consecuencias ideológicas, culturales o económicas predeterminadas.

---

## 13. Roadmap orientativo y futuros prompts

### 13.1. Contexto de desarrollo al redactar este cuaderno

La fase 7 incorporó comercio, turismo, implantación extranjera, economía mundial agregada, acontecimientos y gráficos. La referencia revisada en esta conversación fue el commit `6fce21b7cb0fdf20f2c2d515da49bb239258e3a9`.

Durante esta conversación se entregó a Codex un prompt de fase 7.1 de consolidación, con correcciones comerciales, revisión demográfica y empresarial, capacidad constructiva (pendiente B), iniciativas (pendiente C), acontecimientos e indicadores. Ese prompt incluye la documentación de la dimensión personal del poder en `docs/poder-corrupcion-y-patrimonio.md`.

**Importante:** Codex aún estaba trabajando cuando se debatieron las nuevas ideas territoriales y de identidad nacional. No se ha comprobado el resultado de la fase 7.1 ni se presupone que los pendientes B y C estén resueltos. Este cuaderno no sustituye al informe de implementación que se genere posteriormente.

La fase 8 de Hacienda, presupuestos, fiscalidad y deuda es la siguiente gran fase propuesta en el roadmap. Su orden concreto se confirmará tras revisar el trabajo de consolidación.

### 13.2. Paquetes de trabajo candidatos

No se asignan números de fase definitivos a los nuevos bloques. El orden dependerá de las bases técnicas ya disponibles y de las prioridades del usuario.

| Paquete | Alcance | Dependencias principales |
|---|---|---|
| A. Consolidación documental | Preservar decisiones, actualizar visión, principios, decisiones y roadmap. | Revisar resultado de fase 7.1. |
| B. Hacienda y fortuna básica | Contabilidad pública, fortuna personal, sueldo legal y separación monetaria. | Hacienda y legislación ordinaria. |
| C. Patrimonio personal | Catálogo pequeño, compra y ficha personal. | Fortuna básica. |
| D. Favores, corrupción y Justicia | Interacciones comunes, casos, dos indicadores, investigaciones y consecuencias. | Personalidades, Constitución, Hacienda y Justicia. |
| E. Organización territorial y arraigo | Índice, representante regional, financiación, iniciativas y asociaciones. | Economía territorial, Hacienda y Constitución. |
| F. Soberanía dinámica | Separación legal, referéndum, nuevas naciones y conversión detallada/agregada. | Organización territorial, mapa, Constitución, persistencia y mundo agregado. |
| G. Diplomacia territorial | Compra, cesión, reivindicaciones e integración territorial. | Soberanía dinámica y diplomacia. |
| H. Identidad nacional | Nombre, bandera, himno, reformas e historial. | Constitución, datos nacionales, mapa y referencias. |
| I. Evolución institucional exterior | Herencia legal y evolución agregada independiente. | Perfiles constitucionales, mundo agregado y nacimiento de naciones. |
| J. Conflictos internos | Movilizaciones, seguridad, violencia excepcional y efectos territoriales. | Sociedad, Interior, Justicia y conflictos. |

Este orden es orientativo. Identidad nacional podría desarrollarse antes de soberanía dinámica si resulta sencillo; patrimonio y sueldo podrían abordarse por separado de la Justicia. No es necesario construir la totalidad de estos paquetes para ofrecer una primera versión útil.

### 13.3. Archivos de documentación candidatos

- `docs/poder-corrupcion-y-patrimonio.md`: ya solicitado en el prompt de fase 7.1; conciliar con el resultado real, no sobrescribirlo sin revisión.
- `docs/organizacion-territorial-y-soberania.md`: arraigo, representantes, movimientos, independencia, negociación e integración.
- `docs/identidad-nacional.md`: símbolos, nombre, reformas, continuidad e historia.
- Actualizar `docs/vision.md`, `docs/principios-diseno.md`, `docs/decisiones.md`, `docs/roadmap.md` y, cuando se implemente, los documentos de arquitectura, simulación e interfaz que correspondan.

Los nombres de archivo son propuestas de organización. AGENTS.md debe conservar referencias concisas a las reglas y documentos pertinentes, sin convertirse en una copia íntegra de este cuaderno.

### 13.4. Plantilla para extraer un futuro prompt

Para cada paquete, elaborar una especificación con:

1. Objetivo jugable y alcance.
2. Decisiones acordadas aplicables.
3. Revisión de código, documentación y dependencias existentes.
4. Arquitectura mínima y fuente de verdad.
5. Intervención del jugador e iniciativa autónoma.
6. Temporalidad, efectos y contabilidad.
7. Interfaz, noticias y repercusiones.
8. Persistencia, rendimiento y determinismo.
9. Casos de prueba e invariantes.
10. Funcionalidades fuera del alcance y cuestiones pendientes.
11. Documentación e informe final.

No dar por implementada una característica porque aparezca en la documentación. No publicar cambios ni hacer commits sin autorización del usuario.

---

## 14. Registro de decisiones y cuestiones abiertas

### 14.1. Decisiones de diseño que deben preservarse

| ID local | Decisión |
|---|---|
| BD-01 | Mandate incorpora una dimensión personal del ejercicio del poder. |
| BD-02 | Dos indicadores de corrupción, real y percibida. La [Opción B (D-170)](decisiones.md#d-170) ajusta [D-118](decisiones.md#d-118) al incluir la erosión ambiental, separada de las revelaciones acreditadas. |
| BD-03 | La corrupción secreta no penaliza directamente la popularidad por hechos desconocidos. [D-170](decisiones.md#d-170) conserva esta regla y añade el aviso previo y la erosión de la percepción agregada. |
| BD-04 | La corrupción percibida y la memoria del escándalo perduran mucho más que las prácticas corruptas. |
| BD-05 | Los personajes pueden iniciar peticiones, intercambios, favores y actuaciones corruptas autónomamente. |
| BD-06 | La Justicia se desarrollará como sistema conectado con casos, personajes y Constitución, sin micromanagement procesal. |
| BD-07 | Todas las personalidades, incluido el jugador, tendrán fortuna personal separada de la tesorería nacional. |
| BD-08 | El jugador cobrará un sueldo modificable mediante ley votada, conforme a las competencias vigentes. |
| BD-09 | Compra de propiedades principalmente estéticas desde la ficha personal, como utilidad de la riqueza. |
| BD-10 | Un índice de arraigo nacional por región, dinámico y no predeterminado por la identidad inicial. |
| BD-11 | El arraigo responderá a la gestión, desarrollo, financiación y circunstancias políticas y sociales. |
| BD-12 | Los representantes regionales tendrán iniciativa y podrán influir mediante reuniones y relaciones. |
| BD-13 | Pueden surgir asociaciones y movimientos independentistas; las movilizaciones y la violencia excepcional se conectarán con sistemas posteriores. |
| BD-14 | Una región podrá independizarse y dejar de estar bajo el control del jugador. |
| BD-15 | La nueva nación pasará a simulación agregada, conservando sus datos fundamentales. |
| BD-16 | La Constitución permitirá habilitar vías legislativas y/o referendarias de independencia. |
| BD-17 | La diplomacia con la nueva nación comenzará generalmente deteriorada y podrá evolucionar. |
| BD-18 | Será posible comprar territorios mediante negociación, con aceptación muy difícil en casos sensibles. |
| BD-19 | Incorporar territorios no implica automáticamente que sus habitantes acepten la nueva soberanía. |
| BD-20 | Podrán modificarse nombre, bandera e himno conforme al procedimiento constitucional. |
| BD-21 | Las nuevas naciones heredarán una copia inicial de las leyes y Constitución del país original, adaptada al nuevo Estado. |
| BD-22 | Las nuevas naciones podrán evolucionar institucionalmente de forma independiente y agregada. |

Los identificadores BD son propios de este cuaderno; no equivalen a los números D-xxx del registro de decisiones del repositorio. La consolidación deberá asignar o reutilizar identificadores oficiales, evitando duplicidades.

### 14.2. Propuestas a concretar antes de la implementación

| Área | Cuestiones abiertas |
|---|---|
| Corrupción | Fórmula, gravedad, velocidad de descenso, atribución a Gobierno o personaje y visibilidad de los datos secretos. |
| Casos | Evidencias abstractas, descubrimiento, colaboración de implicados, prescripción, archivos y rectificaciones. |
| Justicia | Alcance de las facultades, sanciones, recursos, elegibilidad, efectos sobre el jugador condenado. |
| Fortuna | Valores iniciales, saldo frente a patrimonio total, ingresos de NPC, periodicidad del sueldo. |
| Propiedades | Catálogo, precios, ilustraciones, venta, depreciación, confiscación y límites. |
| Arraigo | Valores iniciales, ponderaciones, escala, frecuencia, persistencia y causas explicables. |
| Representantes | Cargo, nombramiento, mandato, competencias y relación con el modelo constitucional. |
| Movimientos | Umbrales de aparición y pérdida de relevancia; relación con manifestaciones y seguridad. |
| Separación | Opciones constitucionales, mayorías, convocatoria, consulta, transición y reconocimiento. |
| Transferencia | Reparto de deuda y tesorería, bienes públicos, obligaciones, empresas, obras y ciudadanía. |
| Datos latentes | Detalle mínimo, actualización agregada, reconstrucción y cartografía dinámica. |
| Negociación | Compensación, cesiones, intercambios, ratificación y reivindicaciones. |
| Identidad nacional | Editor de bandera, audio, escudo, capital, nombre corto e historial. |
| Instituciones extranjeras | Perfil constitucional mínimo, leyes heredadas y frecuencia de cambios agregados. |
| Roadmap | Orden y agrupación definitiva de los paquetes. |

---

## 15. Escenarios de validación

Estos escenarios son candidatos para pruebas futuras; no son resultados obtenidos ni requisitos de calibración numérica cerrados.

### 15.1. Dimensión personal del poder

1. **Corrupción secreta:** el jugador realiza una actuación corrupta en una partida de prueba. Aumenta la corrupción real; no cambia directamente la popularidad por ese caso mientras siga oculto. Los costes materiales, si existen, se contabilizan una sola vez.
2. **Escándalo tardío:** cesan las prácticas corruptas durante varios años y después se descubre un caso antiguo. La corrupción percibida puede aumentar mientras disminuye la real. El historial conserva a los responsables.
3. **Acusación sin pruebas:** se publica una sospecha; no se registra como corrupción acreditada automáticamente.
4. **Gobierno honesto con colaboradores corruptos:** un ministro actúa autónomamente. El presidente no conoce el caso hasta que se cumplen las condiciones de revelación. Las consecuencias se atribuyen correctamente.
5. **Sueldo:** abono legal periódico; el gasto estatal coincide con el ingreso personal. Una reforma rechazada no cambia la cuantía.
6. **Compra de propiedad:** reduce el saldo del jugador, actualiza el inventario y no utiliza directamente la tesorería. La propiedad no se cuenta dos veces en la fortuna.
7. **Riqueza legítima:** una gran fortuna previa al cargo no se transforma por sí sola en un caso de corrupción.

### 15.2. Cohesión y territorio

8. **Arraigo recuperado:** una región con baja vinculación inicial mejora durante años bajo circunstancias favorables; su identidad cultural no desaparece automáticamente.
9. **Deterioro territorial:** una región inicialmente integrada acumula agravios y problemas, pierde arraigo y puede generar una asociación reivindicativa.
10. **Movimiento pacífico:** una organización independentista permanece activa sin desembocar automáticamente en violencia.
11. **Relaciones regionales:** una reunión y sus compromisos producen expectativas; cumplirlos o incumplirlos genera consecuencias diferentes.
12. **Separación constitucional:** una región obtiene autorización o un resultado válido de consulta. La independencia modifica soberanía, mapa, competencias y balances sin duplicar datos.
13. **Consulta rechazada:** no cambia la soberanía, pero puede haber repercusiones políticas conforme al contexto.
14. **Negociación territorial:** una propuesta económica no garantiza aceptación. Una negociación válida y aceptada ejecuta los costes y la transferencia una sola vez.
15. **Reincorporación:** una antigua región extranjera vuelve al país jugable años después; sus datos reflejan el tiempo transcurrido y no una instantánea antigua sin actualizar.

### 15.3. Identidad e instituciones

16. **Cambio de bandera y nombre:** se aprueba una reforma válida. Todas las vistas actuales usan la identidad nueva, pero se mantienen país, tratados, empresas, deuda e históricos.
17. **Reforma rechazada:** permanece la identidad anterior y se registran las repercusiones que correspondan.
18. **Herencia constitucional:** una nueva nación comienza con las disposiciones aplicables del Estado original. Una reforma posterior de cualquiera de los dos no modifica automáticamente al otro.
19. **Evolución agregada:** un país extranjero cambia un aspecto institucional con el paso del tiempo, sin activar una simulación parlamentaria completa ni generar efectos incompatibles con sus datos.
20. **Persistencia:** guardar, cargar y acelerar el tiempo conserva casos, fortunas, propiedades, territorios, símbolos, nuevas naciones y referencias. Los acontecimientos son reproducibles conforme a la semilla y las decisiones de campaña.

### 15.4. Invariantes generales

- Ninguna persona, empresa, territorio o nación se duplica accidentalmente por un cambio de nombre, cargo o soberanía.
- El dinero personal no se confunde con los fondos públicos.
- La población y la capacidad transferidas se descuentan del origen y se incorporan al destino una sola vez.
- El control territorial y las facultades gubernamentales son coherentes.
- Los efectos secretos y públicos se distinguen.
- Las actuaciones respetan las competencias y el procedimiento constitucional vigente.
- Los datos detallados y agregados no compiten por simular dos veces la misma entidad.
- Los sistemas funcionan durante décadas y mantienen la historia relevante.
- La complejidad interna no convierte la gestión del jugador en una tarea tediosa.

---

## 16. Identidad visual, envejecimiento y ciclo vital de los personajes

**Fecha:** 12 de diciembre de 2026. **Estado:** diseño futuro acordado en lo esencial; integración artística y técnica pendiente. Conversación durante el desarrollo de Hacienda. No autoriza cambios de código en la Fase 8.

### 16.1. Generador de retratos creado por Jorge

**Acordado.** Jorge está desarrollando un editor independiente de retratos en TypeScript, de ilustración editorial sin contornos. El sistema compone retratos vectoriales SVG a partir de modelos de cuerpo y piezas intercambiables: rostros, narices, ojos, bocas, cejas, cabello, ropa y accesorios. La intención es que Mandate sustituya sus retratos provisionales por este lenguaje gráfico cuando corresponda el rediseño artístico.

Seguir el precedente de Nomenclátor, documentado en [Generación de nombres e identidades](personalidades.md#seccion-generacion-de-identidades): revisar el proyecto original cuando Jorge lo facilite, integrar las piezas y la lógica necesarias, adaptar los contratos y sorteos al motor de campaña y dejar fuera la interfaz independiente del editor. No se ha revisado todavía el código del generador ni se ha determinado su formato de integración definitivo.

- Los nuevos personajes deberán recibir una identidad visual suficientemente variada y reconocible.
- El motor funcionará localmente, sin necesidad de servicios de generación de imágenes ni llamadas de red durante la partida.
- No se requiere crear un editor completo de retratos dentro de Mandate.
- Conservar la autoría y procedencia de los recursos de Jorge, así como las condiciones de uso de cualquier recurso de terceros.

### 16.2. Contexto compartido entre Nomenclátor y los retratos

**Acordado.** El nombre y el aspecto deben resultar coherentes con el contexto del personaje: origen, procedencia cultural, edad, género y circunstancias profesionales. Los repertorios visuales podrán tener pesos por país o región, representando mayorías y minorías sin convertirlas en reglas exclusivas. Debe haber diversidad dentro de cada región y en las poblaciones migrantes. Un personaje de origen asiático que ejerce de científico podrá recibir un nombre culturalmente adecuado y rasgos visuales coherentes con su contexto.

**Propuesta de arquitectura.** La fábrica existente de personajes proporciona un contexto común a Nomenclátor y al generador SVG. Nacionalidad, residencia, cultura de denominación y apariencia física se conservan como dimensiones diferenciadas: no se deduce automáticamente una ascendencia por un apellido ni una apariencia por la ciudadanía. Los pesos geográficos son parámetros revisables de simulación, no afirmaciones censales. La procedencia cultural, la apariencia y los rasgos físicos no determinan competencia, inteligencia, integridad, ideología, agresividad ni otros atributos de comportamiento.

La ropa, el peinado y los accesorios podrán seleccionarse mediante repertorios ponderados por categoría o cargo: dirigentes políticos, empresarios, acreedores, científicos, sindicalistas, asociaciones, militares, religiosos, artistas, deportistas y familiares, entre otros. Evitar uniformidad y caricaturas: no todos los científicos llevan bata ni todos los empresarios traje. No es necesario añadir categorías de personajes solamente por sus necesidades visuales.

### 16.3. Identidad visual persistente y rendimiento

**Propuesta.** Reutilizar la semilla de campaña y el identificador estable de la persona mediante claves propias del retrato, independientes de los sorteos de nombres, atributos, política y economía. La apariencia no se volverá a sortear cada vez que se abra una ficha o cambie la fecha.

Guardar una configuración compacta, con versión de esquema, identificadores estables de componentes, colores y variantes seleccionadas. La semilla puede ayudar a generar la configuración inicial; no confiar exclusivamente en ella si una ampliación del catálogo puede alterar los retratos antiguos. La forma exacta del contrato depende del editor original.

- Compartir componentes SVG, reglas de anclaje, orden de capas y compatibilidades.
- Componer o recuperar el retrato solo cuando sea necesario y utilizar caché acotada si las mediciones lo justifican.
- Evitar identificadores de máscaras, degradados y recortes que colisionen entre varios SVG de una misma vista.
- Conservar la apariencia al guardar, cargar y acelerar el tiempo.
- Comprobar la legibilidad tanto en retratos grandes como en miniaturas de contactos, noticias y reuniones.
- Resolver piezas ausentes mediante alternativas compatibles y no regenerar indiscriminadamente todos los personajes.

La compatibilidad entre recursos, el tamaño del paquete, el coste de renderizado y la persistencia se verificarán con el generador real antes de elegir una solución.

### 16.4. Envejecimiento visible

**Acordado.** Los personajes deben poder envejecer visualmente conforme transcurren los años. Jorge ha aceptado expresamente esta idea: cambios modestos como aclarar o encanecer el cabello y añadir algunas arrugas permitirán reconocer a la misma persona décadas después.

El envejecimiento reutilizará la edad del personaje y el calendario del juego, sin añadir un segundo reloj vital. Conservar los rasgos fundamentales del rostro y la identidad. No cambiar arbitrariamente el modelo facial al cumplir años.

**Propuestas:** transiciones por etapas amplias de edad, variantes de canas y arrugas, cambios moderados de densidad capilar o barba, y cambios de indumentaria al asumir o abandonar un cargo. La edad de aparición y la intensidad podrán variar de forma determinista entre individuos. No es necesario simular cambios físicos diarios ni todas las consecuencias biológicas del envejecimiento.

Como ampliación opcional, el parentesco podría reflejarse mediante algunos rasgos gráficos compartidos entre familiares, sin un simulador genético completo. Esta propuesta no está cerrada.

### 16.5. Fallecimientos, jubilaciones y continuidad de las instituciones

**Acordado.** Las personalidades no deben ser inmortales. Con el paso del tiempo podrán fallecer; si son relevantes, su muerte podrá aparecer en la prensa, provocar declaraciones y dejar vacantes que se cubran mediante el mecanismo correspondiente. El mundo debe seguir funcionando aunque desaparezcan sus protagonistas.

**Estado conocido antes de Hacienda.** La Fase 7.1 ya introdujo parte de esta mecánica. El [informe de la Fase 7.1](fase-7.1.md) y el código de [personal](../src/game/personnel.ts), revisado en el commit b3c75ae8bb885c11742c234b41914b364f7aa540, muestran que advancePersonnel incrementa la edad en el calendario, evalúa salidas por fallecimiento, jubilación o dimisión y utiliza leaveOffice y el sistema de vacantes y relevos. Existen noticias de salidas de determinados titulares y figuras públicas con referencias a la persona y, cuando existe, a su sustituto. No partir de cero ni introducir un motor de mortalidad paralelo.

**Limitaciones observadas en esa revisión:** se excluyen del sorteo de salidas a los titulares constitucionales, al jugador, a contactos con cargo exterior y a personas ya retiradas o fallecidas. No todos los cargos se cubren automáticamente. En particular, los cargos gubernamentales sometidos a nombramiento deben respetar las competencias del jugador. Revisar la mortalidad de los jubilados y el incremento de edad de personas fallecidas cuando se consolide el ciclo vital; no cambiar estos comportamientos en Hacienda. El tratamiento de personajes reales de referencia, de titulares constitucionales y del jugador requiere un diseño específico de sucesión y final de partida.

**Diseño futuro:**

- La probabilidad de fallecimiento natural podrá depender de la edad, con evolución gradual y un mecanismo reproducible. Los riesgos extraordinarios pertenecen a los futuros sistemas de seguridad, salud y conflictos.
- Conservar la identidad, el nombre, las referencias históricas, los vínculos familiares y, cuando sea viable, la última apariencia en vida de la persona fallecida. Impedir que siga enviando iniciativas, aceptando reuniones o ejerciendo un cargo.
- Resolver las vacantes mediante las reglas de la institución: nombramiento, elección, sucesión, promoción interna o creación de una personalidad nueva cuando sea necesario. No clonar al difunto ni trasladar automáticamente todas sus relaciones o sus atributos al sucesor.
- Mantener la facultad del jugador de designar cargos que le correspondan, incluso si temporalmente quedan vacantes. En empresas, partidos y organizaciones autónomas, reutilizar los procedimientos de relevo existentes.
- El sustituto tendrá identidad, retrato, intereses y relaciones propios. Conservar la continuidad de la organización sin convertir a sus dirigentes en personas intercambiables.
- La noticia de un fallecimiento dependerá de la relevancia pública y del contexto. No llenar la crónica de necrológicas de personas sin relevancia informativa ni imponer una repercusión política a cada muerte.
- Relacionar cuando proceda la desaparición de una persona con sus compañeros, familiares, organizaciones, investigaciones o compromisos, sin duplicar efectos.

La muerte de una personalidad ordinaria no será por sí misma final de partida. La vulnerabilidad presidencial y la sucesión del personaje jugador requieren el diseño separado debatido durante Hacienda; contrastarlo con la actualización del cuaderno que produzca la Fase 8.

### 16.6. Declaraciones públicas: idea para debatir después

**Acordado como dirección de diseño, pendiente de definición.** Jorge plantea la posibilidad de realizar declaraciones públicas, entre ellas expresar condolencias por el fallecimiento de una personalidad. Se abre así un futuro sistema transversal de comunicación política, no una funcionalidad exclusiva de los fallecimientos.

Podría reutilizar noticias, personajes, relaciones, colectivos, agenda y repercusión pública para representar declaraciones del jugador y respuestas autónomas de otros actores. Una intervención puede ser protocolaria, informativa, favorable o crítica según el contexto. Una declaración no sustituye una decisión material ni garantiza efectos positivos; no duplicar consecuencias aplicadas por otros canales.

Quedan abiertos el catálogo de declaraciones, sus controles, quién puede emitirlas, el coste o frecuencia, el momento de difusión y la relación con promesas, reputación y memoria política. No implementar todavía un editor de discursos ni un generador de texto libre; debatir primero su alcance.

### 16.7. Dependencias y casos de aceptación candidatos

El generador visual puede integrarse como paquete independiente del futuro rediseño artístico, una vez disponibles sus fuentes. El ciclo vital se consolidará sobre personal y gobierno, y las declaraciones se debatirán separadamente. No condicionar la fase de Hacienda a estos trabajos.

1. Generar personajes de distintos orígenes y profesiones sin perder diversidad ni asociar rasgos físicos con comportamiento.
2. Guardar y cargar una campaña; verificar que nombres, componentes faciales y retratos se mantienen.
3. Avanzar varias décadas; comprobar que una personalidad viva conserva su rostro básico y muestra cambios de edad compatibles.
4. Ampliar el catálogo gráfico; verificar que las configuraciones ya guardadas conservan su apariencia.
5. Forzar el fallecimiento de una personalidad ficticia relevante; comprobar que se registra una sola noticia, que cesan sus actuaciones y que las referencias históricas permanecen.
6. Comprobar la vacante y su relevo según las competencias de cada institución, distinguiendo un cargo autónomo de uno que corresponde nombrar al jugador.
7. Generar un sucesor con Nomenclátor y el generador visual; comprobar que posee una identidad independiente.
8. Cuando se desarrolle la comunicación pública, comprobar que una declaración de condolencias puede aparecer en prensa sin duplicar el efecto del fallecimiento.
9. Medir carga, caché, renderizado y tamaño del guardado en vistas con muchas personalidades y campañas de varias décadas.

**Principio de diseño:** Las personas de Mandate no son retratos estáticos ni titulares eternos. Tienen una identidad reconocible, una trayectoria, envejecen, pueden desaparecer y dejan una historia tras de sí.

---

## 17. Banderas, identidad gráfica y ambientación visual

**Estado.** La biblioteca territorial está integrada desde la Fase 8.1. La dirección artística y los generadores continúan como diseño futuro. Este apartado complementa la identidad nacional modificable y el ciclo vital de los personajes.

### 17.1. Banderas nacionales y regionales

**Acordado.** Ampliar la identidad visual de los territorios mediante banderas regionales y conservar las banderas reales de las naciones existentes. Las banderas servirán para fichas territoriales, representantes regionales, noticias, acontecimientos políticos, referéndums y futuras transformaciones de soberanía.

**Referencia comprobada:** en el árbol del repositorio del commit 85bb5b7de787e0e1f41c3e5459c73fdddb918511, public/flags/ contiene 235 SVG con un total de 1.629.318 bytes (1,63 MB decimales; unos 6,9 KB por archivo de media). A ese peso medio, 19 nuevas banderas ocuparían unos 132 KB y 5.000 unos 34,7 MB. Son extrapolaciones de almacenamiento, no medidas de memoria, descarga inicial ni rendimiento gráfico.

**Aplicado en la Fase 8.1.** La recopilación de Jorge aporta 2.937 distintivos regionales. Se conservan las 235 banderas nacionales ya utilizadas. La propuesta inicial partía de las 19 regiones españolas y la decisión D-127 amplía el alcance de la biblioteca. Los recursos incluyen diseños simplificados y se enlazan al atlas por identificador. Se usa una alternativa neutra cuando falta un distintivo. [Cobertura y límites](fase-8.1.md#biblioteca-de-banderas).

### 17.2. Generador modular de banderas

Jorge prevé comenzar a desarrollar un generador independiente de banderas SVG, siguiendo el precedente de Nomenclátor y del editor de retratos. Su utilidad principal será la creatividad y las posibilidades de transformación del mundo, no el ahorro de espacio en disco.

**Propuesta de diseño:** combinar un catálogo reutilizable de composiciones geométricas (franjas, cruces, diagonales, triángulos, cuarteles y fondos lisos), paletas de colores, símbolos y posiciones. Las piezas podrán tener variantes de escala, repetición y color, con reglas básicas de contraste y compatibilidad. El editor independiente puede ofrecer más opciones que las que finalmente necesite el juego.

Usos candidatos:

- Nuevas naciones y cambios de bandera mediante los procedimientos constitucionales vigentes.
- Territorios de nueva creación y entidades ficticias que necesiten un símbolo propio.
- Movimientos políticos, partidos, asociaciones, sindicatos y organizaciones, compartiendo piezas cuando sea útil sin confundir banderas con logotipos o escudos.
- Una región que se independiza puede conservar inicialmente su bandera regional como enseña nacional, si encaja con el contexto; no se debe imponer un nuevo símbolo aleatorio.

**Arquitectura híbrida propuesta:** SVG auténticos para entidades reales; generador procedural para identidades ficticias; personalización de símbolos conforme al marco institucional. Conservar configuraciones compactas con identificadores de piezas estables, colores, proporciones y versión. Generar solo cuando se crea o modifica la identidad, utilizando la semilla de campaña cuando proceda y reutilizando el resultado. La importación de SVG propios es una posibilidad pendiente, sujeta a validación y aislamiento de contenido activo o referencias externas. Mantener el historial de símbolos si cambia la identidad nacional.

No se ha revisado todavía el futuro editor ni se ha elegido el contrato definitivo. Cuando Jorge entregue sus fuentes, seleccionar su lógica y recursos útiles sin trasladar necesariamente toda la interfaz al juego. No desarrollar un editor heráldico complejo como requisito previo.

### 17.3. Biblioteca gráfica y flavor del juego

**Acordado.** El futuro remozado artístico debe ir más allá de cambiar los controles de una aplicación de gestión. Mandate debe adquirir una identidad de videojuego y utilizar recursos gráficos para aportar ambiente, personalidad y satisfacción al observar las consecuencias de las decisiones.

El trabajo gráfico de Jorge, especialmente la ilustración editorial sin contornos de los retratos, será una referencia para construir un lenguaje visual coherente. No se fija todavía una paleta, una tipografía ni un diseño definitivo de interfaz.

Repertorios candidatos:

- Banderas nacionales y regionales, retratos y emblemas.
- Iconografía propia de ministerios, recursos, acciones e indicadores.
- Infraestructuras, edificios, industrias, vehículos y elementos cartográficos.
- Ilustraciones editoriales para noticias y acontecimientos: aperturas y cierres empresariales, inauguraciones, cumbres, descubrimientos científicos, movilizaciones, elecciones y otros sucesos.
- Bienes personales, propiedades, condecoraciones y reconocimientos de las futuras mecánicas correspondientes.

Las ilustraciones pueden ser piezas diseñadas individualmente o composiciones a partir de recursos reutilizables (personas, maquinaria, mobiliario, vegetación, edificios). No es obligatorio que todo sea procedural ni que todos los sucesos tengan ilustración exclusiva. Reutilizar varias variantes por temática, seleccionadas de forma coherente con el hecho narrado, sin introducir información que la noticia no confirme.

El flavor visual no necesita convertirse en nuevas obligaciones de gestión ni en un sistema de bonificaciones. Puede enriquecer la prensa, las fichas, las reuniones y los acontecimientos existentes. La jerarquía informativa, la legibilidad y el acceso a las actuaciones siguen siendo prioritarios.

### 17.4. Rendimiento gráfico conjunto

**Propuesta técnica.** La biblioteca de recursos y la cantidad de elementos simultáneamente visibles son costes distintos. No cargar todas las banderas, retratos e ilustraciones al inicio de cada campaña.

- Mantener los SVG estáticos como recursos independientes y cargarlos bajo demanda con caché del navegador.
- Componer retratos y banderas procedurales fuera del bucle de simulación, con caché acotada y resultados persistentes.
- Optimizar archivos cuando sea necesario (por ejemplo, con SVGO), conservando el aspecto, las proporciones, los identificadores y las referencias internas.
- Limitar filtros, máscaras complejas y efectos costosos cuando las mediciones lo aconsejen; evitar colisiones de identificadores en SVG integrados en una misma vista.
- Mostrar únicamente los elementos necesarios en listados y capas cartográficas extensas; considerar virtualización si existe un problema medido.
- No guardar copias completas de recursos estáticos en cada entidad o partida; referenciarlos por identificadores persistentes.
- Medir por separado descarga inicial, tamaño de distribución, memoria, coste de composición, tiempo de renderizado, fluidez del mapa y velocidad de la simulación con el conjunto gráfico integrado.

No existen todavía comparativas de rendimiento entre banderas estáticas y procedurales ni mediciones conjuntas con los futuros retratos. No garantizar un impacto nulo ni establecer un límite arbitrario de recursos antes de medir. Los SVG son adecuados para muchos recursos vectoriales, pero no es obligatorio utilizarlos en ilustraciones cuya complejidad favorezca otro formato.

### 17.5. Alcance y criterio de diseño

Integrar primero los recursos disponibles que mejoren la experiencia; reservar el rediseño artístico integral y los generadores definitivos para sus fases correspondientes. El arte debe apoyar la comprensión, la narrativa y el placer de observar el país, sin competir con el funcionamiento de los sistemas.

**Principios de diseño:**

- La simulación dará profundidad al mundo; el trabajo gráfico le dará personalidad.
- Un juego al que puedas dedicar mil horas para dominarlo, pero que puedas empezar a disfrutar desde los primeros diez minutos.

---

## 18. Vulnerabilidad, protección presidencial y final de partida

**Diseño futuro aprobado en la Fase 8. Sin implementación en esta fase.** El ejercicio del poder conlleva riesgos personales. Una gestión desastrosa puede hundir la popularidad, aumentar la vulnerabilidad política y hacer que miembros del propio partido retiren su apoyo al presidente. Podrían participar en una censura o destitución si las circunstancias y la Constitución lo permiten.

El jugador y su familia podrían verse afectados por situaciones de inseguridad. Las amenazas podrían surgir en contextos de terrorismo, rebeliones, conflictos internos o guerras. La impopularidad por sí sola nunca desencadenará violencia. La oposición política es legítima y se distingue del terrorismo. Importarán las amenazas existentes, la estabilidad, la situación de seguridad y las circunstancias concretas.

Interior y los servicios de inteligencia podrían ofrecer protección presidencial que reduzca los riesgos sin garantizar invulnerabilidad. Ministros y responsables de seguridad podrían advertir de peligros. Ignorar sus advertencias reiteradamente podría tener consecuencias. Estos acontecimientos se relacionarán con las noticias, los personajes, las instituciones, la estabilidad y las relaciones.

D-167 concreta que, tras perder las elecciones y la Presidencia, el jugador puede finalizar la partida o continuar en oposición con popularidad y apoyo muy bajos. El asesinato por un grupo terrorista y la prisión efectiva por sentencia son finales de partida. Se conserva la ejecución ya prevista en D-154 cuando corresponda. Otras causas de fallecimiento o pérdida del cargo siguen pendientes de definición, así como las fórmulas, la protección, los riesgos familiares y la sucesión. [Partido, oposición y final de partida](partido-oposicion-y-final.md) · [Decisiones D-126, D-154 y D-167](decisiones.md).

## 19. Conservación de históricos e interlocución

Las estadísticas ordinarias conservan hasta treinta ejercicios y veinticuatro cierres mensuales. Las partidas mantienen sus entidades, obligaciones y hechos relevantes aunque sus estadísticas salgan de la ventana. Servirá para conectar la memoria política y los futuros expedientes con hechos y referencias persistentes. Se conserva la distinción entre hechos, pruebas y conocimiento público. [Decisión D-129](decisiones.md) · [Conservación de históricos](fase-8.1.md#conservación-de-históricos).

La ficha nacional sirve como punto de entrada a la futura diplomacia entre titulares ejecutivos. Las jefaturas institucionales conservan sus identidades y pueden tener audiencias compatibles. Las declaraciones de autoridades, los relevos extranjeros autónomos y la negociación diplomática detallada siguen pendientes. [Decisión D-128](decisiones.md).

## 20. Estabilidad legislativa y plazos de reiteración

**Acordado el 14 de diciembre de 2026. Implementado en la revisión de Hacienda.** El plazo da tiempo a que se manifiesten las consecuencias de una ley antes de volver a proponer cambios sobre la misma materia. Surgió en las pruebas del IVA. Los intervalos son convenciones de diseño de Mandate.

| Situación | Espera mínima |
| --- | --- |
| Ley ordinaria aprobada, incluidos impuestos | 6 meses |
| Reforma constitucional aprobada | 12 meses |
| Propuesta rechazada | 3 meses |
| Propuesta retirada | 1 mes |

El plazo se cuenta desde la resolución correspondiente en el calendario de campaña. Se aplica a la misma materia legislativa, no a todas las leyes ni a un expediente individual, e impide eludir la espera mediante creación, modificación, supresión o restablecimiento. La medida vigente conserva sus efectos durante la espera.

La ficha muestra el periodo de estabilidad legislativa y la fecha exacta de disponibilidad. El borrador puede prepararse todo el tiempo. El motor y el botón de presentación permiten presentarlo desde la fecha indicada, con las reglas de autoridad y aprobación vigentes.

Las actas guardadas son la fuente del plazo. La materia ordinaria se identifica por su política, y una reforma constitucional protege cada artículo afectado. El plazo sigue la fecha de campaña en los dos modos del reloj. [Reglas vigentes](constitucion.md#estabilidad-legislativa)

## 21. Presupuestos ministeriales y financiación de políticas públicas

**Primera aplicación:** Transporte adoptó el control acordado y el libro compartido el 16 de diciembre de 2026. Las notas siguientes conservan el diseño y sus pendientes originales. [Implementación](transporte.md#presupuestos-y-libro-de-hacienda) · [D-144](decisiones.md)

**Acordado el 15 de diciembre de 2026. Diseño futuro, pendiente de implementación.** No forma parte de los ajustes actuales de Hacienda. Hacienda administra impuestos, cuentas públicas, tesorería, deuda y financiación del Estado y refleja el gasto de las diferentes áreas del país. No tendrá una pestaña de Presupuestos destinada a financiar programas de otras carteras: la gestión del nivel de financiación de cada área se situará en el ministerio competente. Esto no implica borrar los costes administrativos ni las obligaciones públicas existentes.

La navegación será modular por competencias. Ejemplo indicado por Jorge: **Industria → Resumen, Legislación, Presupuestos, Construcción**. Presupuestos será una pestaña propia cuando la cartera disponga de áreas financiables. Hacienda conservará la visión agregada, los informes y la financiación pública. La modificación de un presupuesto ministerial debe trasladarse a las cuentas de Hacienda, no a una contabilidad paralela.

### 21.1. Controles de financiación

**Acordado.** Algunas áreas utilizarán una escala interna discreta de 1 a 50 puntos, inspirada en la sencillez de gestión de GPS. Cada país comienza en una posición propia según su situación de partida. El jugador puede aumentar o reducir la financiación. No mostrar la puntuación interna ni un deslizador web genérico: representar la asignación mediante un control gráfico con personalidad de videojuego. Jorge concretará las áreas presupuestarias de cada ministerio más adelante; la escala no se impone a todas las partidas ni a todos los tipos de gasto.

**Acordado.** Subir la financiación conlleva costes para la tesorería y modificadores positivos en el área correspondiente, con repercusiones sociales y políticas. Reducirla ahorra recursos pero puede perjudicar el funcionamiento del área y la popularidad. Los efectos deben existir en el motor y no ser meramente decorativos. Hacienda reflejará los costes y su repercusión sobre las cuentas públicas.

**Referencia visual aceptada por Jorge:** [boceto interactivo de presupuestos ministeriales](bocetos/presupuestos-ministeriales.html). Abrir localmente en un navegador; no necesita dependencias ni se integra en la aplicación. Barra segmentada con marcador del nivel vigente, botones más y menos, etiquetas cualitativas sin puntos visibles, importe anual, variación monetaria, consecuencias breves con iconos y flechas, colores semánticos y confirmación. El área de modernización industrial, sus importes, umbrales, niveles iniciales y efectos son ejemplos ilustrativos, no fórmulas aprobadas ni resultados del motor. El prototipo se podrá consultar desde Codex como referencia de composición, no como código de producción.

**Propuestas para concretar con Jorge:** mostrar el importe monetario y la variación estimada del gasto, no la puntuación abstracta; comparar financiación vigente y propuesta; distinguir reacciones sociales de resultados materiales, que se manifiestan progresivamente según el área, su capacidad y el contexto. Una subida puede ser bien recibida por los beneficiarios y al mismo tiempo deteriorar las cuentas, por lo que no se presupone una ganancia neta automática de popularidad. Valorar límites, rendimientos decrecientes, niveles mínimos y plazos de ajuste sin fijar todavía fórmulas ni categorías.

**Pendiente de integración:** revisar las asignaciones ministeriales actuales de Hacienda (tramo de gestión), decidir su traslado o adaptación al nuevo modelo por áreas, preservar las obligaciones legales y evitar duplicar gastos, asientos y modificadores. Definir los niveles iniciales de cada país y las correspondencias monetarias, el calendario de ejecución, los efectos y las pruebas específicas cuando se diseñe cada cartera. Mantener el libro financiero compartido como punto de contabilización. No implementar ni ampliar el alcance de las tareas actuales a partir de esta nota.

## 22. Apoyo militar y crisis institucionales

**Acordado el 15 de diciembre de 2026; simplificado tras la revisión de Jorge ese mismo día. Diseño futuro, pendiente de desarrollo.** Las Fuerzas Armadas constituirán otro colectivo influyente de la sociedad, con intereses, preocupaciones y diversas personalidades militares. Se utilizarán únicamente dos elementos: el apoyo agregado al gobierno actual y las relaciones personales del presidente con cada personalidad militar. No se añadirá un indicador independiente de lealtad institucional: esta simplificación sustituye la propuesta anterior de tres variables.

El conjunto de las relaciones con los distintos mandos contribuirá a una fracción del apoyo al gobierno y de la popularidad general, siguiendo los mecanismos compartidos de los demás colectivos. Las leyes, el presupuesto de Defensa y los favores personales podrán afectar a las relaciones y al respaldo militar. Las interacciones estarán sujetas a las reglas comunes de autoridad, intereses, integridad y consecuencias de los favores cuando se desarrollen. Evitar duplicar el efecto de una misma causa sobre la popularidad.

La peculiaridad del colectivo militar es que un deterioro extremo del respaldo, junto con las circunstancias de la partida, podrá contribuir a crisis de gobierno, destitución o conflicto interno. No equiparar automáticamente desacuerdo con violencia. Representar estos desenlaces de manera abstracta mediante los sistemas narrativos e institucionales del juego. No se han acordado umbrales, probabilidades ni fórmulas.

**Propuestas pendientes de concreción:** reutilizar los sistemas existentes de personalidades, relaciones, preocupaciones e iniciativas autónomas; ponderar la influencia de los personajes con los mecanismos comunes; mostrar en Defensa el apoyo agregado, su tendencia y acceso a los mandos mediante sus fichas. Las leyes y el presupuesto podrán afectar tanto al colectivo como a personajes concretos según sus intereses, sin que una buena relación personal garantice el respaldo de todo el colectivo. Conectar las crisis con la Constitución, la estabilidad, las noticias, Interior, Defensa, los conflictos internos y la sección 18. No confundir la destitución definitiva con una derrota electoral ordinaria.

**Ministro de Defensa:** acordado por Jorge que su desempeño y su posible procedencia militar influyan favorablemente en el respaldo de las Fuerzas Armadas al gobierno. Un ministro militar podrá favorecer las relaciones con el colectivo; su gestión deberá tener consecuencias positivas o negativas según los resultados. Como propuesta de calibración, la procedencia militar no garantiza competencia ni respaldo permanente, y un ministro civil también puede ganarse al colectivo mediante una buena gestión. Reutilizar la identidad profesional, la competencia, las relaciones y la gestión ministerial existentes; no añadir otro indicador militar ni duplicar efectos sobre la popularidad. Pendiente de concretar magnitudes y condiciones.

**Arte:** Jorge dispone de varios retratos de mandos oficiales militares y uniformados de campo listos para utilizar como recursos gráficos futuros. Pendiente de recibirlos, revisar sus formatos y asignarlos a personajes o roles cuando se desarrolle esta cartera. No se ha inspeccionado ni integrado ningún retrato en esta conversación.

**Pendiente:** catálogo de personalidades, ponderaciones, niveles iniciales, efectos concretos, reglas de crisis y continuidad de partida. Verificar los mecanismos existentes antes de crear otros. No implementar ahora ni ampliar los encargos actuales de Hacienda.

## 23. Tooltips explicativos y trazabilidad de los indicadores

**Acordado el 15 de diciembre de 2026. Principio básico y permanente de Mandate, de cumplimiento obligatorio en nuevos indicadores o modificaciones y de aplicación progresiva a los existentes.** Inspirado en la consulta contextual de datos de Crusader Kings. Los indicadores relevantes de Mandate deben permitir al jugador conocer, al pasar el ratón, de dónde procede su valor y qué factores lo modifican, sin llenar las ventanas de información permanente ni obligar a abrir otras consultas.

Ejemplo indicado por Jorge para el apoyo militar: contribución favorable del ministro de Defensa, leyes recientes favorables, malas relaciones con personalidades militares y una derrota militar reciente cuando existan conflictos. Mostrar los aportes positivos y negativos con su causa y magnitud cuando el motor permita atribuirlos. Ejemplo puramente ilustrativo: base 60, ministro +20, leyes +10, relaciones −10, derrota −30, resultado 50. No son valores ni fórmula aprobados.

**Propuestas de aplicación:** usar el mismo patrón en popularidad, relaciones, estabilidad, economía, empleo, recaudación, capacidad ministerial, arraigo nacional y demás indicadores relevantes cuando sus mecanismos estén disponibles. Los tooltips deberán ser concisos, aparecer junto al dato y desaparecer al retirar el ratón; distinguir visualmente aportes positivos y negativos, unidades y periodo cuando corresponda. Para valores calculados de forma aditiva, incluir la base y los ajustes necesarios para reconciliar el total; para fórmulas ponderadas, multiplicativas, limitadas o dinámicas, explicar su mecanismo real sin inventar una suma de puntos. Distinguir contribuciones al nivel actual de causas de la variación reciente y de previsiones. No confundir dirección numérica con valoración favorable. Las causas no conocidas por el gobierno no deben revelarse por el tooltip.

**Integración pendiente:** reutilizar las explicaciones y datos del propio motor como fuente única; evitar fórmulas paralelas exclusivamente visuales, desgloses ficticios o duplicación de efectos. Cuando un valor no disponga de atribución exacta, mostrar solamente la explicación que pueda justificarse. Establecer un patrón visual y técnico reutilizable, con acceso por teclado cuando corresponda, y extenderlo al trabajar cada sistema. No supone una orden de revisar todas las pantallas de golpe ni de ampliar automáticamente el encargo actual. No se han fijado fórmulas ni magnitudes de los modificadores.

## 24. Equilibrio de navegación e identidad de videojuego

**Acordado.** La profundidad de la información debe conseguirse mediante la navegación y la jerarquía, no mediante la acumulación de contenido en una misma ventana. Las fichas y expedientes que lo merezcan pueden abrirse de forma independiente desde iconos, nombres y otros accesos claros. Los desplegables son útiles para determinados detalles y no se prohíben; evitar su abuso, especialmente el anidamiento. Tampoco sustituir todos los desplegables por ventanas. En las cosas justas está el buen gusto. Mandate debe sentirse como un videojuego de estrategia, no como una aplicación de economía en un SaaS. Aplicar con moderación y criterio artístico, sin rediseño general inmediato. [D-144](decisiones.md) · [Interfaz](interfaz.md#criterio-de-navegación).

## 25. Interacciones según el interlocutor y financiación

**Acordado.** Compartir el sistema de reunión para todas las personalidades, con interacciones generales y actuaciones concretas según el cargo, sus competencias y el contexto. Los personajes también pueden tomar iniciativas relacionadas con su función. No desarrollar todas las categorías en una sola fase.

**Implementado:** en Hacienda, cada entidad acreedora dispone de representante y acceso a sus préstamos, calendario e historial; la negociación de nueva financiación, liquidación y refinanciación se realiza en las reuniones correspondientes. El crédito automático ordinario tiene su configuración propia y no exige una reunión para cada emisión. [D-142 y D-145](decisiones.md) · [Hacienda](hacienda-publica.md#consulta-y-negociación).

**Propuesta pendiente:** al habilitar otros países jugables, adaptar el catálogo de acreedores y representantes al país y su contexto, con entidades nacionales propias e internacionales o bilaterales cuando proceda. No se ha aprobado un catálogo universal ni una fórmula diplomática. La implementación actual se centra en España.

**Presupuestos:** se mantiene el diseño aprobado de la sección 21 y el boceto gráfico correspondiente. Como propuesta para concretar con Jorge, reutilizar los desgloses de ingresos y gastos de Hacienda en los informes de las demás carteras, adaptados a sus partidas y obligaciones. Los posibles ingresos propios (tasas, servicios, multas u otros conceptos) se definirán según cada ministerio y se conciliarán en el mismo libro público, sin duplicar movimientos. Las categorías, costes, efectos y niveles iniciales de cada cartera siguen pendientes; no se autoriza su implementación mediante esta nota.

## 26. Valoración política de la gestión sostenida

**Acordado e implementado en la primera aplicación económica:** [D-143](decisiones.md), commit `0f971b8`. Los resultados bien o mal gestionados de forma persistente tienen consecuencias sobre las preocupaciones sociales, satisfacción, popularidad presidencial y relaciones personales. Los cuatro ámbitos iniciales son finanzas públicas, empleo, precios y actividad económica. La penalización fiscal depende de la situación global, no del número de préstamos.

La repercusión inicial es moderada; los problemas moderados conservan un límite proporcionado y las consecuencias políticas importantes se reservan para crisis graves mantenidas. La recuperación y los resultados favorables sostenidos pueden mejorar la valoración. Distinguir la situación heredada, la responsabilidad del titular y la continuidad tras una reelección. No añadir una obligación de gestión, ni avisos constantes ni indicadores permanentes adicionales. Las explicaciones se integran en los tooltips y canales existentes. Las demás carteras reutilizarán el mecanismo al definir sus resultados medibles. Los parámetros actuales son provisionales y se observarán en partidas largas antes de recalibrar. [Valoración y calibración](presidencia-y-sociedad.md#valoración-de-la-gestión-sostenida).

## 27. Independencia tecnológica y mantenimiento

**Acordado.** El juego no utilizará APIs externas de inteligencia artificial en ejecución. Codex y otras herramientas de IA pueden asistir en el desarrollo sin convertirse en dependencias del juego. La auditoría `6cdf317` retiró restos de Gemini y simplificó la compilación, preservando los recursos cartográficos y las banderas del repositorio. La compatibilidad con otros entornos de desarrollo deberá comprobarse cuando se utilicen. [D-146](decisiones.md) · [Arquitectura](arquitectura.md#tecnologías-y-estructura).

## 28. Escenarios procedurales, capacidades militares y consecuencias territoriales

**Acordado conceptualmente el 16 de diciembre de 2026. Diseño futuro, no implementado ni autorizado como parte del encargo de Transporte.** Jorge está desarrollando por separado un pequeño wargame 2D capaz de recibir datos estructurados y generar escenarios procedurales. Su posible integración ampliaría la dimensión militar y de seguridad interior de Mandate sin convertir toda la campaña en un wargame. No se han recibido ni inspeccionado las fuentes de esa herramienta, por lo que su arquitectura, rendimiento, compatibilidad y alcance efectivo deberán verificarse antes de integrarla.

### 28.1. Escala estratégica y escenas opcionales

Mandate conserva el mapa general, el reloj de campaña, las relaciones internacionales, el territorio, las personas y las decisiones de gobierno. Cuando las circunstancias de un conflicto produzcan un enfrentamiento, podrá abrirse una escena 2D independiente, contextualizada por la situación de la campaña. El jugador podrá participar en la resolución o delegarla; ninguna batalla táctica será obligatoria para continuar gobernando.

El desplazamiento de ejércitos por el mapa general, la organización de las fuerzas, la duración de las operaciones y las condiciones de inicio y finalización de enfrentamientos quedan pendientes de diseño. No se adopta todavía un modelo de movimiento por provincias, rutas, frentes o casillas, ni se impone el nivel de detalle de otro videojuego.

### 28.2. Intercambio de datos y generación procedural

**Acordado:** generar escenarios a partir de las condiciones de la partida. Por ejemplo, un enfrentamiento ocurrido en una provincia montañosa podrá generar un entorno montañoso procedural y representar las fuerzas participantes y sus características, en vez de utilizar un escenario genérico sin relación con el territorio.

**Propuesta de arquitectura:** Mandate entrega una descripción JSON con identificador de escena, contexto territorial, semilla, participantes y capacidades efectivas. El motor 2D interpreta esos datos y devuelve un resultado estructurado, tanto si se juega la escena como si se resuelve automáticamente. La semilla permitiría reproducir el escenario; el intercambio no exige una copia exacta del territorio real.

La descripción podrá incluir terreno, vegetación, urbanización, condiciones ambientales y datos agregados de las fuerzas, su tecnología, moral, preparación y mandos. El detalle visual de unidades, uniformes, vehículos y entorno reflejará los datos que la simulación permita representar. Quedan pendientes el formato definitivo, el catálogo gráfico, las escalas espaciales y temporales y las reglas de resolución.

La resolución automática tendrá en cuenta las capacidades y circunstancias de ambos participantes. Como criterio de diseño, evitar que la participación manual sea un requisito para obtener resultados razonables. Mandate seguirá siendo la fuente de verdad de la campaña; validar y aplicar cada resultado una sola vez, conservar las identidades y reconciliar los recursos participantes. No crear un segundo estado nacional independiente en el minijuego.

### 28.3. Seguridad interior y crisis institucionales

**Acordado conceptualmente:** estudiar la reutilización del generador de escenarios 2D para crisis de seguridad interior. Una crisis urbana grave podrá tener representación visual e interactiva opcional, con una resolución automática alternativa. Los resultados podrán afectar a la estabilidad, la seguridad de las personas, los daños materiales y la continuidad institucional.

Distinguir manifestaciones pacíficas, disturbios violentos e insurrecciones. Una protesta o una baja popularidad no implican automáticamente violencia ni un enfrentamiento. Las escenas de seguridad interior tendrán reglas propias y podrán representar de manera abstracta la protección de civiles, la desescalada, las consecuencias humanas y el estado de las instituciones. La pérdida de control de una sede institucional podrá constituir un resultado narrativo y político de una crisis, sin equipararse automáticamente con la caída del Gobierno ni convertir la escena en una recreación operativa de la toma de edificios reales. Conectar con el marco constitucional y con las secciones 18 y 22; quedan pendientes las condiciones concretas de crisis, resolución y continuidad de partida.

### 28.4. Presupuestos, investigación y capacidades efectivas

**Acordado:** los escenarios deben reflejar las capacidades que los países han desarrollado a lo largo de la campaña. La cantidad de efectivos, la preparación, la tecnología, la moral y la condición del material tendrán relación con la gestión previa de los ministerios. No generar fuerzas independientes de la simulación estratégica ni conceder fuerza instantánea por aumentar un presupuesto.

Ámbitos de integración candidatos:

| Sistema | Relación con las capacidades de campaña |
| --- | --- |
| Defensa | Dotación de efectivos, formación, modernización, conservación y condiciones del personal. |
| Interior | Dotación, preparación y recursos de los servicios de seguridad, con reglas y objetivos civiles propios. |
| Ciencia | Investigación y desarrollo tecnológico, con efectos también en otros sectores civiles. |
| Industria | Capacidad de producir, adquirir y reponer equipamiento mediante los balances correspondientes. |
| Transporte | Infraestructuras y disponibilidad logística agregada. |
| Sanidad | Capacidad asistencial y consecuencias humanas de los conflictos. |
| Hacienda | Costes, financiación y compromisos registrados en las cuentas públicas. |

Distinguir investigación, disponibilidad tecnológica, producción o adquisición e incorporación efectiva. La investigación por sí sola no entrega material ni la aprobación de un presupuesto produce automáticamente efectivos entrenados. Reutilizar el sistema de presupuestos por áreas y la valoración de resultados sostenidos cuando proceda. No fijar todavía partidas militares concretas, costes, árboles tecnológicos ni multiplicadores de combate. La inversión militar tiene costes de oportunidad frente a otros servicios; ninguna prioridad presupuestaria garantiza el éxito de la campaña.

### 28.5. Evolución militar del resto del mundo

**Acordado:** aplicar la simulación asimétrica también al desarrollo militar. Los países no jugables mantendrán capacidades agregadas que evolucionen durante las décadas de campaña, en función de su economía, ciencia, prioridades y circunstancias. Su tecnología y sus fuerzas no permanecerán congeladas en los valores del escenario inicial.

Como propuesta inicial, conservar magnitudes compactas de gasto militar, efectivos y reservas, tecnología, equipamiento, preparación, moral, capacidad logística e industrial. No simular todas sus unidades, presupuestos detallados o escenas tácticas permanentemente. Los índices, frecuencias, fuentes iniciales y reglas de evolución se concretarán posteriormente.

Cuando un país extranjero intervenga en un conflicto relevante, sus fuerzas podrán representarse con el mismo formato de escenario que las del país jugable, respetando las capacidades disponibles y los compromisos de recursos ya existentes. Las pérdidas, daños y recuperación se reflejarán en los agregados correspondientes; no regenerar fuerzas intactas entre enfrentamientos. Los conflictos entre países extranjeros podrán resolverse por agregados y producir cambios persistentes sin intervención del jugador.

### 28.6. Consecuencias políticas, económicas y territoriales

**Acordado:** los desenlaces de los conflictos podrán producir ganancias y pérdidas territoriales y tendrán consecuencias sobre los demás sistemas. Diferenciar el resultado de una batalla, el control efectivo temporal y el cambio definitivo de soberanía. La victoria en una escena no transfiere automáticamente la propiedad de una provincia. Quedan por diseñar las guerras, acuerdos de paz, condiciones de transferencia y efectos del control provisional.

Cuando corresponda un cambio efectivo de soberanía, reutilizar la arquitectura de transferencia territorial de las secciones 6 a 11. Conservar las identidades, población, empleo, recursos, infraestructuras, empresas, historia y circunstancias de los territorios; actualizar las cuentas, jurisdicciones y agregados nacionales sin duplicar magnitudes. Adquirir una región puede incorporar obligaciones, daños, necesidades sociales y problemas de integración, además de capacidad productiva. Perderla puede reducir recursos e ingresos y tener repercusiones duraderas.

Los resultados militares podrán afectar al prestigio de los mandos, las relaciones personales, el apoyo militar al Gobierno, la opinión pública, la estabilidad, la economía, las noticias y la diplomacia. Reutilizar los mecanismos existentes y evitar duplicar consecuencias. Se conserva el modelo político simplificado de la sección 22: apoyo militar agregado y relaciones personales, sin un tercer indicador de lealtad institucional.

### 28.7. Dependencias y alcance

- Mantener el desarrollo independiente del motor 2D de Jorge hasta disponer de sus fuentes y probar su integración.
- Concretar Defensa, Interior, Ciencia, los conflictos internacionales y el movimiento estratégico en sus fases correspondientes.
- Definir el intercambio de escenarios y resultados, el guardado, las identidades, el comportamiento del reloj durante una escena y la resolución automática.
- Comprobar coherencia de recursos, resultados y transferencias, reproducibilidad procedural, ausencia de duplicidades, rendimiento en campañas largas y libertad de delegar todas las escenas.
- No modificar ahora el código, el catálogo ministerial, la calibración económica ni el alcance de Transporte por estas ideas.

**Principio de diseño:** los escenarios tácticos de Mandate deben representar las capacidades reales acumuladas por los países durante su historia y devolver sus consecuencias a la misma simulación. No son minijuegos aislados. La menor profundidad de los países extranjeros no implica inmovilidad ni fuerzas desvinculadas de sus recursos.

## Cierre

La finalidad de estas ideas no es añadir minijuegos inconexos, sino ampliar las consecuencias del ejercicio del poder. La nación, sus territorios, las personas y las instituciones deben poder evolucionar juntos, de forma autónoma y coherente.

Después de décadas de partida, el jugador debe poder reconocer su trayectoria tanto en la economía y el mapa como en las relaciones personales, los símbolos nacionales, la memoria política y los cambios de fronteras.

**Mandate es un simulador de nación, política, sociedad y poder. La historia de cada partida se construye con decisiones, circunstancias, actores y consecuencias, no con un destino predeterminado.**

> Nota de alcance: este documento sintetiza las conversaciones de diseño. No modifica el repositorio, no certifica el estado actual de implementación ni fija parámetros que aún no hemos acordado. Debe contrastarse con el trabajo que termine Codex antes de convertirse en especificaciones definitivas.
