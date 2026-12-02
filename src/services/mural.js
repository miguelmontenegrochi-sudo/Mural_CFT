const API_URL = import.meta.env.VITE_API_URL

// todos los endpoints de muros llevan el token del login
function cabeceras() {
  return {
    Authorization: `Bearer ${localStorage.getItem('token')}`,
    'Content-Type': 'application/json',
  }
}

// GET /walls/mine → { owned, joined }: muros creados por mí
// (incluye los ocultos) y muros a los que me uní con código
export async function obtenerMisMuros() {
  const respuesta = await fetch(`${API_URL}/walls/mine`, {
    headers: cabeceras(),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron obtener tus muros')
    error.status = respuesta.status
    throw error
  }

  return datos
}

// POST /walls → crea un muro y devuelve el objeto wall
// (incluye el inviteCode generado para compartir)
export async function crearMuro(nombre) {
  const respuesta = await fetch(`${API_URL}/walls`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ name: nombre }),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo crear el muro')
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// POST /walls/join → une al usuario al muro con ese código de invitación.
// el código no distingue mayúsculas. devuelve el objeto wall.
// errores: 404 código inválido, 409 ya eres miembro
export async function unirseAMuro(codigo) {
  const respuesta = await fetch(`${API_URL}/walls/join`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ code: codigo }),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo unir al muro')
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// POST /walls/:id/leave → abandona un muro sin borrar sus publicaciones
export async function abandonarMuro(muroId) {
  const respuesta = await fetch(`${API_URL}/walls/${muroId}/leave`, {
    method: 'POST',
    headers: cabeceras(),
  })

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}))
    const error = new Error(
      datos.error || 'No se pudo abandonar el muro',
    )
    error.status = respuesta.status
    throw error
  }
}

// DELETE /walls/:id/members/:userId → quita un miembro sin borrar su contenido
export async function quitarMiembroMuro(muroId, userId) {
  const respuesta = await fetch(
    `${API_URL}/walls/${muroId}/members/${userId}`,
    {
      method: 'DELETE',
      headers: cabeceras(),
    },
  )

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}))
    const error = new Error(
      datos.error || 'No se pudo quitar al miembro del muro',
    )
    error.status = respuesta.status
    throw error
  }
}

async function cambiarVisibilidadMuro(muroId, accion) {
  const respuesta = await fetch(`${API_URL}/walls/${muroId}/${accion}`, {
    method: 'POST',
    headers: cabeceras(),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error ||
        `No se pudo ${accion === 'hide' ? 'ocultar' : 'mostrar'} el muro`,
    )
    error.status = respuesta.status
    throw error
  }

  if (!datos.wall || typeof datos.wall.hidden !== 'boolean') {
    const error = new Error(
      'La respuesta de la API no incluye el estado actualizado del muro.',
    )
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// POST /walls/:id/hide → oculta el muro del feed de sus miembros
export async function ocultarMuro(muroId) {
  return cambiarVisibilidadMuro(muroId, 'hide')
}

// POST /walls/:id/unhide → vuelve a mostrar un muro oculto
export async function mostrarMuro(muroId) {
  return cambiarVisibilidadMuro(muroId, 'unhide')
}

// GET /walls/:id → detalle del muro con members completos.
// errores: 403 si no eres miembro, 404 si no existe
export async function obtenerMuro(muroId) {
  const respuesta = await fetch(`${API_URL}/walls/${muroId}`, {
    headers: cabeceras(),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo obtener el muro')
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// GET /walls/:id/posts?limit=10&cursor=... → posts de UN muro.
// mismo patrón de paginación del feed global: nextCursor null = no hay más
export async function obtenerPostsMuro(muroId, cursor) {
  let url = `${API_URL}/walls/${muroId}/posts?limit=10`
  if (cursor) url += `&cursor=${cursor}`

  const respuesta = await fetch(url, { headers: cabeceras() })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error || 'No se pudieron obtener las publicaciones del muro',
    )
    error.status = respuesta.status
    throw error
  }

  return datos
}

