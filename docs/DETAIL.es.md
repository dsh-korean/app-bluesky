# Bluesky

Inicia sesión en Bluesky con una contraseña de aplicación para leer la cronología, notificaciones, perfiles, hilos, búsquedas y servicios de etiquetado, y publicar entradas, respuestas, citas, imágenes e hilos tras mostrar una vista previa. Se conecta a la API AT Protocol de Bluesky mediante la contraseña guardada en el almacén de credenciales de DSH (`BLUESKY_APP_PASSWORD`).

No es un complemento oficial de Bluesky ni DeepSeek.

## Cómo usar

1. Crea una contraseña de aplicación en Bluesky **Ajustes → Privacidad y seguridad → Contraseñas de aplicación**.
2. En la tarjeta **Bluesky** de la página de complementos de DSH, guarda tu usuario (p. ej. `alice.bsky.social`), PDS opcional e idioma de publicación, y guarda la contraseña de aplicación.
3. Pide al asistente ejecutar `bsky_status` para comprobar la sesión.
4. Escribe en lenguaje natural o usa `/bluesky` o `/bsky`.

Ejemplos:

- "Lee mi cronología de inicio en Bluesky"
- "Busca en Bluesky publicaciones sobre herramientas CLI"
- "/bluesky post Hola desde DSH"

## Qué entiende la IA

| Solicitud | Acción | Herramienta |
|---|---|---|
| Estado de sesión | Comprueba usuario, DID, PDS y expiración | `bsky_status` |
| Perfil | Lee tu perfil o el de otra cuenta | `bsky_profile` |
| Cronología | Lee publicaciones de tu cronología de inicio | `bsky_timeline` |
| Notificaciones | Lee notificaciones y conteo no leído | `bsky_notifications` |
| Búsqueda | Busca publicaciones públicas (`auto`, `ko`, `any`) | `bsky_search` |
| Investigación | Busca cuentas/posts y consulta `app.bsky.labeler.getServices` | `bsky_research` |
| Hilo y respuestas | Lee respuestas y contexto de un URI `at://…` | `bsky_thread` |
| Publicar o responder | Muestra vista previa y publica tras confirmación | `bsky_post` |
| Eliminar | Previsualiza tu post y lo elimina tras confirmar | `bsky_delete` |

## Qué puede hacer

| Función | Detalle | Herramientas / Comandos |
|---|---|---|
| Autenticación | Contraseña de aplicación con reutilización de sesión | `bsky_status` |
| Lectura y búsqueda | Cronología, notificaciones, perfiles, hilos, búsqueda y etiquetadores | `bsky_timeline`, `bsky_notifications`, `bsky_profile`, `bsky_thread`, `bsky_search`, `bsky_research` |
| Publicación | Hasta 300 grafemas, respuestas, citas, 10 imágenes e hilos de 10 posts | `bsky_post` |
| Eliminación | Borra un post propio tras vista previa | `bsky_delete` |
| Comandos `/` | `/bluesky`, `/bsky` | `/bluesky`, `/bsky` |

Las herramientas de lectura no modifican tu cuenta; `bsky_post` y `bsky_delete` escriben o eliminan contenido en Bluesky tras confirmar.

## Limitaciones

- **Cantidad y tamaño**: Hasta 100 elementos por consulta en cronología, notificaciones y búsqueda (20 por defecto); hilos hasta profundidad 10 y 10 padres; posts hasta 300 grafemas / 3.000 bytes, 3 idiomas, 10 autoetiquetas y 10 imágenes de 2.000.000 bytes (5+ en galería); hilos nuevos de hasta 10 posts; 1 eliminación por llamada.
- **Límites de llamadas**: 30 inicios de sesión cada 5 min / 300 al día; escrituras 5.000 puntos/h y 35.000/día (3 puntos por post); 3.000 HTTP cada 5 min por IP. Con HTTP 429 devuelve el tiempo de espera sin reintentar solo.
- **Inicio de sesión y permisos**: Búsquedas públicas, perfiles públicos, hilos y etiquetadores funcionan sin sesión; cronología, notificaciones, perfil propio, publicar y eliminar requieren usuario y contraseña de aplicación. No soporta OAuth ni múltiples cuentas.
- **Vigencia de datos**: Refleja el estado del servidor de Bluesky en el momento de la consulta.
- **Funciones no disponibles**: No admite me gusta, reposteos, seguir cuentas, mensajes directos ni subida de vídeo, ni elimina EXIF de imágenes.
- **Estado del servicio**: Depende de la API pública de Bluesky / AT Protocol.
- **Costo**: Gratuito; solo requiere una cuenta de Bluesky.
- **Privacidad y almacenamiento**: La contraseña va al almacén de DSH (`BLUESKY_APP_PASSWORD`) o `~/.dsh/dsh-bluesky/app-password`; sesión en `~/.dsh/dsh-bluesky/session.json` (`0600`); registro en `~/.dsh/dsh-bluesky/audit.ndjson`.
- **Región e idioma**: Configuración y menú `/` disponibles en los 9 idiomas de DSH; modos de búsqueda `auto`, `ko` y `any`.
- **Red**: Requiere conexión a internet (HTTPS).

## Información de conexión

- Clave de credencial: `BLUESKY_APP_PASSWORD`
- Archivo alternativo: `~/.dsh/dsh-bluesky/app-password`
- Sesión y registro: `~/.dsh/dsh-bluesky/session.json`, `~/.dsh/dsh-bluesky/audit.ndjson`

## Desactivar y eliminar

- Al desactivar **Bluesky** en DSH se retiran sus 9 herramientas y comandos `/`.
- Los posts ya publicados permanecen en Bluesky; `~/.dsh/dsh-bluesky/` y la credencial en DSH se eliminan manualmente.
