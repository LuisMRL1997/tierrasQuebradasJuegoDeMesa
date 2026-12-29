# Fase 10.7A — Cuentas, perfiles y resultados del test (Supabase)

**Estado:** preparación desacoplada completada en local. **No se ha verificado todavía la conexión real ni se han aplicado migraciones desde esta entrega.** El juego individual (`localStorage`) y el servidor multijugador Node con identidades invitadas (fases 10.3 y 10.4) siguen funcionando sin necesidad de cuenta ni backend de Supabase.

No se modificaron clases, habilidades, talentos, estadísticas, catálogo de clases, motor de combate, API de comandos ni el generador de nombres actual. No se implementó la fase 10.5 (persistencia transaccional de partidas de combate).

## 1. Arquitectura propuesta

```mermaid
flowchart LR
  subgraph web[Cliente web estático]
    UI[Interfaz futura de cuenta / test / creador]
    SVC[ProfileService · js/accounts/profile-service.mjs]
    ADAPT[Adaptador HTTP · supabase-profile-adapter.mjs]
    RULES[Validación y contratos puros]
    UI --> SVC
    SVC --> ADAPT
    SVC --> RULES
    ADAPT --> RULES
  end

  subgraph supa[Supabase futuro · solo clave publishable]
    AUTH[Supabase Auth]
    API[PostgREST con RLS]
    PRIV[(public.profiles · quiz_results · character_preferences)]
    PUB[(public.community_name_pool → community_character_names)]
    AUTH -->|trigger on_auth_user_created| PRIV
    API --> PRIV
    API --> PUB
  end

  subgraph mp[Servidor multijugador Node existente]
    NODE[server/multiplayer-server.mjs]
    ENGINE[Motor autoritativo ES]
    NODE --> ENGINE
  end

  ADAPT -->|apikey publishable + JWT usuario| AUTH
  ADAPT -->|apikey publishable + JWT usuario| API
  UI -.->|combate autoritativo sigue en Node| NODE
```

Principios:

- **Desacoplamiento total:** todo vive en `js/accounts/` y `supabase/`. Ningún módulo de `js/systems/`, `js/engine/`, `js/ui/`, `js/data/` ni `server/` depende de Supabase.
- **Sin dependencias nuevas de ejecución:** el adaptador usa `fetch` estándar contra Auth (`/auth/v1/*`) y PostgREST (`/rest/v1/*`), sin `@supabase/supabase-js` ni paso de compilación.
- **Degradación segura:** si no hay configuración pública, `ProfileService` arranca en modo `disabled` y devuelve estados vacíos o errores explícitos sin bloquear el juego.
- **Autoridad de combate intacta:** Supabase gestionará identidad y perfil persistente; el servidor Node actual conserva las reglas, validaciones, turnos y azar del multijugador. Los clientes nunca escriben estado autoritativo de combate en Supabase.
- **Separación entre clave pública y secreta:** según la documentación vigente de Supabase, el cliente web solo usa la clave `publishable` (`sb_publishable_...`) enviada en el encabezado `apikey`. El `Authorization: Bearer <jwt>` se reserva para el JWT del usuario autenticado. Las claves `secret` (`sb_secret_...`) y `service_role` se rechazan en `resolveSupabasePublicConfig()`.

## 2. Modelo de datos

Las migraciones están en `supabase/migrations/`:

1. [`20261228000100_profiles_and_quiz.sql`](../supabase/migrations/20261228000100_profiles_and_quiz.sql): esquema interno `private`, `game_classes`, `profiles`, `quiz_results`, `character_preferences`, triggers de mantenimiento, privilegios y políticas RLS.
2. [`20261228000200_community_names.sql`](../supabase/migrations/20261228000200_community_names.sql): tabla aislada `community_character_names`, vista pública segura `community_name_pool`, sincronización exclusiva desde resultados del test autorizados y eliminación inmediata de su aportación al pasar a privado o borrarse.

### `public.game_classes`

Catálogo estable de identificadores de clase compatibles con `js/data/class-catalog.mjs`. **No depende de nombres de presentación** (como *Teurgo* o *Zahorí*), porque pueden cambiar sin afectar datos guardados.

| Columna | Tipo | Detalle |
| --- | --- | --- |
| `id` | `text` PK | Identificador del motor: `aruspice`, `conjurador`, `evocador`, `arcanista`, `barbaro`, `encantador`, `mistico`. |
| `is_active` | `boolean` | Permite retirar clases futuras sin romper resultados históricos. |
| `created_at` | `timestamptz` | Fecha de alta. |

### `public.profiles`

Perfil privado de Tierras Quebradas. No duplica el correo electrónico ni credenciales (permanecen en `auth.users`).

| Columna | Tipo | Detalle |
| --- | --- | --- |
| `id` | `uuid` PK / FK | Referencia a `auth.users(id) on delete cascade`. |
| `display_name` | `text` | Nombre visible (1–40 caracteres, sin caracteres de control). Por defecto `'Expedicionario'`. |
| `created_at` | `timestamptz` | Fecha de creación. |
| `updated_at` | `timestamptz` | Actualizado automáticamente por trigger. |

### `public.quiz_results`

Historial privado de resultados del test de personalidad. No obliga al jugador a utilizar la clase obtenida.

| Columna | Tipo | Detalle |
| --- | --- | --- |
| `id` | `uuid` PK | `gen_random_uuid()`. |
| `user_id` | `uuid` FK | Propietario (`auth.users(id) on delete cascade`). |
| `class_id` | `text` FK | Clase obtenida (`public.game_classes(id)`). |
| `character_name` | `text` | Nombre de personaje obtenido (1–40 caracteres, sin control). |
| `quiz_version` | `text` | Versión del test (p. ej. `'v1'`, 1–32 caracteres). |
| `visibility` | `text` | `'private'` (por defecto) o `'community_name_only'`. |
| `completed_at` | `timestamptz` | Fecha de realización del test. |
| `created_at` | `timestamptz` | Fecha de registro. |
| `updated_at` | `timestamptz` | Fecha de última actualización. |

Índices: `(user_id, completed_at desc, created_at desc)` y `(class_id)`.

### `public.character_preferences`

Preferencias privadas y editables para la creación de personajes, independientes del resultado del test.

| Columna | Tipo | Detalle |
| --- | --- | --- |
| `user_id` | `uuid` PK / FK | Propietario (`auth.users(id) on delete cascade`). |
| `preferred_class_id` | `text` FK nullable | Clase preferida (`public.game_classes(id)`). Puede diferir del test. |
| `preferred_character_name` | `text` nullable | Nombre preferido (1–40 caracteres, sin control). |
| `share_name_consent` | `boolean` | Indicador heredado de consentimiento (`false` por defecto). Guardar `false` retira todos los resultados compartidos; `true` nunca autoriza publicar. La autorización real reside en cada resultado. |
| `share_consent_updated_at` | `timestamptz` nullable | Momento del último cambio de consentimiento (mantenido por trigger). |
| `created_at` | `timestamptz` | Fecha de creación. |
| `updated_at` | `timestamptz` | Actualizado por trigger. |

### `public.community_character_names` y vista `public.community_name_pool`

Separación física entre datos privados y nombres disponibles públicamente para el futuro generador de nombres.

| Columna en tabla base | Tipo | Expuesta a clientes |
| --- | --- | --- |
| `id` | `uuid` PK | Sí |
| `owner_user_id` | `uuid` FK | **No** (sin `SELECT` para `anon` ni `authenticated`). |
| `class_id` | `text` FK | Sí |
| `character_name` | `text` | Sí |
| `source_quiz_result_id` | `uuid` FK unique, no nulo | **No** (elimina la aportación al borrar el resultado). |
| `consent_granted` | `boolean` | **No** (filtrada por política RLS). |
| `consented_at` | `timestamptz` | **No** |
| `updated_at` | `timestamptz` | **No** |

La vista `public.community_name_pool` está creada con `with (security_invoker = true)` y proyecta únicamente `(id, class_id, character_name)`. No expone correos electrónicos, `user_id`, fechas personales ni resultados completos del test.

## 3. Relaciones entre tablas

```mermaid
erDiagram
  "auth.users" ||--|| profiles : "id (cascade)"
  "auth.users" ||--o{ quiz_results : "user_id (cascade)"
  "auth.users" ||--o| character_preferences : "user_id (cascade)"
  "auth.users" ||--o{ community_character_names : "owner_user_id (cascade)"
  game_classes ||--o{ quiz_results : "class_id"
  game_classes ||--o{ character_preferences : "preferred_class_id"
  game_classes ||--o{ community_character_names : "class_id"
  quiz_results ||--o| community_character_names : "source_quiz_result_id (cascade)"
```

## 4. Políticas de acceso (RLS) y privilegios

En todas las tablas del esquema `public`:

- `alter table ... enable row level security;`
- `revoke all on table ... from public, anon, authenticated;` antes de otorgar únicamente los permisos mínimos.
- Todas las políticas de usuario usan `to authenticated` y `(select auth.uid())` para evitar evaluaciones por fila y excluir al rol `anon`.
- Las funciones `security definer` (`private.handle_new_user`, `private.sync_community_name_from_quiz`, `private.withdraw_community_on_preferences`) viven en el esquema no expuesto `private`, fijan `set search_path = ''` y tienen `revoke all ... from public, anon, authenticated`.

Resumen por tabla:

| Objeto | `anon` | `authenticated` | Regla RLS |
| --- | --- | --- | --- |
| `public.game_classes` | `SELECT` | `SELECT` | Lectura libre (`using (true)`). |
| `public.profiles` | Sin acceso | `SELECT`, `UPDATE (display_name)` | Solo fila propia (`(select auth.uid()) = id`). Alta vía trigger `on_auth_user_created`. |
| `public.quiz_results` | Sin acceso | `SELECT`, `INSERT` (columnas acotadas), `UPDATE (visibility)`, `DELETE` | Solo filas propias (`(select auth.uid()) = user_id`). |
| `public.character_preferences` | Sin acceso | `SELECT`, `INSERT` (columnas acotadas), `UPDATE` (preferencias y consentimiento), `DELETE` | Solo fila propia (`(select auth.uid()) = user_id`). |
| `public.community_character_names` | `SELECT (id, class_id, character_name)` | `SELECT (id, class_id, character_name)` | Solo filas con `consent_granted = true`. Sin escritura directa de clientes. |
| `public.community_name_pool` | `SELECT` | `SELECT` | Vista `security_invoker = true`; hereda RLS de `community_character_names`. |

Flujo de consentimiento comunitario y retirada:

1. Los resultados son privados por defecto. Solo un resultado con `visibility = 'community_name_only'` aporta su propio nombre y clase. Las preferencias editables nunca publican nombres.
2. Hacer privado o borrar cualquier resultado retira su aportación. Puede haber varias aportaciones de una misma cuenta si autoriza varios resultados. Borrar la cuenta elimina sus aportaciones por cascada.
3. Guardar preferencias con `share_name_consent = false` retira todos los resultados compartidos. Borrar preferencias no borra resultados ni el consentimiento individual. El indicador no es una fuente de autorización.
4. `withdrawNameSharingConsent()` llama a `public.withdraw_community_names()`: RPC sin argumentos, `security invoker`, permisos de ejecución solo para `authenticated` y filtro por `auth.uid()`. Retira todos los resultados propios y actualiza las preferencias si existen, en una sola transacción.
5. La procedencia del nombre está limitada a un registro de test; en esta fase el resultado se envía desde el cliente y no se certifica que el test se haya completado legítimamente. Antes de usar el catálogo públicamente se debe decidir cómo validar resultados y moderar nombres.

## 5. Variables de entorno

Plantilla sin secretos en [`.env.example`](../.env.example).

| Variable | Dónde se usa | Notas |
| --- | --- | --- |
| `TQ_SUPABASE_URL` | Cliente web futuro | Origen HTTPS del proyecto (`http://127.0.0.1:...` solo en local). |
| `TQ_SUPABASE_PUBLISHABLE_KEY` | Cliente web futuro | Clave pública `sb_publishable_...`. Segura en navegador con RLS activo. |
| `SUPABASE_URL` | Solo servidor Node futuro | Mismo origen del proyecto. |
| `SUPABASE_SECRET_KEY` | Solo servidor Node futuro | Clave `sb_secret_...` (`BYPASSRLS`). **Nunca** subir al repo ni exponer al navegador. |

Se priorizan las claves actuales `sb_publishable_...`. Para compatibilidad con entornos locales también se admite una clave JWT heredada con rol `anon`; se rechazan claves desconocidas y privilegiadas.

## 6. Módulos implementados (`js/accounts/`)

| Módulo | Responsabilidad |
| --- | --- |
| [`supabase-config.mjs`](../js/accounts/supabase-config.mjs) | Validar URL y clave pública, rechazar claves secretas/JWT `service_role`, construir encabezados (`apikey` vs `Authorization`). |
| [`profile-validation.mjs`](../js/accounts/profile-validation.mjs) | Validación pura de correo, contraseña, nombre visible, resultado del test, preferencias, consentimiento y nombres comunitarios usando `Object.keys(C)` de `class-catalog.mjs`. |
| [`profile-contracts.mjs`](../js/accounts/profile-contracts.mjs) | Mapeo puro `snake_case ↔ camelCase`, filtrado estricto de datos privados y proyección `buildCharacterCreationSuggestion()`. |
| [`supabase-profile-adapter.mjs`](../js/accounts/supabase-profile-adapter.mjs) | Adaptador HTTP REST desacoplado (`fetch` inyectado, sesión en memoria, errores recuperables) y `createDisabledProfileAdapter()`. |
| [`profile-service.mjs`](../js/accounts/profile-service.mjs) | Clase `ProfileService` con estado observable (`disabled`, `guest`, `authenticated`) para coordinar perfil, test, preferencias y sugerencias. |

## 7. Integración futura con el test de personalidad

Cuando se integre el test web con Supabase:

1. Si el usuario completó el test sin iniciar sesión, conservar el resultado localmente (o en memoria) y ofrecer guardarlo tras registrarse o iniciar sesión.
2. Al guardar mediante `profileService.saveQuizResult({ classId, characterName, quizVersion })`, usar siempre el **identificador estable de clase** (`aruspice`, `conjurador`, etc.), nunca el nombre visible.
3. Dejar `visibility: 'private'` por defecto. Solo ofrecer una casilla explícita y desmarcada para compartir el nombre en el catálogo comunitario.
4. Si el usuario activa compartir el nombre, guardar el resultado con `visibility: "community_name_only"` o llamar a `updateQuizResultPrivacy(id, "community_name_only")` después y mostrar en su perfil una opción clara para retirar el consentimiento (`withdrawNameSharingConsent()`).

## 8. Integración futura con el creador de personajes

Sin modificar todavía `js/ui/creator.mjs` ni `js/ui/creator-cards.mjs`:

1. Al abrir el creador con una sesión autenticada, consultar `profileService.getCharacterCreationSuggestion()`.
2. La función devuelve:
   ```js
   {
     suggestedClassId,       // Preferida o, en su defecto, resultado del test (o null si ya no existe).
     suggestedCharacterName, // Preferido o, en su defecto, nombre del test.
     source,                 // 'preferences' | 'quiz_result' | 'none'
     quizClassId,            // Referencia del test (solo si sigue en el catálogo).
     quizCharacterName,      // Nombre obtenido en el test.
     overridable: true       // Nunca bloquea elegir otra clase o nombre.
   }
   ```
3. Preseleccionar esa clase y nombre como **propuesta editable**. El jugador debe poder cambiarlos libremente en el paso 1 del creador.
4. Si `source === 'none'` o la cuenta está en modo `disabled`/`guest`, mantener exactamente el comportamiento actual del creador.
5. Para el futuro generador de nombres comunitarios, leer `profileService.listCommunityNames({ classId })` como complemento opcional a la lista local existente (`HERO_NAMES`), usando siempre `textContent` o escape al mostrar nombres aportados por usuarios.

## 9. Procedimiento para configurar Supabase posteriormente

1. **Validar localmente** con Node.js, Docker y Supabase CLI. Si falta `supabase/config.toml`, ejecutar `npx supabase init` una sola vez. No modificar migraciones existentes al inicializar.
2. `npx supabase start` levanta el entorno local y aplica las migraciones. Si ya hay una instancia de pruebas desechable, `npx supabase db reset --local` vuelve a aplicar las migraciones (borra los datos locales).
3. `npx supabase test db --local` ejecuta las pruebas SQL/RLS reales. No confundir una prueba de Node con PostgreSQL. No enlazar ni aplicar las migraciones al proyecto remoto hasta que pasen. Revisar primero el historial y el esquema remoto; si ya se aplicaron migraciones anteriores, preparar una migración incremental en vez de reescribirlas. Solo después de autorizar ese paso: `npx supabase link --project-ref <PROJECT_REF>` y `npx supabase db push --dry-run`.

4. **Revisar Security Advisor** en el panel de Supabase para confirmar que no hay tablas sin RLS, vistas sin `security_invoker` ni funciones `security definer` expuestas en `public`.
5. **Configurar Auth:**
   - Activar proveedor de correo/contraseña (y confirmar URL de redirección del frontend).
   - Mantener verificación de correo según el flujo elegido.
   - Configurar límites de velocidad de Auth y plantillas de correo en español.
6. **Crear clave publishable** en *Settings → API Keys* (`sb_publishable_...`). No copiar claves `secret` ni `service_role` al cliente web ni a GitHub Pages.
7. **Inyectar configuración** en el arranque del cliente (solo `TQ_SUPABASE_URL` y `TQ_SUPABASE_PUBLISHABLE_KEY`) al pasar a la fase de integración de UI.
8. **Probar extremo a extremo** con dos cuentas reales distintas: aislamiento RLS, subida del test, sugerencia editable, publicación y retirada del nombre comunitario.

## 10. Decisiones pendientes y limitaciones

- **Sin conexión real validada:** en el entorno de revisión no se dispone de `psql`/Supabase CLI ni Docker; las migraciones SQL se validaron de forma estática y mediante dobles de prueba en Node, pero **no** contra un PostgreSQL real.
- **Almacenamiento de sesión en navegador:** `supabase-profile-adapter.mjs` guarda el JWT solo en memoria por defecto (mismo criterio que `room-client.mjs`). Falta decidir persistencia/renovación con *refresh token* cuando se conecte la interfaz.
- **Moderación de nombres comunitarios:** antes de exponer nombres reales al generador público conviene definir filtro de palabras ofensivas, límite de longitud/alfabeto, reporte y deduplicación.
- **Vinculación con el multijugador:** en el futuro, el servidor Node podrá verificar el JWT de Supabase (usando claves de firma asimétricas / JWKS) para sustituir o complementar las identidades invitadas de la fase 10.3.
- **Historial del test:** cada resultado eliminado o privatizado pierde su aportación. El resultado más reciente restante se usa para sugerir un personaje, salvo preferencia privada explícita.
- **Aislamiento de sesión:** cada intento de autenticación invalida el anterior, incluso si las credenciales son inválidas. Las respuestas privadas tardías se descartan y los mensajes externos de error no se reproducen. No existe renovación de sesión automática todavía.
- **Catálogo sincronizado:** cuando otras ramas añadan o renombren clases, actualizar `public.game_classes` mediante una nueva migración (añadiendo IDs o marcando `is_active = false`, nunca borrando IDs referenciados).
- **Fuentes oficiales consultadas:** [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security), [User Management](https://supabase.com/docs/guides/auth/managing-user-data), [API Keys](https://supabase.com/docs/guides/getting-started/api-keys) y [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).
