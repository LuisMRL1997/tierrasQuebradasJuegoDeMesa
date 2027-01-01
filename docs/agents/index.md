# Guías para agentes

Leer solo las áreas aplicables, además de [AGENTS.md](../../AGENTS.md). Cada guía conserva las rutas del mapa original. Si una tarea cruza áreas, consultar todas las guías pertinentes.

## Mapa de cambios

| Área | Guía |
| --- | --- |
| Motor, combate y progresión | [combate-progresion.md](combate-progresion.md) |
| Campaña, exploración y guardados | [campana-guardados.md](campana-guardados.md) |
| Interfaz y presentación | [interfaz.md](interfaz.md) |
| Gráficos 3D y audio | [graficos-audio.md](graficos-audio.md) |
| Multijugador, cuentas y servidor | [multijugador.md](multijugador.md) |
| Herramientas de desarrollo y CI | [herramientas.md](herramientas.md) |

## Documentación de referencia

| Documento | Cuándo consultarlo |
| --- | --- |
| [AGENTS.md](../../AGENTS.md) | Reglas de trabajo, acceso al mapa, límites, guardado y trabajo pendiente. |
| [docs/architecture.md](../architecture.md) | Arquitectura vigente tras la fase 10.4, composición de la sesión y módulos por responsabilidad. |
| [docs/dev-productivity.md](../dev-productivity.md) | Escenarios de desarrollo aislados, validación de contenido, diagnóstico, tiempos y auditoría de recursos. |
| [docs/testing.md](../testing.md) | Comandos, suites, requisitos de Playwright, determinismo, persistencia, integración continua y criterios de interfaz. |
| [docs/refactoring-history.md](../refactoring-history.md) | Registro histórico de las fases 2.4–9.5, decisiones, recuentos y huellas de equivalencia. Consultar solo si la tarea necesita ese antecedente. |
| [guia_visual.md](../../guia_visual.md) | Sistema visual, patrones de interfaz y criterios de presentación. |
| [docs/characters-3d.md](../characters-3d.md) | Forja 3D independiente, ficha JSON, catálogo modular y regeneración de humanoides. |
| [docs/exploration.md](../exploration.md) | Exploración libre, NPC, diálogos, conexiones, encuentros y combate sobre el mismo escenario. |
| [docs/creatures-3d.md](../creatures-3d.md) | Forja de cuadrúpedos, ficha JSON, rig compartido, piezas y efectos elementales. |
| [docs/scenarios-3d.md](../scenarios-3d.md) | Escenarios 3D modulares, formato JSON de mapas, editor, prefabs, validador, guía para crear mapas y exploración. |
| [docs/monsters-3d.md](../monsters-3d.md) | Monstruos, construcciones, jefes y arquetipos: fichas, piezas, rigs y cobertura. |
| [docs/animations-3d.md](../animations-3d.md) | Biblioteca de animaciones 3D, laboratorio, sincronización y extensión de anatomías. |
| [docs/vfx-3d.md](../vfx-3d.md) | Efectos visuales 3D: componentes, configuración, laboratorio, cobertura y limitaciones. |
| [docs/audio.md](../audio.md) | Sistema de audio, catálogo, cómo añadir sonidos y pistas, procedencia y límites. |
| [docs/music-direction.md](../music-direction.md) | Identidad musical y referencias estéticas por clase. |
| [docs/combat-3d.md](../combat-3d.md) | Combate en 3D, proyección de unidades y reproducción. |
| [docs/unificacion-3d.md](../unificacion-3d.md) | Presentación exclusivamente 3D: cambios, legacy conservado, pruebas y limitaciones. |
| [docs/multiplayer-design.md](../multiplayer-design.md) | Plan de multijugador online y trabajo pendiente de interfaz, persistencia y despliegue. |
| [docs/command-session-api.md](../command-session-api.md) | Contrato headless del motor (10.1). |
| [docs/room-service-api.md](../room-service-api.md) | Contrato de salas, permisos y secuencias en memoria (10.2). |
| [docs/multiplayer-server-api.md](../multiplayer-server-api.md) | Servidor local HTTP/SSE, identidad y límites (10.3). |
| [docs/multiplayer-security.md](../multiplayer-security.md) | Perfiles de red, clave de alta privada, confianza del proxy, límites y requisitos previo al despliegue (10.6A). |
| [docs/multiplayer-railway.md](../multiplayer-railway.md) | Railway desde main, releases manuales, frontera aislada y smoke remoto. |
| [docs/multiplayer-deployment.md](../multiplayer-deployment.md) | Perfil Render Free, lease de escritor, migraciones y verificación remota (10.6C). |
| [docs/multiplayer-operations.md](../multiplayer-operations.md) | Preflight, liveness/readiness, logs privados, métricas agregadas y cierre controlado (10.6B). |
| [docs/multiplayer-client.md](../multiplayer-client.md) | Cliente web 10.4, prueba cooperativa privada y límites. |
| [docs/multiplayer-persistence.md](../multiplayer-persistence.md) | Recuperación privada de motor y salas (10.5A/B), commit transaccional (10.5C) y trabajo pendiente. |
| [docs/supabase-profiles.md](../supabase-profiles.md) | Cuentas, perfiles, resultados del test y nombres comunitarios con Supabase (10.7A). |
| [docs/classes/arcanista-progression.md](../classes/arcanista-progression.md) | Desbloqueos de habilidades y talentos, ofensiva inicial, recomendaciones y Ráfaga. |
| [docs/classes/arcanista-art.md](../classes/arcanista-art.md) | Dirección artística y terminología visual del Arcanista. |
| [docs/classes/barbaro-art.md](../classes/barbaro-art.md) | Dirección artística, flavor y valores provisionales de Ira y Frenesíes. |
| [docs/classes/teurgo-progression.md](../classes/teurgo-progression.md) | Niveles, apoyos iniciales, recomendaciones, nuevos rangos y migración de Furia del Teurgo. |
| [docs/classes/teurgo-design.md](../classes/teurgo-design.md) | Poder del sacrificio, Forma de ciervo, Consagración, Campo de hierba y reglas del Teurgo. |
| [docs/progression-metadata.md](../progression-metadata.md) | Categorías, niveles, sinergias y recomendaciones de habilidades y talentos. |
| [docs/classes/hechicero-progression.md](../classes/hechicero-progression.md) | Progresión de Éter, rangos y umbrales globales de definitivas y especializaciones. |
| [docs/classes/barbaro-progression.md](../classes/barbaro-progression.md) | Progresión de Aura interna, Frenesíes, talentos y migración de Golpe de Aura. |
| [docs/classes/encantador-progression.md](../classes/encantador-progression.md) | Progresión de Aura externa, artilugios, encantamientos, forja y rangos de talentos. |
| [docs/classes/mistico-progression.md](../classes/mistico-progression.md) | Desbloqueos de talentos del Eco, Vínculo e Imitar de rango único y compatibilidad. |
| [Catalogo.md](../../Catalogo.md) | Catálogo de clases, habilidades y talentos. |

Seguir el recorrido **entrada → módulo que decide → efecto observable**. Si se crea un módulo o cambia su dueño, actualizar la guía correspondiente; no duplicar reglas en las vistas.
