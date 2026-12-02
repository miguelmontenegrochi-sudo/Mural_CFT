const API_URL = import.meta.env.VITE_API_URL

// POST /reports → reporta un usuario, publicación o comentario
export async function reportarContenido(targetType, targetId) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('Debes iniciar sesión para enviar un reporte')
  }

  const respuesta = await fetch(`${API_URL}/reports`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      targetType,
      targetId,
      reason: 'inappropriate_language',
    }),
  })

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}))
    const error = new Error(datos.error || 'No se pudo enviar el reporte')
    error.status = respuesta.status
    throw error
  }

  return respuesta.status === 204 ? null : respuesta.json()
}
