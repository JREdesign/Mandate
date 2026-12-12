# Inversión extranjera y empresas destacadas

El motor de [empresas](empresas.md) conserva la misma entidad desde una oportunidad concreta hasta la apertura, el cambio de propiedad o el cierre. La simulación extranjera agregada aporta capacidad financiera y productiva. Solo se crea una identidad individual al detectar una oportunidad. [Decisiones D-109 y D-110](decisiones.md)

## Relevancia y titularidad

[shares.ts](../src/game/enterprises/shares.ts) calcula el espacio disponible por actividad. Para representar una nueva firma se requieren al menos 900 puestos en la actividad nacional. El límite provisional es el menor entre cinco y uno más la parte entera de la suma de estos componentes.

- El mínimo entre VAB y capacidad, dividido por 12 en unidades del modelo.
- El empleo de la rama dividido por 300.000.
- Una plaza adicional si tiene interés estratégico o es de alta tecnología.

La suma de empresas vivas individualizadas se limita a 68. Las firmas en estudio reservan plaza. Las cerradas conservan historia. La promoción nacional exige racha de crecimiento, escala, cuota, demanda, financiación, rentabilidad y una separación de seis meses entre nuevas altas activas. La simulación puede dejar una rama sin firma destacada. Los umbrales se ajustan en [rules.ts](../src/game/enterprises/rules.ts).

Para cada pareja de región y actividad se suman todas las cuotas individuales. El tejido ordinario conserva el resto. Al promover una firma se transfiere su cuota relativa al remanente en activos, deuda, caja, facturación, resultado e inversión. Los puestos individuales se redondean hacia abajo y los sobrantes permanecen en la celda. La suma de los empleos coincide con la plantilla de la actividad. Al ampliar la capacidad, cada titular conserva su numerador anterior y la nueva capacidad se asigna a su promotor. El denominador aumenta para todos. El cierre devuelve los saldos residuales una vez.

## Secuencia de implantación

| Estado | Qué lo determina | Qué se registra |
| --- | --- | --- |
| Interés | Oportunidad rentable, capacidad de origen, tecnología, seguridad jurídica, acceso comercial y control territorial | Identificador estable, marca, sede prevista, presupuesto y representante. El estudio es privado. |
| Decisión | Viabilidad continuada, demanda e insumos. Normalmente dos meses de evaluación, uno si hay liquidez de apoyo | Anuncio enlazado y expectativas, sin capacidad operativa. |
| Ejecución | Fondos de origen, ayuda entregada, cuadrillas, eficiencia y materiales | Desembolsos, activos en curso y capacidad financiada aún sin producir. |
| Apertura | Fin de ejecución y siguiente cierre productivo | Cuota regional, plantilla efectiva, dirección residente y posible marcador de sede. |
| Operativa | Ventas y costes reales de la actividad | Impuestos, dividendos, inversión, rentabilidad, crisis y cambios de relevancia. |
| Desistimiento o traslado | Deterioro persistente, dificultad de financiación o pérdida de viabilidad | Salida del proyecto previo o retirada de capacidad existente. Se conservan identidades y activos residuales. |

[foreign.ts](../src/game/enterprises/foreign.ts) evalúa oportunidades mediante semilla, fecha y condiciones. La probabilidad base de examinar una entrada es 5,6 % al mes, modificada por estabilidad y oportunidades internacionales. Para contener el número de actores mantiene un estudio o proyecto previo a la vez, con al menos seis meses entre inicios. El perfil de origen debe tener capacidad sectorial, recursos financieros, relación y tecnología suficientes. La inversión ordinaria cubre actividades sin instalaciones físicas individualizadas. La construcción de minas o centrales mantiene su procedimiento sectorial.

El [generador de identidades](generacion-de-identidades.md) recibe la procedencia ya elegida. Marca, razón social disponible, país de origen, propiedad efectiva y sede se conservan por separado. El representante tiene nacionalidad y residencia explícitas. El cargo y el historial de relevos siguen el mecanismo común. La ficha es accesible desde Inversión y Sociedad. En el mapa únicamente aparecen las sedes de firmas destacadas en actividad, con el maletín blanco sobre morado.

## Ejecución y conciliación

El presupuesto se limita inicialmente a 0,95 miles de millones de USD por implantación. [investment.ts](../src/game/enterprises/investment.ts) solicita como máximo un octavo al mes. El motor de construcción reserva trabajo por cualificación y calcula cobertura de las órdenes materiales. La capacidad financiada se acumula según gasto, peso de expansión, deflactor y coste de expansión. Al abrir puede haber una pequeña ganancia de productividad que depende de la especialización, la diferencia tecnológica con el origen, la escala y la cobertura laboral. No se desbloquean tecnologías.

La subvención previa se somete al evaluador ordinario, su cartera, marco constitucional y Tesoro. Está limitada al 20 % del presupuesto. Se aplica como financiación pública de la ejecución. El resto se desembolsa desde el agregado extranjero. Las entradas reducen sus fondos en el cierre siguiente. El proyecto no genera ingresos públicos por su importe ni se suma al PIB. La fase operativa abona impuestos del sistema empresarial y puede repatriar el 14 % del beneficio positivo correspondiente a la participación privada, limitado por la caja.

El libro [history.ts](../src/game/exchange/history.ts) clasifica el gasto en público, privado nacional y extranjero. El total nacional agrupa las dos primeras categorías. La financiación exterior recibida se invierte al recibirla. El presupuesto, los desembolsos recibidos y la ejecución describen etapas del mismo proyecto. La reinversión local posterior se atribuye según la participación pública y privada. En incentivos con contrapartida se divide el gasto. Las obras aportan su variación de gasto ejecutado, con transporte en construcción. Las ayudas fiscales, participaciones y préstamos tienen sus propios asientos.

## Actores y desenlaces

Una dirección puede pedir una reunión y plantear una subvención o garantías de continuidad. La agenda conserva la visibilidad elegida. El rechazo privado modifica la relación personal. Los anuncios, ayudas y aperturas públicas utilizan noticias enlazadas y repercusiones diferidas. Las expectativas laborales pueden coexistir con críticas de competidores a una ayuda selectiva.

Cuatro cierres bloqueados o más de 36 meses sin completar la inversión permiten desistir. La obra inconclusa pasa al tejido residual sin generar capacidad gratuita. Tras la apertura, seis cierres desfavorables pueden provocar un aviso de traslado. Requiere control privado y ausencia de créditos vivos o instalaciones individuales. El cierre siguiente retira el 65 % de la capacidad correspondiente, ajusta demanda y empleo y conserva la capacidad de otros titulares. El resto de los activos se reintegra y la caja privada puede salir del país.

El sistema carece de fusiones, insolvencia completa, contratos financieros y propiedad individual de todas las instalaciones. Las cuentas publicadas son estimaciones de juego. [Histórico y consulta](indicadores-y-graficos.md) · [Pruebas de promoción, entrada y salida](../src/game/exchange/exchange.test.ts) · [Rendimiento](fase-7.md)
