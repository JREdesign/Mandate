# Generación de nombres e identidades

**Informe de la Fase 6.1 · 12 de diciembre de 2026**

Una persona puede cambiar de oficio y una empresa puede dejar de ser privada. El jugador debe poder reconocer a ambas al leer una noticia antigua, pedir una cita o consultar su historial. Mandate asigna un nombre al crear el actor, lo guarda en su ficha y resuelve las referencias por identificador.

| Alcance comprobado | Resultado |
| --- | --- |
| Personas | 65 perfiles culturales, 8 convenciones de composición y 239 entradas del atlas |
| Empresas | 58 familias de denominación para las 112 actividades y 15 campos léxicos compartidos |
| Partida española | 15 empresas iniciales preservadas y 2 altas ordinarias hasta el 1 de febrero de 2028 con semilla 42 |
| Muestras independientes | 10.000 personas y 10.000 empresas. Ninguna repetición normalizada tras aplicar el registro en estas muestras |
| Verificación | 162 pruebas superadas, tipos y compilación correctos |

[Perfiles y recuentos](#inventario-personal) · [Familias y actividades](#correspondencia-con-las-actividades) · [Pruebas masivas](#pruebas-masivas) · [Partida](#comprobación-en-partida) · [Fuentes](#fuentes-y-condiciones-de-uso) · [Archivos](#archivos-de-la-fase)

## Procedencia y alcance

El punto de partida fue **Nomenclátor**, la aplicación independiente desarrollada con Gemini y proporcionada en `nomenclátor_generador_nombres.zip`. La revisión se centró en el código de generación y sus pruebas.

| Archivo de Nomenclátor | Uso en Mandate |
| --- | --- |
| `src/data/peopleData.ts` | Selección de nombres, variantes neutras, apellidos y partículas de los diez grupos. Se amplió el repertorio español previo y se desglosaron las tradiciones eslavas. |
| `src/data/companyData.ts` | Selección de raíces, terminaciones y vocabulario de tecnología, finanzas, gastronomía, arquitectura, salud, industria, moda, energía, cultura y educación. Se añadieron recursos agrarios, comerciales, turísticos, de servicios y de transporte. |
| `src/lib/generators.ts` | Se adaptaron la selección por contexto, la composición de morfemas, el uso de uno o dos apellidos y la mezcla explícita de procedencias. Los sorteos se conectaron a la semilla de Mandate. |
| `src/types/generator.ts` | Se conservaron las opciones útiles de estilo, longitud y repertorio en dos contratos de entrada propios. |
| `src/lib/generators.test.ts` | Se adaptaron casos de composición, longitud, selección y variación a las pruebas de Node del juego. Se añadieron pruebas de campaña y agotamiento. |

Quedaron fuera la aplicación React, sus componentes, exportaciones, colecciones, almacenamiento, configuración de AI Studio, dependencias gráficas y archivos temporales. Tampoco se importaron identificadores basados en la hora ni el azar predeterminado del generador. El motor funciona localmente, sin claves, peticiones de red ni IA durante la simulación.

España sigue siendo el único país jugable, con inicio el 1 de enero de 2027. Los perfiles internacionales son recursos para altas concretas. La fase conserva la población agregada, los gobiernos del escenario, la economía, las reglas de propiedad y la identificación cartográfica de las empresas destacadas.

## Arquitectura

1. **El juego crea la entidad.** `characterFactory` recibe un identificador de persona. En empresas, `promoteBusinesses` comprueba la relevancia y fija la sede y el identificador antes de solicitar una marca.
2. **El motor escoge un repertorio.** `naming/profiles.ts` reúne vocabularios. `data/countries.ts` indexa los códigos del atlas. `data/companies/families.ts` traduce identificadores económicos a recursos lingüísticos.
3. **Cada tipo compone su nombre.** `people.ts` decide orden, componentes y herencia familiar. `companies.ts` decide estilo, extensión y patrón comercial. `data/legalForms.ts` limita las formas jurídicas por origen.
4. **La validación contrasta candidatos con el registro activo.** Solo se reserva un resultado aceptado. El conjunto de comparación se reutiliza dentro de cada lote de altas.
5. **El estado guarda el resultado.** Los directorios, mensajes, reuniones, noticias, historiales y fichas consumen esos campos. No se guarda un índice redundante de todas las combinaciones posibles.

Los vocabularios se preparan al importar los módulos. La simulación diaria sigue su curso sin recorrer los repertorios. El cierre económico solo pide una marca cuando existe una candidatura admisible. La creación del registro tiene un coste proporcional al número de entidades consultadas. Después, las comprobaciones de claves usan conjuntos. Los relevos de dirección reutilizan la misma fábrica dentro de cada lote.

## Personas y familias

La fábrica de personajes conserva el género, los retratos, la edad, la formación de atributos, las afinidades, el cargo y las afiliaciones de Mandate. La usan Presidencia, partidos, ministerios, asesores, personalidades públicas, representantes sociales y sindicales, direcciones empresariales y relevos. Los titulares con nombre fijado por el escenario pasan directamente por la fábrica con ese nombre. Los vínculos con personas existentes se resuelven por identificador.

### Selección nacional y cultural

El llamante puede indicar el repertorio personal (`culture`) y, si conoce una procedencia familiar distinta, `familyCulture`. Si falta el primero, se elige un perfil mediante la nacionalidad. A falta de nacionalidad se usa la residencia y, en ausencia de ambas, España. Un código desconocido tiene una salida anglófona de reserva. No se deduce una nacionalidad a partir del nombre. La residencia es un dato opcional de entrada, sin crear un sistema migratorio.

Las [239 entradas](../src/game/naming/data/countries.ts) coinciden con las claves del atlas, incluidos territorios y dependencias. Hay 56 con más de una opción. Los **pesos son parámetros de juego**, independientes del censo, la religión, la ideología, la competencia, la integridad y el comportamiento. Se elige un repertorio coherente por persona. Solo se combinan repertorios a petición expresa.

| País o ámbito | Ejemplos de selección por peso relativo |
| --- | --- |
| España | Hispano 88, latino 5, magrebí 2, rumano 1, árabe 1, chino 1, anglosajón 1 y luso 1 |
| Brasil | Brasileño 92, luso 6, italiano 1 y japonés 1 |
| Estados Unidos | Anglosajón 68, latino 14, chino 4, francés 2, italiano 3, hindi 3, coreano 2, filipino 2 y vietnamita 2 |
| Canadá | Anglosajón 64, francés 24, chino 4, hindi 4, árabe 2 y filipino 2 |
| Suiza | Germánico 62, francés 26 e italiano 12 |
| India | Hindi 57, tamil 18, bengalí 15, pakistaní 6 y nepalí 4 |
| Japón, China y las dos Coreas | Japonés para Japón, chino para China y coreano para ambos Estados coreanos |
| Nigeria y Kenia | Nigeria usa yoruba 47, hausa 36 y anglosajón 17. Kenia usa kikuyu 65 y suajili 35 |

### Convenciones y parentesco

Los nombres se muestran en alfabeto latino, con formas romanizadas cuando procede. Se conservan diacríticos, partículas, apóstrofos, guiones y unidades compuestas. En los datos, `|` separa entradas y `~` asocia formas alternativas para la selección masculina o femenina. La familia puede aportar los apellidos en el orden de presentación o un patronímico ya conocido.

| Clave | Regla de composición |
| --- | --- |
| `single` | Nombre simple o compuesto y un apellido. El repertorio ruso añade un patronímico intermedio. Japón usa el orden de presentación internacional elegido para el juego. |
| `double` | Nombre y dos unidades familiares. En el escenario español se usa primero la paterna y después la materna. |
| `portuguese` | Dos unidades familiares en orden portugués de presentación. Si se conocen ambas, el llamante proporciona primero la materna y después la paterna. |
| `familyFirst` | Apellido antes del nombre. Se usa, entre otros, en chino, coreano, húngaro y vietnamita. |
| `patronymic` | Nombre y patronímico, con variantes como `bin` y `binti` o las terminaciones islandesas. |
| `patronymicFirst` | Patronímico delante del nombre en el perfil mongol. |
| `lineage` | Nombre y secuencia de ascendientes del perfil somalí. |
| `personal` | Dos componentes personales sin convertir el segundo en apellido transmisible. |

El apellido presidencial del escenario español se reconoce por la unidad final conocida más larga, con la última palabra como recurso para etiquetas antiguas. El padre comparte ese apellido. La hermana recibe los primeros apellidos de ambos progenitores. El cónyuge y las amistades mantienen sus propios nombres. Un apellido transmitido puede repetirse legítimamente, como en «Rey Rey». Los reintentos respetan las unidades heredadas. Si se relacionan dos personas ya creadas, se conservan ambos nombres.

### Inventario personal

Recuento de entradas de los diccionarios de esta fase. **M**, **F** y **N** indican opciones masculinas, femeninas y neutras. La simulación actual usa M y F. Hay 13 perfiles con selección neutra explícita. Pedir una lista ausente devuelve un resultado vacío. Los recuentos suman 1.127 entradas M, 1.128 F y 93 N, con posibles coincidencias entre repertorios.

**Unidades** cuenta los 1.639 elementos del segundo repertorio. Son apellidos en los perfiles que los usan y componentes personales o de ascendencia en los demás. Una pareja gramatical cuenta una vez. **Patr. extra** indica el repertorio adicional de patronímicos intermedios. El idioma identifica el recurso lingüístico principal usado por el motor. Cada ejemplo procede de la misma llamada con semilla 42, identificador `1`, género `f`, perfil explícito y registro vacío.

| Perfil | Idioma | M | F | N | Unidades | Orden | Patr. extra | Ejemplo generado |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hispano` | es | 98 | 109 | 7 | 155 | `double` | 0 | Valentina Romero Santana |
| `anglosajon` | en | 47 | 47 | 12 | 67 | `single` | 0 | Hannah Johnson |
| `germanico` | de | 36 | 37 | 7 | 51 | `single` | 0 | Laura Kaiser |
| `frances` | fr | 39 | 37 | 7 | 50 | `single` | 0 | Manon Moreau |
| `italiano` | it | 33 | 33 | 3 | 48 | `single` | 0 | Caterina Rizzo |
| `nordico` | sv | 33 | 33 | 3 | 53 | `single` | 0 | Astrid Solberg |
| `japones` | ja | 30 | 30 | 12 | 45 | `single` | 0 | Fumiko Nakamura |
| `arabe` | ar | 30 | 30 | 6 | 45 | `single` | 0 | Nawal Al-Sharif |
| `luso` | pt | 36 | 34 | 5 | 49 | `portuguese` | 0 | Clara Simões Mendes |
| `latino` | es | 22 | 21 | 0 | 35 | `double` | 0 | Daniela Flores Medina |
| `brasil` | pt | 24 | 21 | 0 | 33 | `portuguese` | 0 | Beatriz Carvalho Martins |
| `neerlandes` | nl | 13 | 13 | 0 | 18 | `single` | 0 | Anouk de Groot |
| `fines` | fi | 13 | 13 | 0 | 18 | `single` | 0 | Leena Korhonen |
| `islandes` | is | 13 | 13 | 0 | 18 | `patronymic` | 0 | Þóra Davíðsdóttir |
| `eslavo` | ru | 18 | 18 | 0 | 20 | `single` | 10 | Anastasia Víktorovna Sorokina |
| `ucraniano` | uk | 12 | 12 | 0 | 18 | `single` | 0 | Tetiana Kravchenko |
| `polaco` | pl | 17 | 17 | 0 | 33 | `single` | 0 | Zuzanna Szymańska |
| `checo` | cs | 13 | 13 | 0 | 18 | `single` | 0 | Kateřina Horáková |
| `balcanico` | hr | 14 | 14 | 0 | 18 | `single` | 0 | Sara Petrović |
| `bulgaro` | bg | 12 | 12 | 0 | 18 | `single` | 0 | Gergana Nikolova |
| `griego` | el | 12 | 12 | 0 | 18 | `single` | 0 | Maria Konstantinou |
| `rumano` | ro | 12 | 12 | 0 | 18 | `single` | 0 | Elena Stan |
| `hungaro` | hu | 12 | 12 | 0 | 18 | `familyFirst` | 0 | Simon Dóra |
| `albanes` | sq | 12 | 12 | 0 | 18 | `single` | 0 | Elira Kola |
| `estonio` | et | 12 | 12 | 0 | 18 | `single` | 0 | Mari Pärn |
| `leton` | lv | 12 | 12 | 0 | 16 | `single` | 0 | Dace Kalniņa |
| `lituano` | lt | 12 | 12 | 0 | 16 | `single` | 0 | Agnė Vasiliauskė |
| `georgiano` | ka | 12 | 12 | 0 | 16 | `single` | 0 | Maia Japaridze |
| `armenio` | hy | 12 | 12 | 0 | 16 | `single` | 0 | Anahit Petrosyan |
| `chino` | zh | 25 | 25 | 10 | 38 | `familyFirst` | 0 | Cheng Fang |
| `coreano` | ko | 20 | 20 | 8 | 32 | `familyFirst` | 0 | Ryu Da-eun |
| `vietnamita` | vi | 14 | 14 | 0 | 20 | `familyFirst` | 0 | Dương Thị Hoa |
| `tailandes` | th | 12 | 12 | 0 | 18 | `single` | 0 | Kanya Thongdee |
| `indonesio` | id | 13 | 13 | 0 | 18 | `personal` | 0 | Sri Utami |
| `malayo` | ms | 13 | 12 | 0 | 18 | `patronymic` | 0 | Amira binti Idris |
| `filipino` | fil | 13 | 12 | 0 | 18 | `single` | 0 | Rosario Castillo |
| `jemer` | km | 12 | 12 | 0 | 16 | `familyFirst` | 0 | Heng Rotha |
| `birmano` | my | 12 | 12 | 0 | 18 | `personal` | 0 | Su Myo |
| `mongol` | mn | 12 | 12 | 0 | 16 | `patronymicFirst` | 0 | Pureviin Bolormaa |
| `persa` | fa | 12 | 12 | 0 | 18 | `single` | 0 | Fatemeh Abbasi |
| `turco` | tr | 13 | 13 | 6 | 18 | `single` | 0 | Elif Aslan |
| `hebreo` | he | 12 | 12 | 7 | 18 | `single` | 0 | Maya Shapiro |
| `centroasiatico` | uz | 12 | 12 | 0 | 18 | `single` | 0 | Farida Usmonova |
| `hindi` | hi | 16 | 15 | 0 | 23 | `single` | 0 | Pooja Chandra |
| `tamil` | ta | 13 | 13 | 0 | 18 | `patronymic` | 0 | Anitha Chandran |
| `bengali` | bn | 12 | 12 | 0 | 18 | `single` | 0 | Ananya Roy |
| `pakistani` | ur | 13 | 13 | 0 | 18 | `single` | 0 | Zara Abbas |
| `bangladesi` | bn | 12 | 12 | 0 | 18 | `single` | 0 | Samira Mahmud |
| `cingales` | si | 12 | 12 | 0 | 16 | `single` | 0 | Nisansala Dissanayake |
| `nepali` | ne | 12 | 12 | 0 | 18 | `single` | 0 | Gita Lama |
| `magrebi` | ar | 13 | 13 | 0 | 18 | `single` | 0 | Aïcha El Mansouri |
| `yoruba` | yo | 12 | 12 | 0 | 18 | `single` | 0 | Omolara Adekunle |
| `akan` | ak | 12 | 12 | 0 | 18 | `single` | 0 | Ama Osei |
| `sahel` | fr | 12 | 12 | 0 | 18 | `single` | 0 | Ndeye Faye |
| `hausa` | ha | 12 | 12 | 0 | 18 | `patronymic` | 0 | Safiya Aliyu |
| `suajili` | sw | 12 | 12 | 0 | 18 | `single` | 0 | Amani Juma |
| `kikuyu` | ki | 12 | 12 | 0 | 18 | `single` | 0 | Esther Njoroge |
| `somali` | so | 12 | 12 | 0 | 18 | `lineage` | 0 | Hawo Ismaaciil Warsame |
| `amharico` | am | 12 | 12 | 0 | 18 | `patronymic` | 0 | Tigist Assefa |
| `congo` | fr | 12 | 12 | 0 | 18 | `single` | 0 | Martine Nkosi |
| `grandesLagos` | rw | 12 | 12 | 0 | 16 | `personal` | 0 | Grâce Niyonzima |
| `nguni` | zu | 12 | 12 | 0 | 18 | `single` | 0 | Ayanda Mokoena |
| `shona` | sn | 12 | 12 | 0 | 16 | `single` | 0 | Rudo Dube |
| `malgache` | mg | 12 | 12 | 0 | 16 | `single` | 0 | Voahangy Rasoanaivo |
| `polinesio` | sm | 12 | 12 | 0 | 16 | `single` | 0 | Luisa Leota |

## Empresas

La creación parte del identificador económico y de la sede ya elegida. El origen orienta el idioma y determina las formas jurídicas admitidas. La localidad puede inspirar una variante de la marca. Se conservan por separado `id`, `name`, `mark`, `originNationId` y `legalName`. La participación pública y el control efectivo siguen calculándose con las reglas de [Empresas](empresas.md).

### Composición y mercados

Cada familia aporta descriptores locales e internacionales, raíces y una expresión de actividad para construcciones como «Grupo … de …». Comparte con otras familias un campo de palabras evocadoras, prefijos y terminaciones. Las fusiones resuelven letras iguales en la frontera, suavizan choques vocálicos y pueden intercalar una vocal entre grupos de consonantes. Se rechazan algunas secuencias de pronunciación difícil.

| Estilo | Preferencias |
| --- | --- |
| Clásico | Un apellido, dos socios o un descriptor con apellido cuando la convención familiar lo permite |
| Tradicional | Grupo, consorcio u otra forma colectiva, con marca evocadora o local |
| Moderno | Marca breve, descriptor sectorial o término comercial internacional |
| Vanguardista | Palabra compuesta a partir de raíces y morfemas, sola o con un descriptor |

Las extensiones corta, media y larga orientan la composición. La edad puede favorecer un estilo cuando el llamante conoce la antigüedad. La actividad influye en el estilo y en el léxico. El control público permite algunas fórmulas institucionales españolas. Las cooperativas admiten un patrón propio. El modelo económico actual aporta la sede, la actividad y el control. Las opciones de antigüedad y cooperativa quedan disponibles para contextos que las conozcan.

El español usa reglas propias. Hay raíces de mercado adicionales para alemán, francés, italiano, portugués, turco, japonés, chino, coreano, inglés, neerlandés, árabe, hindi, ruso, sueco, polaco, finés, indonesio y vietnamita. Diez de esos mercados disponen además de descriptores sectoriales propios. Los demás combinan vocabulario de origen con descriptores internacionales. Cuando falta un mercado específico se recurre a apellidos compatibles o fusiones de la actividad. El código de origen elige el perfil principal salvo en los mercados multilingües de Suiza, Bélgica, Canadá, Singapur, Malasia e India.

La ayuda del distintivo usa la denominación jurídica disponible. El monograma toma hasta tres iniciales significativas de la marca, omitiendo partículas frecuentes. Los monogramas pueden coincidir. El mapa mantiene el maletín blanco sobre fondo morado exclusivamente para las destacadas.

### Ejemplos internacionales

Se fija la misma actividad (`semiconductores`), la localidad Madrid, la semilla 42, el identificador `empresa`, el estilo moderno y la longitud media. Solo cambia el origen. Cada llamada usa un registro vacío. Un guion indica que el motor omite la forma jurídica. Esta prueba se ejecuta fuera de la economía de la campaña.

| Origen | Marca | Monograma | Denominación jurídica |
| --- | --- | --- | --- |
| España (724) | Cauce Chips | CC | Cauce Chips, S.A. |
| Alemania (276) | Lindenhof Technik | LT | Lindenhof Technik GmbH |
| Francia (250) | Beaumont Chips | BC | Beaumont Chips SA |
| Italia (380) | Monteluce Sistemi | MS | — |
| Portugal (620) | Atlântico Semiconductor | AS | Atlântico Semiconductor, S.A. |
| Reino Unido (826) | Clearview Semiconductor | CS | Clearview Semiconductor Ltd |
| Estados Unidos (840) | Westbridge Chips | WC | Westbridge Chips, LLC |
| Japón (392) | Hikari Chips | HC | — |
| China (156) | Huaxin Keji | HK | — |
| Corea del Sur (410) | Mirae Tech | MT | — |
| Turquía (792) | Doğa Teknoloji | DT | — |
| Brasil (076) | Monteluz Sistemas | MS | — |
| Canadá (124) | Fontaine Technologies | FT | — |
| Suecia (752) | Sundberg Teknik | ST | — |
| Malasia (458) | Silara Chips | SC | — |

### Correspondencia con las actividades

Las 58 familias son agrupaciones de vocabulario. La fuente de actividades sigue siendo [economy/activities.ts](../src/game/economy/activities.ts). La [tabla de asignación](../src/game/naming/data/companies/families.ts) cubre los 112 identificadores una sola vez. Las reglas actuales excluyen `administracion-publica` de la promoción, de modo que 111 actividades tienen acceso potencial sujeto a sus condiciones.

| Familia | Campo | Identificadores en Mandate |
| --- | --- | --- |
| `agricultura` | `agro` | `trigo`, `maiz`, `arroz`, `otros-cereales`, `tuberculos`, `legumbres`, `hortalizas`, `frutas`, `citricos`, `aceitunas`, `uvas`, `cultivos-industriales`, `otros-primarios` |
| `ganaderia` | `agro` | `vacuno-carne`, `porcino`, `ovino-caprino`, `avicultura`, `leche` |
| `pesca` | `agro` | `pesca`, `acuicultura` |
| `forestal` | `agro` | `forestal` |
| `mineria` | `industry` | `minerales-metalicos`, `minerales-no-metalicos`, `extraccion-carbon` |
| `siderurgia` | `industry` | `siderurgia` |
| `metalurgia` | `industry` | `metales-no-ferrosos` |
| `automocion` | `industry` | `automocion` |
| `ferroviaria` | `industry` | `equipo-ferroviario` |
| `naval` | `industry` | `naval` |
| `maquinaria` | `industry` | `maquinaria`, `maquinaria-agricola` |
| `textil` | `fashion` | `textil` |
| `calzado` | `fashion` | `calzado` |
| `alimentacion` | `food` | `alimentacion` |
| `bebidas` | `food` | `bebidas` |
| `madera` | `industry` | `madera`, `muebles` |
| `papel` | `industry` | `papel` |
| `quimica` | `industry` | `quimica`, `fertilizantes`, `plasticos` |
| `materiales` | `industry` | `cemento`, `ceramica`, `vidrio` |
| `manufacturas` | `industry` | `electrodomesticos`, `otros-manufacturados` |
| `electronica` | `tech` | `electronica` |
| `defensa` | `industry` | `industria-defensa`, `tecnologia-defensa` |
| `ia` | `tech` | `ia` |
| `robotica` | `tech` | `robotica-automatizacion` |
| `chips` | `tech` | `semiconductores` |
| `cuantica` | `tech` | `computacion-cuantica` |
| `aeroespacial` | `tech` | `aeronaves-avanzadas`, `espacio-satelites` |
| `biotecnologia` | `health` | `biotecnologia` |
| `farmacia` | `health` | `farmacia-avanzada` |
| `salud` | `health` | `tecnologia-medica`, `servicios-sanitarios` |
| `telecom` | `tech` | `equipos-telecom`, `operadores-telecom` |
| `seguridad` | `tech` | `ciberseguridad` |
| `software` | `tech` | `software` |
| `baterias` | `energy` | `baterias` |
| `avanzados` | `tech` | `materiales-avanzados` |
| `ciencia` | `education` | `investigacion-cientifica` |
| `comercio` | `trade` | `minorista`, `comercio-digital` |
| `distribucion` | `trade` | `mayorista` |
| `turismo` | `travel` | `servicios-turisticos` |
| `alojamiento` | `travel` | `alojamiento` |
| `restauracion` | `food` | `restauracion` |
| `banca` | `finance` | `banca` |
| `seguros` | `finance` | `seguros` |
| `finanzas` | `finance` | `finanzas` |
| `inmobiliarias` | `construction` | `inmobiliarias` |
| `profesionales` | `services` | `juridicos`, `consultoria`, `apoyo-administrativo` |
| `transporte` | `transport` | `transporte-carretera`, `transporte-ferroviario`, `transporte-aereo`, `transporte-maritimo` |
| `logistica` | `transport` | `logistica` |
| `medios` | `culture` | `medios-publicidad` |
| `cultura` | `culture` | `cine-musica`, `ocio-deporte` |
| `juegos` | `culture` | `videojuegos` |
| `educacion` | `education` | `servicios-educativos` |
| `servicios` | `services` | `otros-servicios`, `administracion-publica` |
| `petroquimica` | `energy` | `petroleo`, `gas-natural`, `refino` |
| `energia` | `energy` | `termica-carbon`, `termica-gas`, `termica-petroleo`, `nuclear`, `distribucion-energia` |
| `renovables` | `energy` | `solar`, `eolica`, `hidroelectrica`, `geotermica`, `biomasa`, `hidrogeno` |
| `construccion` | `construction` | `construccion-residencial`, `construccion-comercial`, `construccion-industrial` |
| `infraestructuras` | `construction` | `obras-viarias`, `obras-ferroviarias`, `obras-hidraulicas`, `otras-obras` |

### Formas jurídicas

El motor solo usa las formas incluidas en [legalForms.ts](../src/game/naming/data/legalForms.ts). Si recibe una forma ajena al conjunto, escoge una permitida cuando existe. La información es orientativa para la ambientación de la campaña. Se omite la denominación jurídica si falta una regla local. El sufijo no concede competencias, no cambia la propiedad ni simula la constitución registral de la sociedad.

| Origen | Subconjunto utilizado | Referencia para la denominación |
| --- | --- | --- |
| España | S.A., S.L. y S. Coop. para cooperativas. En banca y seguros se limita la selección societaria ordinaria a S.A. | [Ley de Sociedades de Capital, art. 6](https://www.boe.es/buscar/doc.php?id=BOE-A-2010-10544), [Cooperativas](https://www.boe.es/buscar/act.php?id=BOE-A-1999-15681), [entidades de crédito](https://www.boe.es/buscar/act.php?id=BOE-A-2015-1455) y [seguros](https://www.boe.es/buscar/act.php?id=BOE-A-2015-7897) |
| Alemania | GmbH, AG | [IHK Wiesbaden](https://www.ihk.de/wiesbaden/recht/rechtsberatung/rechtsform-firmenname/firmenname-1255632) |
| Francia | SA, SAS, SARL | [Service Public Entreprendre](https://entreprendre.service-public.gouv.fr/vosdroits/F37414) |
| Reino Unido | Ltd, PLC | [Companies House](https://www.gov.uk/government/publications/incorporation-and-names/incorporation-and-names) |
| Estados Unidos | Inc., LLC | [Delaware, sociedades](https://www.delcode.delaware.gov/title8/c001/sc01/) y [LLC](https://delcode.delaware.gov/title6/c018/sc01/). Referencia estatal ilustrativa, con posibles diferencias entre jurisdicciones |
| Portugal | S.A., Lda. | [Instituto dos Registos e do Notariado](https://registo.justica.gov.pt/Empresas/Regras-de-composicao-do-nome-da-empresa) |

## Validación y coincidencias

La clave de comparación elimina terminaciones jurídicas conocidas, aplica normalización Unicode NFKD y minúsculas, y omite signos de puntuación, separadores y marcas diacríticas. Por ejemplo, «Árbol-Azul, S.L.» y «ARBOL AZUL» comparten clave. El nombre visible se guarda intacto. Este criterio conservador puede agrupar grafías legítimamente distintas.

- **Personas.** La fábrica reserva los contactos que recibe y los nombres de las dos referencias históricas de jefaturas. Al iniciar el escenario incluye los líderes de partido. Los datos fijos del escenario tienen prioridad. Los homónimos válidos siguen siendo personas distintas.
- **Empresas.** Se reservan las marcas y denominaciones guardadas, incluidas las cerradas, el catálogo inicial, los contactos, las organizaciones y los nombres, siglas y dirigentes de partidos. Las altas en otra región usan el mismo registro nacional.
- **Filtros.** Se descartan valores vacíos, caracteres o secuencias no admitidos, palabras repetidas en marcas, sufijos duplicados, coincidencias conocidas y términos sensibles. El límite es de 60 caracteres para las personas y 44 para las marcas sin forma jurídica. Las exclusiones son locales y revisables.
- **Límite.** Cada solicitud admite hasta 24 intentos deterministas. Una persona puede conservar un homónimo válido al agotar las alternativas. Una solicitud sin candidatos válidos devuelve `undefined`. La fábrica de personajes detecta un repertorio inutilizable como error de datos. Para una empresa, la promoción se interrumpe antes de tocar los activos, la caja o la deuda. Un identificador económico desconocido tampoco produce una marca.

## Determinismo y persistencia

`civic.seed` conserva la semilla de campaña. Si el escenario no la aporta, al crear una campaña se obtiene una semilla de 32 bits con `crypto.getRandomValues`. Los nombres se sortean con las funciones de Mandate `hashSeed` y `randomDraw`, extraídas sin cambiar sus algoritmos. Los módulos anteriores mantienen sus exportaciones.

Cada extracción combina la semilla y una clave de la forma `naming/contexto/id/intento/pieza`. Las claves distinguen persona o empresa, repertorio o mercado, tipo de pieza y reintento. Los sorteos de ideología, competencia y relaciones siguen usando sus claves de siempre. No se consume una secuencia global. La misma entrada, versión de diccionarios y reserva de nombres produce el mismo resultado. Una ampliación del repertorio puede afectar a las altas futuras.

Las personas generadas conservan `name` y, cuando existen, los componentes de `nameParts` con perfil, nombre de pila, apellidos, perfil familiar diferenciado y patronímico. El nombre de escenario puede carecer de esos componentes. Los campos nuevos de los guardados son opcionales. Se leen también las etiquetas anteriores de actividad y localidad. La compatibilidad cívica evita asignar componentes nuevos a un nombre previo. Se conserva el formato de guardado de Mandate y las referencias históricas por identificador. Los cambios de dirección, cargo, control y situación empresarial mantienen los nombres y los monogramas.

## Pruebas y resultados

Las comprobaciones de tipos y compilación pasaron. La suite completa ejecutó **162 pruebas, 162 correctas, ninguna fallida, omitida o cancelada** en 108,66 s. La compilación de producción con Vite transformó 1.844 módulos en 13,12 s. Permanecen dos avisos de Vite sobre `__dirname` en la configuración ante un futuro cambio de cargador y el tamaño del paquete principal (1.040,34 kB minificado, 358,73 kB con gzip).

Comandos utilizados desde la raíz en PowerShell, con las dependencias del proyecto ya instaladas.

```powershell
npm.cmd run lint
npm.cmd run build -- --outDir tmp/fase61-build
node --import tsx --test (rg --files src -g '*.test.ts')
node --import tsx --test src/game/naming/sampling.test.ts
```

- [Pruebas del motor](../src/game/naming/naming.test.ts). Cubren todos los perfiles, las formas gramaticales, la mezcla explícita, los apellidos heredados, los repertorios ausentes, la fusión de morfemas, los monogramas, las formas jurídicas, los reintentos y el agotamiento. Incluyen 112 actividades por cuatro estilos y un caso empresarial por entrada del atlas. Se bloquean `fetch`, `Date.now` y `Math.random` durante una prueba de generación.
- [Pruebas de campaña](../src/game/naming/campaign.test.ts). Verifican los códigos del atlas, la familia, las identidades de escenario, las 15 empresas iniciales, los relevos, la ausencia de cambios en atributos al forzar una colisión, la persistencia, la navegación y los dos modos de avance. Una prueba simula un guardado anterior sin los campos opcionales, con una empresa cerrada de nombre genérico.
- [Pruebas del ciclo empresarial](../src/game/enterprises/enterprises.test.ts). Una copia controlada incluye una empresa cerrada con el nombre candidato en mayúsculas y otra forma jurídica. La nueva marca cambia, el identificador de dirección permanece y la histórica conserva su denominación.

### Pruebas masivas

El [muestreo](../src/game/naming/sampling.test.ts) trabaja fuera de una partida con semilla **61027** e identificadores `sample-0` a `sample-9999`. Recorre cíclicamente los 65 perfiles y alterna género. Las empresas rotan por las 112 actividades en saltos de 31, cuatro estilos y 23 posiciones de origen con 20 países distintos. España ocupa cuatro posiciones y usa Zaragoza como localidad. Se pide el contexto cooperativo cada 29 índices y el de control público cada 13 cuando no coincide con el anterior. Esta distribución busca variedad y presión sobre los repertorios, sin pretensiones demográficas ni económicas.

Primero se genera cada serie sin registro, manteniendo los filtros de validez. Se repite después con los mismos contextos y un registro vacío por tipo que acumula las altas. Las repeticiones son el tamaño de la muestra menos sus claves distintas. Las colisiones cuentan **intentos** contra el registro, incluidos los reintentos de una misma alta. Los descartes por invalidez y las colisiones se miden en la segunda pasada.

| Métrica | Personas | Empresas |
| --- | ---: | ---: |
| Resultados por pasada | 10.000 | 10.000 |
| Claves distintas antes del registro | 8.747 | 7.623 |
| Repeticiones antes del registro | 1.253 | 2.377 |
| Repeticiones tras aplicarlo | 0 | 0 |
| Intentos descartados por invalidez | 66 | 656 |
| Intentos con colisión | 1.840 | 9.602 |
| Solicitudes que agotaron los 24 intentos | 0 | 0 |
| Resultados finales rechazados por el validador | 0 | 0 |
| Longitud mínima, media y máxima | 5 / 14,15 / 35 | 3 / 15,71 / 44 |
| Tiempo registrado de la segunda pasada aislada | 119 ms | 327 ms |

La medición con `performance.now()` abarca la generación de las 10.000 respuestas registradas de cada tipo. Se excluyen el arranque, la pasada previa y la comprobación final de la muestra. Los tiempos dependen del equipo y de la carga. No se midió el impacto aislado sobre los fotogramas ni una diferencia de velocidad entre versiones completas del juego.

**Distribución personal.** Un apellido 7.077, patronímico posterior 769, apellido delante 770, dos componentes personales 461, doble apellido 308, orden portugués 308, patronímico delante 154 y linaje 153. La primera categoría incluye el perfil ruso con patronímico intermedio.

**Distribución empresarial.** Grupo 3.163, internacional 2.442, sector 2.148, fusión 1.180, fundadores 288, evocación 229, apellido 228, sede 146, geográfica 102, cooperativa 53 y pública 21. Estos dos últimos recuentos describen patrones visibles. Una marca breve también puede pertenecer a una empresa pública o cooperativa.

**Primeros doce resultados de cada serie registrada**, en orden y sin selección editorial.

| Índice | Persona | Empresa |
| --- | --- | --- |
| 0 | Andrés Aranda Peña | Cooperativa Beltrán |
| 1 | Georgia Kensington | Tissella |
| 2 | Jürgen Müller | Groupe Montfleury Industrie |
| 3 | Solène Perrin | Petria Energia |
| 4 | Marco Bianchi | Grupo Rocha Agro |
| 5 | Johanne Berg | Oakridge Group |
| 6 | Haruto Fujii | Kingsford Advisors |
| 7 | Karima Karam | Domor |
| 8 | Duarte Vieira Correia | Zhu Gongye |
| 9 | Gabriela Cortés Cabrera | Daeun Group |
| 10 | Caio Silva Ramos | Ege Medya Grubu |
| 11 | Sofie Mulder | Verdera Agro |

Las muestras muestran diversidad de orden y grafía, y también los límites del modelo. «Haruto Fujii» usa el orden de presentación internacional. «Karima Karam» comparte sonidos entre nombre y apellido. «Domor» funciona como marca breve, aunque por sí sola ofrece poca información sobre la actividad. Las fusiones y los descriptores de exportación merecen revisión lingüística local. Superar los filtros automáticos no garantiza naturalidad en todos los idiomas.

### Comprobación en partida

Se creó una partida española ordinaria con semilla **42** y se avanzaron 396 días desde el 1 de enero de 2027. Se comparó con trece avances mensuales acelerados y una recarga al noveno mes. A 1 de febrero de 2028 coincidieron identificadores, nombres, componentes, afiliaciones y relaciones familiares verificadas, así como las identidades empresariales. Las dos altas surgieron por las reglas normales de crecimiento.

| Empresa | Actividad | Monograma | Dirección |
| --- | --- | --- | --- |
| Aseguradora Solana, S.A. | Seguros | AS | Nadia Bensalem |
| Cima Nanotech, S.L. | Materiales avanzados | CN | Esther Echeverría Uriarte |

En el navegador se cargó un guardado de ese recorrido en una instancia local de la compilación. **Continuar** abrió la partida con las 15 empresas iniciales y las dos nuevas. Se siguieron los enlaces de la crónica y la bandeja privada a las fichas y a las directoras. En Cima Nanotech se comprobó el distintivo CN y su ayuda con nombre jurídico, control y localidad. Tras recargar, las dos directoras seguían vinculadas en **Sociedad → Personalidades**. La prueba automatizada comprobó además la prioridad alta de las noticias, sus destinos y que la nacionalización y posterior privatización de una nueva empresa preservasen las identidades.

- **Iniciativa autónoma.** La empresa llega a destacar por el proceso económico vigente. La denominación se asigna al final de la selección.
- **Repercusión y comprensibilidad.** Una noticia prioritaria y un mensaje enlazan a la misma empresa. El jugador puede identificar al responsable y consultar la actividad. Queda por valorar la visibilidad de los avisos en bandejas saturadas.
- **Memoria.** Los identificadores y nombres se conservan al cambiar el control y en el historial tras el cierre. La memoria electoral colectiva sigue pendiente de su propio diseño.

## Fuentes y condiciones de uso

Los recursos que consulta la partida residen en el repositorio. La investigación sirvió para contrastar grafías, partículas, órdenes de presentación y formas societarias. La selección de palabras adicionales, los pesos, las raíces de marca, las asociaciones sectoriales y los ejemplos combinados son **material de simulación**. No se importaron directorios personales, censos completos, registros mercantiles ni listados de personajes públicos como generador.

| Fuente | Uso y alcance |
| --- | --- |
| Nomenclátor y catálogo anterior de Mandate | Material proporcionado para esta integración. Se adaptaron las selecciones descritas en [Procedencia](#procedencia-y-alcance). No se identificó en el adjunto una licencia general separada de redistribución. Conviene aclarar esa procedencia para una eventual distribución independiente del material original. |
| [Instituto Nacional de Estadística, apellidos y nombres más frecuentes](https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736177009&idp=1254735572981) | Contraste del repertorio español con nombres de residentes y recién nacidos. Selección adaptada para el juego. El [aviso legal del INE](https://www.ine.es/aviso_legal/) indica CC BY 4.0 para su información estadística salvo condición específica. |
| [IBGE, nombres de Brasil](https://educa.ibge.gov.br/criancas/brasil/2848-nosso-povo/23062-quais-sao-os-nomes-do-brasil.html) | Referencia cualitativa de nombres y apellidos del censo de 2022. El repertorio brasileño es una selección de juego sin frecuencias importadas. |
| [W3C, nombres personales en el mundo](https://www.w3.org/International/questions/qa-personal-names.en) y [Unicode CLDR, nombres personales](https://www.unicode.org/reports/tr35/tr35-personNames.html) | Referencias de diseño sobre orden, pluralidad de componentes y presentación. No se integraron bibliotecas o tablas de CLDR. |
| [Islandia, convenciones de nombres](https://island.is/en/name-giving/icelandic-naming-convention-surnames) y [guía del Gobierno británico sobre Rusia](https://www.gov.uk/guidance/living-in-russia) | Contraste de patronímicos y variantes. El motor usa pares revisables y órdenes predefinidos. |
| HM Passport Office sobre [Pakistán](https://www.gov.uk/government/publications/pakistan-knowledge-base-profile/pakistan-knowledge-base-profile), [Etiopía](https://www.gov.uk/government/publications/ethiopia-knowledge-base-profile/ethiopia-knowledge-base-profile) y [Malasia](https://www.gov.uk/government/publications/malaysia-knowledge-base-profile/malaysia-knowledge-base-profile) | Contraste de formas de filiación y usos diversos del apellido. Las simplificaciones del juego no sirven para interpretar documentación personal real. |
| [Referencias societarias](#formas-jurídicas) | Consulta de formas habituales. Los textos legales y los directorios de sociedades quedan fuera del motor. El nombre generado puede coincidir con una marca real. |

## Ampliación y límites

**Añadir un perfil cultural**

1. Elegir un identificador estable en uno de los módulos de `data/people/`. Registrar con `vocabulary` el idioma, las unidades de nombre, las unidades familiares o personales y la convención. Conservar como una sola entrada cada expresión compuesta. Solo añadir variantes neutras fundamentadas.
2. Si se abre otro archivo, incorporar su objeto en `profiles.ts`. Relacionar el perfil con las claves del atlas en `data/countries.ts`. Usar pesos positivos y documentar su carácter real o sintético. Reutilizar un orden existente cuando exprese la convención.
3. Probar las grafías, el orden, la transmisión entre familiares si procede y la salida con un repertorio pequeño. Comprobar el inventario, las exclusiones y la muestra masiva. Documentar la fuente, condiciones de uso y limitaciones.

**Añadir una familia empresarial**

1. Partir de la actividad existente en `economy/activities.ts`. Si encaja en una familia, añadir allí el identificador una sola vez. Si requiere otra familia, definir su campo, descriptores locales e internacionales, raíces y expresión de actividad en `data/companies/families.ts`.
2. Reutilizar los campos de `lexicon.ts` y los mercados de `markets.ts`. Un campo nuevo exige revisar también los descriptores de los idiomas que los ofrecen. Añadir una forma a `legalForms.ts` solo con una referencia adecuada de su jurisdicción.
3. Probar las cuatro variantes de estilo, la pronunciación, la colisión con una marca histórica, el monograma y la permanencia tras guardar. Actualizar los recuentos y ejemplos de esta guía cuando cambien los datos.

**Límites actuales**

- Las entradas del atlas tienen resolución lingüística desigual. Algunas regiones del Pacífico, Asia central y África, por ejemplo, comparten aproximaciones amplias. Los nombres latinos o romanizados prescinden de la escritura original cuando difiere. El juego cubre convenciones representativas, sin reproducir toda la diversidad interna de un país.
- Los repertorios pequeños pueden agotarse en poblaciones de un único perfil. La prueba equilibrada no garantiza unicidad en cualquier distribución. El filtro de términos sensibles y marcas conocidas es parcial y puede admitir parecidos fortuitos o descartar nombres válidos.
- En la importación de las jefaturas históricas se mantiene la agrupación preexistente por etiqueta de catálogo para cargos compartidos y la construcción de sus identificadores históricos. Los nuevos actores procedurales reciben su identificador antes del nombre. Las partidas antiguas conservan los campos de los que ya disponían, sin reconstrucción genealógica.
- Desde la Fase 7 el motor también genera empresas extranjeras cuando evalúan una oportunidad, su dirección y personalidades que se instalan en el país. El origen se elige antes del nombre y la residencia se registra por separado. Los nuevos tipos de organización y las localidades necesitarán convenciones propias. Los sindicatos mantienen su denominación actual y sus representantes usan el motor personal.
- El [roadmap](roadmap.md#propuestas-empresariales-posteriores-a-la-fase-6) distingue el alcance implementado de turismo, inversión extranjera y destacadas de las ampliaciones de financiación e insolvencia. La [Fase 7.1](fase-7.1.md) conserva las identidades al retirarse una personalidad o perder relevancia una empresa y resuelve [B y C](roadmap.md#deuda-técnica). Sigue pendiente el [rediseño visual](roadmap.md#futuras-ampliaciones).

## Archivos de la fase

Las rutas de juego parten de [src/game/](../src/game/). El [directorio del motor](../src/game/naming/) incluye los datos y las pruebas.

| Cambio | Archivos |
| --- | --- |
| Nuevos · sorteos y motor | `random.ts`, `naming/types.ts`, `naming/random.ts`, `naming/profiles.ts`, `naming/people.ts`, `naming/companies.ts`, `naming/validation.ts` |
| Nuevos · datos personales y nacionales | `naming/data/countries.ts`, `naming/data/people/vocabulary.ts`, `original.ts`, `europe.ts`, `asia.ts` y `africa.ts` en la misma carpeta de personas |
| Nuevos · datos de empresa | `naming/data/legalForms.ts`, `naming/data/companies/families.ts`, `lexicon.ts` y `markets.ts` en la misma carpeta de empresas |
| Nuevos · pruebas | `naming/naming.test.ts`, `naming/campaign.test.ts`, `naming/sampling.test.ts` |
| Modificados · personas y simulación | `characters.ts`, `types.ts`, `personnel.ts`, `politics.ts`, `foreignLeaders.ts`, `constitution/profiles.ts` y `civicMigration.ts` |
| Modificados · empresas y ficha | `enterprises/initialize.ts`, `enterprises/lifecycle.ts`, `enterprises/queries.ts`, `enterprises/types.ts`, `enterprises/enterprises.test.ts` y [src/components/EnterprisePanels.tsx](../src/components/EnterprisePanels.tsx) |
| Documentación nueva | `docs/generacion-de-identidades.md` |
| Documentación actualizada | [AGENTS.md](../AGENTS.md), [README](../README.md), [Arquitectura](arquitectura.md), [Simulación](simulacion.md), [Presidencia y sociedad](presidencia-y-sociedad.md), [Empresas](empresas.md), [Interfaz](interfaz.md), [Decisiones D-101 a D-105](decisiones.md#aprobada) y [Roadmap](roadmap.md) |
