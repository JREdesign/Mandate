# Mandate

<img src="public/mandate-logo.svg" width="340" height="180" alt="Mandate · Power is earned" />

Simulador de nación, política, sociedad y poder. El Gobierno, las instituciones y otros actores transforman el país y su entorno económico y geopolítico.

Las partidas nuevas empiezan en España el **1 de enero de 2027**.

## Desarrollo local

Con Node.js instalado, ejecuta `npm install` y `npm run dev`. El juego estará disponible en [localhost:3000](http://localhost:3000/).

Para reproducir las versiones del [archivo de bloqueo](bun.lock), instala con `bun install --frozen-lockfile`.

Ejecuta `npm run clean` y `npm run build` para regenerar `dist/`. El comando de limpieza funciona en Windows y se limita a ese directorio. `npm run preview` permite comprobar el cliente compilado.

`npm run dev` incorpora Debug en la barra superior de la partida. `npm run build:internal` genera una compilación interna en `tmp/dist-internal/`, que se puede abrir con `npm run preview -- --outDir tmp/dist-internal`. La compilación habitual en `dist/` es pública y excluye las herramientas. [Guía de Debug](docs/debug.md)

## Documentación

[Índice temático completo](docs/README.md).

- [Directrices de desarrollo](AGENTS.md)
- [Handoff de colaboración y continuidad](docs/handoff.md) · metodología con ChatGPT y Codex, estado revisado y contexto para nuevas conversaciones.
- [Visión de Mandate](docs/vision.md) y [principios de diseño](docs/principios-diseno.md)
- [Arquitectura técnica](docs/arquitectura.md) y [modelo de simulación](docs/simulacion.md)
- [Interfaz y navegación](docs/interfaz.md)
- [Herramientas internas de depuración](docs/debug.md)
- [Constitución y fundamentos del Estado](docs/constitucion.md)
- [Registro de decisiones](docs/decisiones.md) y [roadmap](docs/roadmap.md)
- [Atlas y control territorial](docs/mapa.md) y [Presidencia y simulación social](docs/presidencia-y-sociedad.md)
- [Economía territorial, demografía y empleo](docs/economia-territorial.md)
- [Ministerio de Economía](docs/economia.md)
- [Ministerio de Economía](docs/economia.md)
- [Empresas, propiedad e intervención económica](docs/empresas.md)
- [Generación de nombres e identidades](docs/personalidades.md#seccion-generacion-de-identidades)
- [Comercio y economía mundial](docs/comercio-y-economia-mundial.md), [turismo](docs/comercio-y-economia-mundial.md#seccion-turismo) e [inversión extranjera](docs/comercio-y-economia-mundial.md#seccion-inversion-extranjera)
- [Asuntos Exteriores, servicio diplomático y acuerdos internacionales](docs/asuntos-exteriores.md)
- [Acontecimientos](docs/acontecimientos.md) e [indicadores y gráficos](docs/interfaz.md#seccion-indicadores-y-graficos)
- [Informe de la fase 7 y comprobaciones de campaña](docs/fase-7.md)
- [Consolidación, pruebas y resultados de la fase 7.1](docs/fase-7.1.md)
- [Hacienda pública y gestión financiera](docs/hacienda-publica.md) y [pruebas, calibración e informe de la fase 8](docs/fase-8.md)
- [Fase 8.1 · Identidad territorial, fichas nacionales y conservación de históricos](docs/fase-8.1.md)
- [Inteligencia, agentes especiales y poder reservado](docs/inteligencia-y-poder-reservado.md) · diseño aprobado pendiente
- [Poder, corrupción y patrimonio personal](docs/poder-corrupcion-y-patrimonio.md) · patrimonio, mercado y sueldo disponibles
- [Ministerio de Justicia · simulación y funcionamiento](docs/justicia.md) · [Casos judiciales y trayectorias](docs/justicia.md#seccion-justicia-casos) · [Diseño aprobado](docs/justicia.md#seccion-justicia-diseno)
- [Recursos naturales, energía, instalaciones y medio ambiente](docs/recursos-energia-medioambiente.md)
- [Construcción e infraestructuras](docs/construccion-infraestructuras.md)
- [Transporte y modelo ministerial](docs/transporte.md) · [Gestión territorial compartida](docs/mapa.md#seccion-gestion-territorial)
- [Ministerio del Interior · funcionamiento y referencias](docs/interior.md) · [Diseño de seguridad e interlocución bidireccional](docs/interior.md#seccion-interior-diseno)
- [Iniciativa de los actores y demandas](docs/iniciativa-y-demandas.md)

- [Patrimonio personal y diseño de negociación por etapas](docs/patrimonio-y-negociacion.md)
- [Propuestas y negociación universal · Etapa 2](docs/propuestas-y-negociacion.md)
- [Personalidades, fichas y reuniones · Etapa 2B](docs/personalidades.md)

- [Bienestar personal, personalidad y refinamiento de patrimonio](docs/bienestar-personal.md) — diseño aprobado pendiente D-189–195.

## Revisiones de jugabilidad y equilibrio

[Registro de revisiones](docs/revisiones/README.md): observaciones de partidas y cuestiones pendientes por ministerio o sistema, independientes de la hoja de ruta y sin autorización implícita de implementación.
