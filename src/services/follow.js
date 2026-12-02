const API_URL = import.meta.env.VITE_API_URL

// POST /users/:id/follow → sigue al usuario indicado
export async function seguirUsuario(usuarioId) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para seguir a un usuario')
  }

  const respuesta = await fetch(
    `${API_URL}/users/${encodeURIComponent(usuarioId)}/follow`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo seguir al usuario')
    error.status = respuesta.status
    throw error
  }

  return datos
}

// DELETE /users/:id/follow → deja de seguir al usuario indicado
export async function dejarDeSeguirUsuario(usuarioId) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para dejar de seguir a un usuario')
  }

  const respuesta = await fetch(
    `${API_URL}/users/${encodeURIComponent(usuarioId)}/follow`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error || 'No se pudo dejar de seguir al usuario',
    )
    error.status = respuesta.status
    throw error
  }

  return datos
}

// GET /users/me/following → devuelve solo mi lista de seguidos
export async function obtenerUsuariosSeguidos() {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para ver a quién sigues')
  }

  const respuesta = await fetch(`${API_URL}/users/me/following`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron obtener los seguidos')
    error.status = respuesta.status
    throw error
  }

  if (
    !Array.isArray(datos.following) ||
    datos.following.some(
      (usuario) =>
        !usuario ||
        (usuario.id == null && usuario._id == null) ||
        typeof usuario.name !== 'string' ||
        typeof usuario.lastName !== 'string',
    )
  ) {
    const error = new Error(
      'La API de seguidos debe devolver "following" con usuarios que tengan id, name y lastName.',
    )
    error.status = respuesta.status
    throw error
  }

  return datos.following.map((usuario) => ({
    id: String(usuario.id ?? usuario._id),
    name: usuario.name,
    lastName: usuario.lastName,
  }))
}

// GET /users/search?q=... → devuelve usuarios sin correo ni RUT
export async function buscarUsuarios(texto) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para buscar usuarios')
  }

  const respuesta = await fetch(
    `${API_URL}/users/search?q=${encodeURIComponent(texto.trim())}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron buscar usuarios')
    error.status = respuesta.status
    throw error
  }

  if (!Array.isArray(datos.users)) {
    const error = new Error(
      'La búsqueda respondió sin una lista "users". Revisa GET /users/search.',
    )
    error.status = respuesta.status
    throw error
  }

  return datos.users.map(({ id, name, lastName }) => ({
    id,
    name,
    lastName,
  }))
}
