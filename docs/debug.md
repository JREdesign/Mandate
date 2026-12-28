# Herramientas internas de depuración

Debug permite preparar y recorrer casos que suelen depender del azar, de circunstancias excepcionales o de varios cierres. Se abre desde el icono de insecto junto a **Noticias** con una campaña activa. Las actuaciones ejecutadas se aplican a esa campaña experimental mediante el estado y el guardado habituales.

## Ejecución

| Comando | Resultado |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con Debug en [localhost:3000](http://localhost:3000/). |
| `npm run build:internal` | Compilación con Debug en `tmp/dist-internal/`. |
| `npm run preview -- --outDir tmp/dist-internal` | Vista previa de la compilación interna. |
| `npm run build` y `npm run preview` | Compilación pública en `dist/` y vista previa sin Debug. |

## Arquitectura e integración

- [Vite](../vite.config.ts) activa `__MANDATE_INTERNAL_TOOLS__` al servir en desarrollo o compilar en modo `internal`. [App](../src/App.tsx) monta el acceso mediante esa constante. La compilación pública elimina la rama y sus importaciones. [TopHudBar](../src/components/TopHudBar.tsx) ofrece una ranura genérica junto a la crónica.
- [DebugControl](../src/debug/DebugControl.tsx) contiene el botón. [DebugWindow](../src/debug/DebugWindow.tsx) se carga al abrirlo y reutiliza el diálogo movible, los tooltips y la estética de Mandate. Los estilos exclusivos están en `src/debug/debug.css`. El escáner de Tailwind excluye esa carpeta del CSS compartido.
- [Registro](../src/debug/registry.ts), [tipos](../src/debug/types.ts) y `src/debug/actions/` declaran las actuaciones parametrizadas. El registro comprueba los valores, las referencias vivas y la disponibilidad antes de invocar el adaptador. La ventana aplica un resultado íntegro al estado de React y evita operaciones concurrentes. Cada error o impedimento tiene un mensaje.
- [Calendario](../src/debug/calendar.ts) agrupa pasos del reloj ordinario. [Diagnóstico](../src/debug/diagnostics.ts) lee el estado o mide el motor en una copia puntual. El módulo vive en la capa de aplicación. Simulación, persistencia y motores especializados carecen de referencias a Debug.
- Los motores conservan responsabilidades ordinarias reutilizables para publicar diligencias, aplicar resoluciones, registrar incidentes de Interior, emitir comunicaciones y crear expedientes de iniciativas. La pantalla y los escenarios artificiales viven dentro de `src/debug/`. Las acciones conservan los registros que corresponden a cada mecánica, como una sentencia real de campaña o un asiento en Hacienda.

## Herramientas disponibles

El registro reparte sus actuaciones en categorías especializadas. Selecciona el sistema o busca un término. Los campos se ajustan a la actuación. Los selectores consultan la campaña en el momento de la ejecución.

| Categoría | Acciones y parámetros |
| --- | --- |
| Justicia | Abrir instrucción sobre una personalidad, selección automática, ministro o jugador. Elegir naturaleza del hecho, materia, gravedad, rastro, publicidad y datación pública. Pasar una instrucción a investigación. Resolver según el motor o ensayar libertad, multa en USD completos, prisión en meses y pena capital si el marco lo permite. Preparar una orden con indicios suficientes, ejecutar una orden desde Interior, solicitar clemencia y avanzar a un hito de custodia. |
| Patrimonio | Fijar, añadir o retirar USD completos de una cuenta existente. Preparar uno de los cinco niveles de una personalidad. Consultar o comprar una oferta vigente por categoría, con los mismos requisitos que el mercado. Avanzar al siguiente trimestre o a la valoración anual mediante el reloj. |
| Hacienda | Fijar caja mediante ajuste identificado en el libro. Configurar financiación automática, límite y confianza. Emitir, amortizar, liquidar, refinanciar o solicitar asistencia con una cotización real. Llegar al próximo cierre para comprobar cobros, gastos y atrasos. |
| Economía y recursos | Impulsar o contraer demanda nacional o sectorial y preparar presión inflacionaria. Provocar perturbaciones existentes por país o región. Restringir la fracción de oferta exterior de un recurso, incluida la electricidad, antes del balance físico. |
| Política | Ajustar popularidad e intención de voto. Convocar elecciones conforme a la Constitución y preparar una victoria o derrota con las candidaturas vigentes. Cesar a un ministro, tramitar su sucesión o agendar un nombramiento. Preparar un voto favorable o un rechazo de un proyecto mediante compromisos y pactos existentes. |
| Sociedad | Incorporar una identidad, ajustar la relación que corresponda al cargo, reservar una cita compatible y provocar una iniciativa elegible. Preparar propuestas presupuestarias de los tres niveles, acercar un vencimiento, iniciar una movilización permitida y comprobar el relevo o dos avisos críticos simultáneos. |
| Interior | Registrar un incendio, siniestro o temporal por región y gravedad. Declarar una emergencia si concurren sus requisitos. Preparar mayor incidencia delictiva o más llegadas migratorias mediante la base que consumen los cierres. Las órdenes de detención se gestionan desde Justicia. |
| Transporte y obras | Suspender o reanudar una obra, concentrar su plan hasta seis cierres para ensayar la entrega y ajustar la condición de un activo geográfico. El cierre exige control, financiación, cuadrillas e insumos. La entrega actualiza el inventario y los frentes con los procedimientos ordinarios. |
| Territorio | Autorizar prioridad, compra o redistribución por servicio y región, con sus intensidades y duración. Comunicar una solicitud fundamentada en las necesidades detectadas por el modelo compartido. |
| Empresas | Ajustar la caja y la demanda sectorial para probar dificultad o crecimiento. Tramitar compra, venta, nacionalización o privatización cuando el marco lo permita. Comunicar señales de financiación, crecimiento, abastecimiento o implantación que detecte el motor. |
| Calendario | Avanzar un día, una semana, un mes, tres meses, un año, cinco años o hasta el próximo cierre mensual. |

### Condiciones de los escenarios

- **Justicia.** La instrucción reservada puede seguir siendo conocida por el jugador cuando el expediente está vinculado a su cargo o a su persona. Una sospecha contra el jugador conserva su naturaleza y su techo de prueba. Para ensayar un final por prisión, selecciona expresamente «Hecho realmente cometido» al abrir un caso de prueba o parte de un expediente con una actuación acreditada. El motor ordinario exige una actuación registrada y verificable en ambos casos. Tras la sentencia, llega a la fecha ordinaria de ingreso. Las penas incompatibles, incluida la capital si está abolida, se rechazan. El importe y la duración de prueba solo se aplican a un tipo de sentencia admisible. [D-154, D-168 y D-169](justicia.md#seccion-justicia-casos)
- **Economía y elecciones.** Los impulsos se propagan desde el insumo real de cada sistema. Los déficits físicos, el empleo, la inversión y el ganador electoral dependen de los cierres y pueden cambiar con la evolución de la campaña. Condiciones comerciales o de demanda más duras permiten preparar los casos. La votación conserva la fecha y el procedimiento del expediente. Si los pactos y representantes disponibles no permiten preparar el resultado solicitado, se explica en la ventana.
- **Empresas, interlocución y territorio.** Las peticiones se emiten cuando hay una observación vigente y un representante habilitado. Los cupos y periodos de recuperación se mantienen. Para comprobar un compromiso, prepara la actuación real que lo cumple o deja vencer su plazo. Las fichas y capas consultan las mismas magnitudes regionales.
- **Relaciones y avisos simultáneos.** En Sociedad, un refuerzo de 5, 10 o 15 niveles prepara la oferta en el registro común. Acéptala durante una cita y pasa un cierre para verificar la condición. La opción de vencimiento a ocho días permite ver el recordatorio al avanzar una jornada. El escenario de avisos registra un temporal y una causa presidencial conocida basada en una denuncia infundada. Reconoce ambos avisos antes de pedir otro avance. [Presidencia](presidencia-y-sociedad.md#canales-e-interrupciones)
- **Construcción.** Una entrega puede quedar pendiente por personal, financiación, abastecimiento o control. El plan de prueba concentra la dotación temporalmente, mantiene el trabajo ya realizado y utiliza las reservas y conciliaciones del cierre. Los controles pueden ensayarse también en proyectos agregados.
- **Hacienda y patrimonio.** Una multa puede seguir pendiente por falta de saldo. El cierre realiza los cobros y pagos ordinarios una vez. Los ajustes de caja de prueba se identifican en el libro. El saldo personal admite USD completos y el control deja margen de precisión para pagos posteriores.
- **Documentos reservados.** En Sociedad, **Preparar un documento reservado** permite elegir la personalidad y si el jugador conoce el documento de prueba. **Comprobar el conocimiento de un secreto** consulta el registro y puede transmitir, retirar o publicar el documento de prueba. La publicación llama al mismo motor que la ficha. Para comprobar el acceso, abre **Secretos** y las condiciones disponibles en **Propuestas** antes y después de transmitirlo. [Ficha y uso en reuniones](propuestas-y-negociacion.md)

La cobertura sigue la implementación vigente. Quedan fuera el motor de corrupción ampliado, Libertad y Felicidad, inteligencia, diplomacia avanzada, oposición jugable y nuevas mecánicas electorales, autonómicas o militares. La remuneración se tramita como una ley ordinaria y sus pagos se comprueban con **Hacienda → Llegar al próximo cierre financiero**. La categoría judicial de terrorismo se reserva para los sistemas que aporten hechos de esa clase.

## Avance rápido y diagnóstico

El avance llama a `advanceFastForwardTick` con el atlas de la partida. Para periodos de más de un día utiliza la misma ruta diaria que los saltos ordinarios de semana y mes. El trabajo se cede al navegador tras un máximo de cuatro pasos o al rebasar el presupuesto del lote, con publicación del avance dentro del diálogo. Cancelar conserva el último paso completo. La campaña se actualiza al terminar, cancelar o llegar a un aviso, reunión, pleno, escrutinio o final de partida. Para continuar, cierra Debug y atiende la ventana correspondiente.

**Actualizar diagnóstico** consulta fecha, semilla, contactos, organizaciones, empresas, casos, compromisos, obras, noticias y estadísticas retenidas. El tamaño JSON se distingue del formato de guardado y de los bytes gzip cuando se aplica compresión. **Medir calendario en una copia** mide un paso diario y el paso que ejecuta el cierre de mes. Cada lectura indica sus datos o la razón del bloqueo. La ventana conserva solo la lectura actual y se puede cerrar sin ejecutar actuaciones.

## Ampliación y retirada

Para añadir una herramienta, declara el identificador, la categoría, el tipo de actuación, las opciones, la disponibilidad y el adaptador en `src/debug/actions/`. Agrúpala en el registro y añade una prueba donde la preparación pueda dejar saldos o referencias incoherentes, duplicar efectos o eludir una interrupción del reloj. La preparación artificial vive en el adaptador. Si hace falta compartir una función, debe tener una responsabilidad ordinaria en su motor.

Retirada completa:

1. Quita las declaraciones de `__MANDATE_INTERNAL_TOOLS__` y `DebugControl` en `src/App.tsx`, junto con la prop `extraControl` que monta el acceso. Puedes retirar la ranura genérica de `TopHudBar` cuando quede sin consumidores.
2. Retira `src/debug/`, la definición `__MANDATE_INTERNAL_TOOLS__` en `vite.config.ts`, el comando `build:internal` de `package.json` y la exclusión `@source not "./debug";` de `src/index.css`.
3. Ejecuta `npm run lint` y `npm run build`. Los motores y sus procedimientos de simulación quedan disponibles con la misma estructura.

### Archivos de esta entrega

- **Módulo nuevo.** `src/debug/DebugControl.tsx`, `DebugWindow.tsx`, `debug.css`, `registry.ts`, `types.ts`, `calendar.ts`, `diagnostics.ts` y `debug.test.ts`. Los adaptadores de `src/debug/actions/` se agrupan en `judicial.ts`, `finance.ts`, `economy.ts`, `politics.ts`, `society.ts`, `territory.ts`, `companies.ts` y `shared.ts`.
- **Integración.** `src/App.tsx`, `src/components/TopHudBar.tsx`, `src/components/TreasuryDialog.tsx`, `src/index.css`, `vite.config.ts` y `package.json`.
- **Funciones ordinarias reutilizadas.** `src/game/justice/cases/model.ts`, `src/game/interior/emergency.ts`, `src/game/interlocution.ts`, `src/game/initiatives.ts` y `src/game/legislation.ts`.
- **Documentación.** Esta guía, `AGENTS.md`, `README.md`, `docs/arquitectura.md`, `docs/interfaz.md`, `docs/decisiones.md`, `docs/roadmap.md` y `docs/handoff.md`.

## Comprobaciones

TypeScript, las compilaciones interna y pública y las 311 pruebas de la suite completa pasaron. Las 13 pruebas específicas están en [debug.test.ts](../src/debug/debug.test.ts) y se ejecutan con `node --import tsx --test src/debug/debug.test.ts`. Cubren el contrato de los selectores y las referencias, expedientes y sanciones, caja y deuda, patrimonio, entrega de obras, interrupciones y cancelación, equivalencia del estado con el reloj ordinario y consultas aisladas. Vite conserva su aviso sobre el tamaño del chunk principal.

La retirada se reprodujo en una copia temporal que compiló y pasó TypeScript con los motores intactos. Se inspeccionaron los JavaScript, CSS, HTML y datos públicos. La compilación de distribución contiene 3.363 archivos y ocupa 56,90 MB, frente a 56,93 MB de la versión anterior. Los chunks propios de Debug solo aparecen en el cliente interno.

En Chromium, el guardado inicial y el guardado tras un mes de avance ordinario fueron idénticos en la compilación interna, en la pública y en la copia con el módulo retirado. Abrir la ventana, consultar el diagnóstico, medir sobre una copia y cerrarla conservaron el guardado. Se comprobó también que el chunk de la ventana se solicitaba al abrir Debug.

A 1366 × 768 y 1920 × 1080 se comprobó que la ventana cabe y puede moverse. Los recorridos abrieron un expediente en la ficha ordinaria, avanzaron la investigación, impusieron y cobraron una multa, consultaron la nueva liquidez en el retrato, cambiaron la popularidad y entregaron una instalación visible en Obras públicas. Al activar el salto de cinco años, el reloj ordinario pasó de 3× a pausa. Luego se canceló el lote y se reanudó la campaña desde la fecha alcanzada.

La campaña con semilla 42 coincidió por completo con la del commit `faeece7` hasta el 1 de abril de 2027, incluido el guardado de 801.843 bytes UTF-8. El ensayo comparó el paso ordinario y los cierres sobre estados equivalentes, alternando el orden de ejecución. Las medianas de los pasos diarios fueron 7,16 ms en la versión actual y 7,24 ms en la anterior (522 por versión). El día de cierre dio 152,55 ms y 165,16 ms respectivamente (18 por versión). Son mediciones locales, con la variación propia de la máquina. El avance prolongado real completó doce cierres hasta el 1 de enero de 2028 y mantuvo la retención ordinaria.

## Escenarios judiciales de consolidación

En **Justicia → Abrir expediente judicial**, elige una persona y distingue una sospecha infundada de un hecho real de prueba. En el caso del jugador, el hecho real se vincula a una actuación de agenda y pasa por las comprobaciones ordinarias. Abre en reservado si vas a ensayar una revelación, y selecciona datación exacta, aproximada o desconocida según lo que deba constar públicamente. Tras atender los avisos pendientes, pasa a investigación. **Incorporar nuevos indicios** requiere pruebas suficientes y no convierte una sospecha en culpabilidad. La opción de divulgación publica un caso reservado sin exponer información interna ajena al escenario.

**Preparar el marco penal de prueba** ajusta condiciones compatibles sin simular una votación. **Resolver la investigación** usa gravedad, pruebas y reglas vigentes; las opciones incompatibles explican el impedimento. Para una multa excepcional, selecciona materia económica o de integridad pública y un marco penal compatible. La cuantía excepcional la calcula el motor y su cobro sigue el cierre de Hacienda. Para prisión, el ingreso es posterior a la sentencia y se puede comprobar con **Orden, custodia y clemencia**. Los ajustes técnicos de prueba no son noticias; los acontecimientos públicos de escenario usan la crónica ordinaria.

## Herramientas de bienestar

La categoría Bienestar permite preparar salud y estrés (incluidos avisos, crisis o final del motor), fijar temporalmente saturación como condición de prueba, reservar la primera actividad personal disponible y avanzar un periodo de recuperación respetando paradas del reloj. La reserva no aplica el beneficio; ejecuta el turno por calendario. Las preparaciones no son noticias, pero la muerte real de la campaña de prueba sigue el cauce público. No probar sobre una partida que se quiera conservar.
