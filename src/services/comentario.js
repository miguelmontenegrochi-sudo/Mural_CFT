const API_URL = import.meta.env.VITE_API_URL

// GET /posts/:postId/comments?limit=3&cursor=... → devuelve { comments, nextCursor }
// cursor = id del último comentario cargado; sin cursor trae la primera página
export async function obtenerComentarios(postId, cursor) {
  let url = `${API_URL}/posts/${postId}/comments?limit=3`
  if (cursor) url += `&cursor=${cursor}`

  const respuesta = await fetch(url, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron obtener los comentarios')
    error.status = respuesta.status
    throw error
  }

  return datos
}

// POST /posts/:postId/comments → crea un comentario en una publicación
export async function crearComentario(postId, comentario) {
  const { content, userId } = comentario

  if (typeof content !== 'string' || content.length < 1 || content.length > 500) {
    throw new Error('El comentario debe tener entre 1 y 500 caracteres')
  }

  const respuesta = await fetch(`${API_URL}/posts/${postId}/comments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content, userId }),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo crear el comentario')
  }

  return datos.comment
}

// DELETE /comments/:id → elimina un comentario y sus reacciones
export async function eliminarComentario(comentarioId) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para eliminar un comentario')
  }

  const respuesta = await fetch(`${API_URL}/comments/${comentarioId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}))
    const error = new Error(
      datos.error || 'No se pudo eliminar el comentario',
    )
    error.status = respuesta.status
    throw error
  }
}
