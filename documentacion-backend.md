# Documentación de la API — Backend CFT

Esta es la guía para consumir el backend desde tu frontend.

## Información general

| Dato | Valor |
| --- | --- |
| **URL base** | `https://backend-react-fcsl.onrender.com/api-backend` |
| **Formato** | JSON (`Content-Type: application/json`) |
| **Autenticación** | Token JWT en el header `Authorization: Bearer <token>` |

> Todas las rutas de esta documentación van **después** del prefijo
> `/api-backend`. Por ejemplo, el endpoint `/auth/login` se consume en
> `https://backend-react-fcsl.onrender.com/api-backend/auth/login`.

## Cómo levantar el servidor

```bash
npm install
npm run db:seed   # carga datos de ejemplo (opcional pero recomendado)
npm run dev
```

Cuando está listo verás en consola:

```
API lista en https://backend-react-fcsl.onrender.com/api-backend
```

### Usuarios de prueba

| Email | RUT | Password |
| --- | --- | --- |
| `docente@cft.cl` | `11.111.111-1` | `123456` |
| `estudiante@cft.cl` | `17.370.131-4` | `123456` |

> **Sobre los IDs:** el backend usa **MongoDB**, así que todos los `id`
> son **ObjectId**: strings de 24 caracteres hexadecimales como
> `"507f1f77bcf86cd799439011"`. No son números — guárdalos y envíalos
> como texto. Los ejemplos de esta guía muestran el formato real.

---

## Resumen de endpoints

| Método | Ruta | ¿Token? | Descripción |
| --- | --- | --- | --- |
| GET | `/health` | No | Verificar que el servidor responde |
| POST | `/auth/register` | No | Registrar un usuario nuevo |
| POST | `/auth/login` | No | Iniciar sesión y obtener token |
| GET | `/auth/me` | Sí | Datos del usuario autenticado |
| GET | `/posts` | No | Listar todos los posts |
| GET | `/posts/:id` | No | Post completo: autor, conteos, comentarios y reacciones |
| POST | `/posts` | Sí | Crear un post |
| PUT | `/posts/:id` | Sí | Editar un post (solo el autor) |
| DELETE | `/posts/:id` | Sí | Eliminar un post (solo el autor) |
| GET | `/posts/:postId/reactions` | No | Ver reacciones de un post |
| POST | `/posts/:postId/reactions` | No | Reaccionar a un post |
| DELETE | `/reactions/:id` | No | Quitar una reacción |
| GET | `/posts/:postId/comments` | No | Ver comentarios de un post |
| POST | `/posts/:postId/comments` | No | Comentar un post |
| DELETE | `/comments/:id` | No | Eliminar un comentario |
| GET | `/comments/:commentId/reactions` | No | Ver reacciones de un comentario |
| POST | `/comments/:commentId/reactions` | No | Reaccionar a un comentario |
| DELETE | `/comment-reactions/:id` | No | Quitar una reacción de un comentario |
| GET | `/users` | No | Listar usuarios |
| GET | `/users/search?q=<texto>` | Sí | Buscar usuarios por nombre, apellido o correo |
| GET | `/users/me/following` | Sí | Listar mi propia lista de seguidos |
| POST | `/users/:id/follow` | Sí | Seguir a un usuario |
| DELETE | `/users/:id/follow` | Sí | Dejar de seguir a un usuario |
| GET | `/users/:id` | Sí | Perfil propio o de usuarios relacionados por seguimiento |
| POST | `/walls/:id/hide` | Sí | Ocultar un muro (solo su dueño) |
| POST | `/walls/:id/unhide` | Sí | Volver a mostrar un muro (solo su dueño) |
| POST | `/walls/:id/leave` | Sí | Salir de un muro al que te uniste |
| DELETE | `/walls/:id/members/:userId` | Sí | Quitar un miembro de un muro (solo el dueño) |
| POST | `/reports` | Sí | Reportar un usuario, publicación o comentario |

> **Reacciones y comentarios no piden token** (por ahora). Si quien
> reacciona/comenta inició sesión, tu frontend envía `"userId": <id del usuario>`
> en el body. Si no envías `userId`, el registro queda como **anónimo**.

## Ocultar y mostrar muros

Solo el dueño puede cambiar la visibilidad. Ambas peticiones requieren token
y no reciben body. Responden `200 OK` con `{ "wall": { ... } }` y el campo
`hidden` actualizado.

### POST `/walls/:id/hide`

Oculta el muro sin borrar sus datos. Deja de aparecer en `joined` y en el feed
de sus miembros, pero el dueño lo sigue viendo en `owned` con `hidden: true`.
El código de invitación se conserva, pero unirse con él responde `404` mientras
el muro permanezca oculto. Los miembros dejan de recibir eventos en vivo
relacionados con ese muro.

### POST `/walls/:id/unhide`

Vuelve a mostrar un muro oculto. Los miembros vuelven a verlo y a recibir
eventos en vivo sin tener que reconectar el socket.

**Errores posibles para ambos endpoints:** `400` por ID inválido, `401` si
falta el token o expiró, `403` si quien solicita no es el dueño, `404` si el
muro no existe.

## Salir de un muro

### POST `/walls/:id/leave`

El usuario autenticado abandona un muro al que se había unido. Se quita al
usuario de `members`; sus publicaciones y comentarios dentro del muro se
conservan. **Requiere token.**

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | El usuario es el dueño del muro | `{"error": "El dueño no puede abandonar su propio muro"}` |
| 401 | Falta el token o expiró | |
| 404 | El usuario no es miembro del muro | `{"error": "No eres miembro de este muro"}` |

## Quitar a un miembro de un muro

### DELETE `/walls/:id/members/:userId`

El dueño del muro quita a un miembro. El usuario se elimina de `members`, pero
sus publicaciones y comentarios dentro del muro se conservan. **Requiere
token.**

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | El dueño intenta quitarse a sí mismo | `{"error": "El dueño no puede quitarse a sí mismo"}` |
| 401 | Falta el token o expiró | |
| 403 | Quien hace la solicitud no es el dueño | `{"error": "Solo el dueño puede quitar miembros"}` |
| 404 | El usuario no es miembro del muro | `{"error": "Ese usuario no es miembro del muro"}` |

## Reportes de contenido y usuarios

### POST `/reports`

Contrato propuesto para registrar un reporte. Requiere autenticación; el
servidor obtiene al reportante desde el token y valida que el recurso exista.
No se envía el texto denunciado, solo su tipo e identificador.

**Headers:** `Authorization: Bearer <token>`

**Body:**

```json
{
  "targetType": "comment",
  "targetId": "507f191e810c19729de860ea",
  "reason": "inappropriate_language"
}
```

`targetType` acepta `user`, `post` o `comment`. `targetId` es el ID del
recurso reportado y `reason` debe ser `inappropriate_language`.

**Respuesta propuesta `201 Created`:**

```json
{
  "report": {
    "id": "507f191e810c19729de860eb",
    "targetType": "comment",
    "targetId": "507f191e810c19729de860ea",
    "reason": "inappropriate_language",
    "status": "pending",
    "createdAt": "2026-12-01T13:00:00.000Z"
  }
}
```

**Errores propuestos:** 400 por tipo o motivo inválido, 401 sin token, 404 si
el recurso reportado no existe.

La interfaz filtra localmente lenguaje inapropiado de estilo chileno en
nombres, títulos, publicaciones y comentarios. Oculta el post/comentario
marcado con un aviso de censura y reemplaza los nombres marcados por
“Usuario censurado”. El vocabulario está en el cliente y es una lista base:
el backend debe aplicar moderación propia para que la regla no dependa de cada
navegador; la detección local puede tener falsos positivos o no cubrir todas
las variantes.

---

## Autenticación

El backend usa **JWT (JSON Web Token)**. El flujo es:

1. El cliente hace `POST /auth/login` (o `/auth/register`) con email y contraseña.
2. El servidor responde con un `token` y los datos del `user`.
3. El cliente **guarda el token** (por ejemplo en `localStorage`).
4. Para consumir endpoints protegidos, el cliente envía el token en el header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

### POST `/auth/register`

Crea un usuario nuevo y devuelve el token (queda logueado de inmediato).
**No requiere token.**

**Body:**

```json
{
  "name": "Ana",
  "lastName": "Pérez",
  "rut": "20.123.456-5",
  "email": "ana@correo.cl",
  "password": "mipassword123"
}
```

> El `rut` debe ir con puntos y guion: formato `12.345.678-9`.
> Solo se valida el formato, **no** el dígito verificador.

**Respuesta `201 Created`:**

```json
{
  "user": {
    "id": "674f2a9c1e5b8d0f3a4b5c6d",
    "name": "Ana",
    "lastName": "Pérez",
    "rut": "20.123.456-5",
    "email": "ana@correo.cl",
    "createdAt": "2026-10-28T03:30:00.000Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | Datos inválidos (ver [formato de errores](#formato-de-errores)) | `{"error": "campo: mensaje", "details": [...]}` |
| 409 | El email ya está registrado | `{"error": "El email ya está registrado"}` |
| 409 | El RUT ya está registrado | `{"error": "El RUT ya está registrado"}` |

### POST `/auth/login`

Inicia sesión y devuelve el token. **No requiere token.**

**Body:**

```json
{
  "email": "docente@cft.cl",
  "password": "123456"
}
```

**Respuesta `200 OK`:**

```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Docente",
    "lastName": "Demo",
    "rut": "11.111.111-1",
    "email": "docente@cft.cl",
    "createdAt": "2026-10-28T03:15:59.615Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | Body inválido | `{"error": "campo: mensaje", "details": [...]}` |
| 401 | Email o contraseña incorrectos | `{"error": "Credenciales inválidas"}` |

### GET `/auth/me`

Devuelve los datos del usuario dueño del token. **Requiere token.**

**Headers:** `Authorization: Bearer <token>`

**Respuesta `200 OK`:**

```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Docente",
    "lastName": "Demo",
    "rut": "11.111.111-1",
    "email": "docente@cft.cl",
    "createdAt": "2026-10-28T03:15:59.615Z"
  }
}
```

**Errores posibles:** 401 sin token o token expirado.

---

## Posts

### GET `/posts`

Lista todos los posts con los datos públicos de su autor. **No requiere token.**

**Respuesta `200 OK`:**

```json
{
  "posts": [
    {
      "id": "507f191e810c19729de860ea",
      "title": "Primer post de Docente",
      "content": "Este es un post de ejemplo creado por el seed.",
      "createdAt": "2026-10-28T03:15:59.622Z",
      "author": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
      "reactions": { "like": 2, "love": 1 },
      "commentsCount": 3
    }
  ]
}
```

> Cada post trae `reactions` (conteo por tipo) y `commentsCount` (total de
> comentarios), así puedes mostrar los contadores sin hacer más peticiones.

### GET `/posts/:id`

Obtiene un post por su ID **con todo incluido**: autor, conteos, el detalle
de comentarios y el detalle de reacciones. **No requiere token.**

Ejemplo: `GET https://backend-react-fcsl.onrender.com/api-backend/posts/507f191e810c19729de860ea`

**Respuesta `200 OK`:**

```json
{
  "post": {
    "id": "507f191e810c19729de860ea",
    "title": "Primer post de Docente",
    "content": "Este es un post de ejemplo creado por el seed.",
    "createdAt": "2026-10-28T03:15:59.622Z",
    "author": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
    "reactions": { "like": 1, "love": 1, "wow": 1 },
    "commentsCount": 2,
    "comments": [
      {
        "id": "507f191e810c19729de860ec",
        "post": "507f191e810c19729de860ea",
        "content": "¡Buen post!",
        "author": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
        "createdAt": "2026-11-07T01:03:42.361Z",
        "reactions": { "like": 1, "love": 1 }
      }
    ],
    "reactionsDetail": [
      {
        "id": "507f191e810c19729de860eb",
        "post": "507f191e810c19729de860ea",
        "type": "like",
        "user": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
        "createdAt": "2026-11-07T01:03:42.355Z"
      }
    ]
  }
}
```

> Ideal para la vista de "detalle de publicación": con **una sola petición**
> tienes el post, sus contadores, todos los comentarios y todas las
> reacciones. Los endpoints `/posts/:postId/comments` y
> `/posts/:postId/reactions` siguen existiendo si solo necesitas una parte.

**Errores posibles:** 400 si el ID no es válido, 404 si no existe.

### POST `/posts`

Crea un post. El autor se toma del token (no se envía en el body). **Requiere token.**

**Headers:** `Authorization: Bearer <token>`

**Body:**

```json
{
  "title": "Mi primer post",
  "content": "Contenido del post..."
}
```

**Respuesta `201 Created`:**

```json
{
  "post": {
    "id": "674f2a9c1e5b8d0f3a4b5c6e",
    "title": "Mi primer post",
    "content": "Contenido del post...",
    "author": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
    "createdAt": "2026-10-28T03:40:00.000Z"
  }
}
```

**Errores posibles:** 400 por datos inválidos, 401 sin token.

### PUT `/posts/:id`

Edita un post existente. **Requiere token y solo el autor puede editarlo.**

Se pueden enviar uno o ambos campos (`title`, `content`).

**Body:**

```json
{
  "title": "Título actualizado"
}
```

**Respuesta `200 OK`:** `{ "post": {...} }` con el post actualizado.

**Errores posibles:**

| Código | Caso |
| --- | --- |
| 401 | Sin token |
| 403 | El post pertenece a otro usuario |
| 404 | El post no existe |

### DELETE `/posts/:id`

Elimina un post. **Requiere token y solo el autor puede eliminarlo durante
los primeros 5 minutos desde su creación.** Una vez vencida esa ventana, el
servidor debe rechazar la solicitud. Al eliminar el post también se eliminan
sus comentarios y las reacciones del post y de esos comentarios.

**Respuesta:** `204 No Content` (sin body).

**Errores posibles:** 401 sin token, 403 si no es el autor o venció la ventana,
404 si el post no existe.

---

## Reacciones

Los usuarios pueden reaccionar a cualquier post (incluidos los propios).
**No requieren token**: si quien reacciona inició sesión, tu frontend envía
`"userId": <id>` en el body; si no, la reacción queda **anónima**.

### Tipos de reacción disponibles

| `type` | Significado | Emoji sugerido |
| --- | --- | --- |
| `like` | Me gusta | 👍 |
| `love` | Me encanta / me emociona | ❤️ |
| `haha` | Me divierte | 😂 |
| `wow` | Me sorprende | 😮 |
| `sad` | Me entristece | 😢 |
| `angry` | Me enoja | 😡 |

Cualquier otro valor es rechazado con un `400`.

### Reglas

- Un usuario registrado **no puede repetir el mismo tipo** en el mismo post
  (el servidor responde `409`), pero sí puede usar tipos distintos
  (`like` + `sad`, por ejemplo).
- El autor de un post **sí puede** reaccionar a su propia publicación.
- Las reacciones anónimas no tienen límite: sin sesión no hay forma de
  identificar a quien las envía.
- Para "quitar" una reacción guarda el `id` que devuelve el POST y luego
  llama a `DELETE /reactions/:id`.

### GET `/posts/:postId/reactions`

Devuelve el conteo por tipo y el detalle de cada reacción. **No requiere token.**

**Respuesta `200 OK`:**

```json
{
  "counts": { "like": 2, "love": 1, "wow": 1 },
  "reactions": [
    {
      "id": "507f191e810c19729de860eb",
      "type": "like",
      "createdAt": "2026-11-07T01:03:42.355Z",
      "user": { "id": "507f1f77bcf86cd799439011", "name": "Docente" }
    },
    {
      "id": "507f191e810c19729de860ec",
      "type": "love",
      "createdAt": "2026-11-07T01:03:42.355Z",
      "user": null
    }
  ]
}
```

> `user: null` → reacción **anónima**. En tu interfaz puedes mostrar
> "Anónimo" en ese caso.
>
> Para pintar solo los contadores usa `counts`. El detalle sirve si quieres
> mostrar quién reaccionó.

**Errores posibles:** 400 si el ID no es válido, 404 si el post no existe.

### POST `/posts/:postId/reactions`

Crea una reacción. **No requiere token.**

**Body:**

```json
{
  "type": "like",
  "userId": "507f1f77bcf86cd799439011"
}
```

- `type` → obligatorio, uno de la tabla de arriba.
- `userId` → **opcional**. Envíalo solo si el usuario inició sesión.
  Si no va, la reacción es anónima.

**Respuesta `201 Created`:**

```json
{
  "reaction": {
    "id": "674f2a9c1e5b8d0f3a4b5c6f",
    "post": "507f191e810c19729de860ea",
    "type": "love",
    "user": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
    "createdAt": "2026-11-07T01:07:08.217Z"
  },
  "counts": { "like": 2, "love": 2, "wow": 1 }
}
```

> La respuesta incluye `counts` ya actualizado, para refrescar los
> contadores sin hacer otra petición. Guarda `reaction.id` por si luego
> quieres quitarla con `DELETE`.

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | `type` inválido | `{"error": "type: El tipo debe ser uno de: like, love, haha, wow, sad, angry", "details": [...]}` |
| 400 | `userId` no existe | `{"error": "El userId no corresponde a un usuario existente"}` |
| 404 | El post no existe | `{"error": "Post no encontrado"}` |
| 409 | Mismo usuario + mismo tipo | `{"error": "Ya reaccionaste a este post con este tipo"}` |

### DELETE `/reactions/:id`

Quita una reacción por su `id`. **No requiere token.**

**Respuesta:** `204 No Content` (sin body).

**Errores posibles:** 400 si el ID no es válido, 404 si no existe.

> Por ahora cualquiera puede eliminar cualquier reacción. Cuando se agregue
> el uso de token, este endpoint se restringirá al dueño de la reacción.

---

## Comentarios

Respuestas de texto a un post. **Tampoco requieren token**: con `userId`
en el body el comentario muestra su autor; sin `userId` queda **anónimo**.

### GET `/posts/:postId/comments`

Lista los comentarios del post. **No requiere token.**

**Respuesta `200 OK`:**

```json
{
  "comments": [
    {
      "id": "507f191e810c19729de860ec",
      "post": "507f191e810c19729de860ea",
      "content": "¡Buen post!",
      "createdAt": "2026-11-07T01:03:42.361Z",
      "author": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
      "reactions": { "like": 1, "love": 1 }
    },
    {
      "id": "507f191e810c19729de860ed",
      "post": "507f191e810c19729de860ea",
      "content": "Comentario dejado por alguien anónimo.",
      "createdAt": "2026-11-07T01:03:42.361Z",
      "author": null,
      "reactions": {}
    }
  ]
}
```

> `author: null` → comentario **anónimo**. En tu interfaz muestra
> "Anónimo" cuando `author` sea `null`.
>
> Cada comentario trae `reactions` con el **conteo por tipo** de las
> reacciones que ha recibido (ver [Reacciones a comentarios](#reacciones-a-comentarios)).

**Errores posibles:** 400 si el ID no es válido, 404 si el post no existe.

### POST `/posts/:postId/comments`

Crea un comentario. **No requiere token.**

**Body:**

```json
{
  "content": "Mi comentario",
  "userId": "507f1f77bcf86cd799439011"
}
```

- `content` → obligatorio, entre 1 y 500 caracteres.
- `userId` → **opcional**. Si no va, el comentario es anónimo.

**Respuesta `201 Created`:**

```json
{
  "comment": {
    "id": "674f2a9c1e5b8d0f3a4b5c70",
    "post": "507f191e810c19729de860ea",
    "content": "Mi comentario",
    "createdAt": "2026-11-07T01:09:59.773Z",
    "author": { "id": "507f1f77bcf86cd799439011", "name": "Docente" }
  }
}
```

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | `content` vacío o muy largo | `{"error": "content: ...", "details": [...]}` |
| 400 | `userId` no existe | `{"error": "El userId no corresponde a un usuario existente"}` |
| 404 | El post no existe | `{"error": "Post no encontrado"}` |

### DELETE `/comments/:id`

Elimina un comentario por su `id`. **Requiere token y solo el autor puede
eliminarlo durante los primeros 5 minutos desde su creación.** Una vez vencida
esa ventana, el servidor debe rechazar la solicitud. Al eliminar el comentario
también se eliminan sus reacciones.

**Respuesta:** `204 No Content` (sin body).

**Errores posibles:** 401 sin token, 403 si no es el autor o venció la ventana,
404 si el comentario no existe.

---

## Reacciones a comentarios

Los comentarios también aceptan reacciones, con **las mismas reglas** que
las reacciones a posts: son públicas, aceptan los mismos
[tipos](#tipos-de-reacción-disponibles), `"userId"` es opcional (sin él la
reacción queda **anónima**) y un usuario registrado no puede repetir el
mismo tipo en el mismo comentario (`409`).

### GET `/comments/:commentId/reactions`

Devuelve el conteo por tipo y el detalle. **No requiere token.**

**Respuesta `200 OK`:** misma forma que las reacciones de post
(`{ "counts": {...}, "reactions": [...] }`), donde cada reacción trae
`comment` (id del comentario) en vez de `post`.

### POST `/comments/:commentId/reactions`

Crea una reacción a un comentario. **No requiere token.**

**Body:**

```json
{
  "type": "like",
  "userId": "507f1f77bcf86cd799439011"
}
```

**Respuesta `201 Created`:**

```json
{
  "reaction": {
    "id": "674f2a9c1e5b8d0f3a4b5c71",
    "comment": "507f191e810c19729de860ec",
    "type": "like",
    "user": { "id": "507f1f77bcf86cd799439011", "name": "Docente" },
    "createdAt": "2026-11-07T04:20:00.000Z"
  },
  "counts": { "like": 1 }
}
```

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | `type` o `userId` inválido | `{"error": "campo: mensaje", "details": [...]}` |
| 400 | `userId` no existe | `{"error": "El userId no corresponde a un usuario existente"}` |
| 404 | El comentario no existe | `{"error": "Comentario no encontrado"}` |
| 409 | Mismo usuario + mismo tipo | `{"error": "Ya reaccionaste a este comentario con este tipo"}` |

### DELETE `/comment-reactions/:id`

Quita una reacción a comentario por su `id`. **No requiere token.**

**Respuesta:** `204 No Content` (sin body).

**Errores posibles:** 400 si el ID no es válido, 404 si no existe.

---

## Usuarios

### GET `/users`

Lista todos los usuarios. **No requiere token.**

**Respuesta `200 OK`:**

```json
{
  "users": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "Docente",
      "lastName": "Demo",
      "rut": "11.111.111-1",
      "email": "docente@cft.cl",
      "createdAt": "2026-10-28T03:15:59.615Z"
    }
  ]
}
```

### GET `/users/search?q=<texto>`

Busca usuarios por nombre, apellido, nombre y apellido combinados o correo
electrónico. **Requiere token.** La búsqueda no distingue mayúsculas y
excluye al usuario autenticado. El parámetro `q` debe tener al menos 2
caracteres; se devuelven como máximo 20 resultados. El correo se puede usar
para buscar, pero nunca se incluye en la respuesta.

**Error `400 Bad Request`:** `{"error": "Ingresa al menos 2 caracteres para buscar"}`

**Respuesta `200 OK`:**

```json
{
  "users": [
    { "id": "6afc57ea...", "name": "Docente", "lastName": "Prueba" }
  ]
}
```

### GET `/users/me/following`

Devuelve únicamente la lista de personas que sigue el usuario autenticado.
**Requiere token**; no existe una versión pública para consultar a quién sigue
otro usuario. El backend debe popular `following` seleccionando solo `name` y
`lastName`, y exponer cada registro como `id`, `name` y `lastName`.

**Respuesta `200 OK`:**

```json
{
  "following": [
    { "id": "6afc57ea...", "name": "Docente", "lastName": "Prueba" }
  ]
}
```

La respuesta no debe incluir correo ni RUT. **Error `401`:** falta el token o
expiró.

### POST `/users/:id/follow`

Sigue al usuario indicado por `id`. **Requiere token** y no recibe body.
Agrega la relación al `following` del usuario autenticado y al `followers`
del usuario seguido, sin duplicados.

**Respuesta `200 OK`:**

```json
{
  "following": true,
  "followersCount": 3
}
```

`followersCount` es la cantidad de seguidores del usuario seguido tras la
operación.

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 400 | Intentar seguirse a sí mismo | `{"error": "No puedes seguirte a ti mismo"}` |
| 400 | ID inválido | |
| 401 | Falta el token o expiró | |
| 404 | El usuario no existe | `{"error": "Usuario no encontrado"}` |
| 409 | Ya lo sigue | `{"error": "Ya sigues a este usuario"}` |

### DELETE `/users/:id/follow`

Deja de seguir al usuario indicado por `id`. **Requiere token.** Quita la
relación del `following` del usuario autenticado y del `followers` del usuario
seguido, usando `$pull` en ambos documentos.

**Respuesta `200 OK`:**

```json
{
  "following": false,
  "followersCount": 2
}
```

**Errores posibles:**

| Código | Caso | Respuesta |
| --- | --- | --- |
| 401 | Falta el token o expiró | |
| 404 | El usuario no existe | |
| 409 | No lo sigue | `{"error": "No sigues a este usuario"}` |

### GET `/users/:id`

Obtiene el perfil y las publicaciones del usuario indicado por `id`.
**Requiere token.** El servidor solo autoriza la consulta si el perfil
solicitado pertenece al usuario autenticado, si el usuario autenticado sigue
al perfil solicitado o si el perfil solicitado sigue al usuario autenticado.
En cualquier otro caso responde `403 Forbidden`. El control debe realizarse en
el backend; la interfaz no puede imponer esta restricción por sí sola.
Para el propio usuario y para perfiles con una relación de seguimiento
permitida, incluir `email` y `rut` junto con los demás campos del perfil.
No incluir estos datos en los endpoints de búsqueda ni de lista de seguidos.

**Respuesta `200 OK`:**

```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Docente",
    "lastName": "Demo",
    "rut": "11.111.111-1",
    "email": "docente@cft.cl",
    "createdAt": "2026-10-28T03:15:59.615Z",
    "posts": [
      { "id": "507f191e810c19729de860ea", "title": "Primer post...", "content": "...", "createdAt": "..." }
    ]
  }
}
```

**Errores posibles:** `401` si falta el token o expiró, `403` si no existe
relación permitida, `404` si el usuario no existe.

---

## Formato de errores

Todos los errores devuelven un JSON con la clave `error`:

```json
{ "error": "Credenciales inválidas" }
```

Cuando el body no pasa la validación, el `error` ya incluye el nombre del
campo y su mensaje, y `details` trae el desglose estructurado por campo:

```json
{
  "error": "email: Debe ser un email válido | password: La contraseña debe tener al menos 6 caracteres",
  "details": [
    { "field": "email", "message": "Debe ser un email válido" },
    { "field": "password", "message": "La contraseña debe tener al menos 6 caracteres" }
  ]
}
```

- `error` → úsalo para `console.log`, alerts o mensajes al usuario.
- `details` → úsalo para marcar inputs específicos en un formulario
  (`details.find(d => d.field === 'email')`).

### Códigos de estado usados por la API

| Código | Significado |
| --- | --- |
| 200 | Todo bien (GET, PUT) |
| 201 | Recurso creado (POST) |
| 204 | Eliminado correctamente, sin contenido (DELETE) |
| 400 | Datos inválidos en la petición |
| 401 | Falta el token, o está vencido/alterado |
| 403 | Tienes token, pero no eres dueño del recurso |
| 404 | La ruta o el recurso no existe |
| 409 | Conflicto: email/RUT ya registrado, o reacción repetida |
| 500 | Error interno del servidor |

---

## Ejemplos completos con `fetch`

### Flujo completo: login → guardar token → crear post

```js
const API = 'https://backend-react-fcsl.onrender.com/api-backend';

// 1. Login
const loginRes = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'docente@cft.cl', password: '123456' }),
});
const { token } = await loginRes.json();
localStorage.setItem('token', token);

// 2. Crear un post (endpoint protegido)
const postRes = await fetch(`${API}/posts`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  },
  body: JSON.stringify({ title: 'Hola', content: 'Mi primer post' }),
});
const { post } = await postRes.json();
```

### Listar posts (endpoint público)

```js
const res = await fetch(`${API}/posts`);
const { posts } = await res.json();
console.log(posts);
```

### Reaccionar a un post (con y sin sesión)

```js
// Usuario logueado: guarda su id al hacer login (login.user.id)
const userId = JSON.parse(localStorage.getItem('user'))?.id;

const res = await fetch(`${API}/posts/507f191e810c19729de860ea/reactions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ type: 'like', userId }), // userId: undefined → anónimo
});
const { reaction, counts } = await res.json();

// Para quitar la reacción más tarde:
await fetch(`${API}/reactions/${reaction.id}`, { method: 'DELETE' });
```

### Comentar un post

```js
const res = await fetch(`${API}/posts/507f191e810c19729de860ea/comments`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ content: 'Mi comentario', userId }),
});
const { comment } = await res.json();

// Mostrar autor o "Anónimo":
console.log(comment.author?.name ?? 'Anónimo');
```

### Ejemplo con `curl`

```bash
# Login
curl -X POST https://backend-react-fcsl.onrender.com/api-backend/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"docente@cft.cl","password":"123456"}'

# Crear post con token
curl -X POST https://backend-react-fcsl.onrender.com/api-backend/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{"title":"Hola","content":"Mi primer post"}'
```

> En PowerShell usa comillas simples por fuera y escapa las comillas dobles
> internas con `\`, o guarda el JSON en un archivo y usa `-d '@body.json'`.
