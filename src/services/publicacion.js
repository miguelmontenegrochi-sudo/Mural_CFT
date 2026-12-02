const API_URL = import.meta.env.VITE_API_URL

// GET /posts?limit=10&cursor=... → devuelve { posts, nextCursor }
// cursor = id del último post cargado; sin cursor trae la primera página
export async function obtenerPublicaciones(cursor) {
  let url = `${API_URL}/posts?limit=10`
  if (cursor) url += `&cursor=${cursor}`

  const respuesta = await fetch(url)
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron obtener las publicaciones')
    error.status = respuesta.status
    throw error
  }

  return datos
}

// GET /posts/mine?limit=10&cursor=... → los posts PÚBLICOS que escribí
// (wall siempre null; los de muros privados no vienen aquí).
// cada post trae todos sus comentarios y reactionsDetail (quién
// reaccionó), así que no hace falta pedir nada más. requiere token.
export async function obtenerMisPublicaciones(cursor) {
  let url = `${API_URL}/posts/mine?limit=10`
  if (cursor) url += `&cursor=${cursor}`

  const respuesta = await fetch(url, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error || 'No se pudieron obtener tus publicaciones',
    )
    error.status = respuesta.status
    throw error
  }

  return datos
}

// POST /posts → crea una publicación y devuelve el post creado
export async function crearPublicacion(publicacion) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para crear una publicación')
  }

  const respuesta = await fetch(`${API_URL}/posts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(publicacion),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    // guardamos el status para que la app pueda detectar un 401 (sesión expirada)
    const error = new Error(datos.error || 'No se pudo crear la publicación')
    error.status = respuesta.status
    throw error
  }

  return datos.post
}

// DELETE /posts/:id → elimina un post y sus comentarios y reacciones
export async function eliminarPublicacion(postId) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para eliminar una publicación')
  }

  const respuesta = await fetch(`${API_URL}/posts/${postId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}))
    const error = new Error(
      datos.error || 'No se pudo eliminar la publicación',
    )
    error.status = respuesta.status
    throw error
  }
}
