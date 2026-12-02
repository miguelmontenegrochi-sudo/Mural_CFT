const API_URL = import.meta.env.VITE_API_URL

// GET /users → devuelve la lista de usuarios registrados
export async function obtenerUsuarios() {
  const respuesta = await fetch(`${API_URL}/users`)
  const datos = await respuesta.json()

  // fetch no lanza error ante un 4xx/5xx: hay que revisar respuesta.ok a mano
  if (!respuesta.ok) {
    throw new Error('No se pudieron obtener los usuarios')
  }

  return datos.users
}

// GET /users/:id → perfil y publicaciones; la API valida la relación
// de seguimiento entre quien consulta y el perfil solicitado
export async function obtenerPerfilUsuario(usuarioId) {
  const token = localStorage.getItem('token')

  if (!token) {
    const error = new Error('Debes iniciar sesión para ver perfiles')
    error.status = 401
    throw error
  }

  const respuesta = await fetch(
    `${API_URL}/users/${encodeURIComponent(usuarioId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo obtener el perfil')
    error.status = respuesta.status
    throw error
  }

  if (!datos.user || !Array.isArray(datos.user.posts)) {
    const error = new Error(
      'La respuesta del perfil no tiene el formato esperado.',
    )
    error.status = respuesta.status
    throw error
  }

  return datos.user
}

// GET /auth/me → datos completos del usuario autenticado
export async function obtenerMiPerfil() {
  const token = localStorage.getItem('token')

  if (!token) {
    const error = new Error('Debes iniciar sesión para ver tu perfil')
    error.status = 401
    throw error
  }

  const respuesta = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron obtener tus datos')
    error.status = respuesta.status
    throw error
  }

  if (!datos.user) {
    const error = new Error(
      'La respuesta de tus datos no contiene el usuario esperado.',
    )
    error.status = respuesta.status
    throw error
  }

  return datos.user
}

// POST /auth/login → inicia sesión y devuelve { user, token }
export async function iniciarSesion(credenciales) {
  const respuesta = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credenciales),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo iniciar sesión')
  }

  return datos
}

// POST /auth/register → crea un usuario y devuelve { user, token }
export async function registrarUsuario(usuario) {
  const respuesta = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, // avisamos que enviamos JSON
    body: JSON.stringify(usuario), // el body debe viajar como texto
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo registrar el usuario')
  }

  return datos
}
