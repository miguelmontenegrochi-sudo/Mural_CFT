import { useEffect, useState } from 'react'
import { textoModerado } from '../services/moderacion'
import { obtenerMiPerfil, obtenerPerfilUsuario } from '../services/usuario'

function fechaPerfil(fecha) {
  if (!fecha) return 'Fecha no disponible'
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return 'Fecha no disponible'

  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(valor)
}

function PerfilUsuario({
  usuarioId,
  usuarioActual,
  alCerrar,
  alExpirarSesion,
}) {
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const esMiPerfil = String(usuarioId) === String(usuarioActual?.id)

  useEffect(() => {
    let cancelado = false

    async function cargarPerfil() {
      try {
        const datos = await obtenerPerfilUsuario(usuarioId)
        let perfilCompleto = datos

        if (esMiPerfil && (!datos.email || !datos.rut)) {
          let datosSesion = usuarioActual
          if (!datosSesion?.email || !datosSesion?.rut) {
            datosSesion = await obtenerMiPerfil()
          }

          perfilCompleto = {
            ...datos,
            email: datos.email || datosSesion?.email,
            rut: datos.rut || datosSesion?.rut,
          }
        }

        if (!cancelado) setPerfil(perfilCompleto)
      } catch (e) {
        if (cancelado) return
        if (e.status === 401) {
          alExpirarSesion?.()
        } else {
          setError({ message: e.message, status: e.status })
        }
      } finally {
        if (!cancelado) setCargando(false)
      }
    }

    cargarPerfil()
    return () => {
      cancelado = true
    }
  }, [usuarioId, usuarioActual, esMiPerfil, alExpirarSesion])

  useEffect(() => {
    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') alCerrar()
    }

    window.addEventListener('keydown', cerrarConEscape)
    return () => window.removeEventListener('keydown', cerrarConEscape)
  }, [alCerrar])

  const nombre = perfil
    ? textoModerado(`${perfil.name || ''} ${perfil.lastName || ''}`.trim())
    : ''

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-cft-carbon/55 p-3 backdrop-blur-sm sm:p-6"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) alCerrar()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="perfil-titulo"
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-2xl shadow-black/25"
      >
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-cft-carbon via-[#51413a] to-[#b94f2e] px-6 py-6 text-white sm:px-8 sm:py-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 h-48 w-48 rounded-full bg-cft-coral/25 blur-3xl"
          />
          <button
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar perfil"
            className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M4.293 4.293a1 1 0 0 1 1.414 0L10 8.586l4.293-4.293a1 1 0 1 1 1.414 1.414L11.414 10l4.293 4.293a1 1 0 0 1-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 0 1-1.414-1.414L8.586 10 4.293 5.707a1 1 0 0 1 0-1.414Z" />
            </svg>
          </button>

          <div className="relative flex items-center gap-4 pr-9">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cft-naranja to-cft-coral text-xl font-bold text-white ring-4 ring-white/15 shadow-lg">
              {perfil
                ? `${perfil.name?.[0] ?? ''}${perfil.lastName?.[0] ?? ''}`.toUpperCase() ||
                  '?'
                : '…'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-[0.16em] text-orange-100 uppercase">
                {esMiPerfil ? 'Mi cuenta' : 'Compañero CFT'}
              </p>
              <h2
                id="perfil-titulo"
                className="mt-1 truncate text-xl font-bold sm:text-2xl"
              >
                {cargando
                  ? 'Cargando perfil…'
                  : esMiPerfil
                    ? 'Ver mi perfil'
                    : 'Ver perfil'}
              </h2>
              {perfil && (
                <p className="mt-1 truncate text-sm text-white/80">{nombre}</p>
              )}
              {perfil?.createdAt && (
                <p className="mt-1 text-xs text-white/70">
                  En la comunidad desde {fechaPerfil(perfil.createdAt)}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-y-auto p-5 sm:p-7">
          {cargando && (
            <div className="space-y-4" role="status">
              <span className="sr-only">Cargando perfil</span>
              <div className="h-4 w-40 animate-pulse rounded bg-neutral-200" />
              <div className="h-24 animate-pulse rounded-2xl bg-neutral-100" />
              <div className="h-4 w-28 animate-pulse rounded bg-neutral-200" />
              <div className="h-20 animate-pulse rounded-2xl bg-neutral-100" />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center"
            >
              <p className="font-semibold text-red-800">
                {error.status === 403
                  ? 'Este perfil no está disponible para tu cuenta'
                  : 'No se pudo cargar el perfil'}
              </p>
              <p className="mt-1 text-sm text-red-700">{error.message}</p>
              <p className="mt-3 text-xs leading-5 text-red-600">
                Solo puedes ver tu perfil y los perfiles permitidos por la
                relación de seguimiento.
              </p>
            </div>
          )}

          {perfil && !error && (
            <div className="space-y-7">
              <section>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-cft-naranja">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM3 16a5 5 0 0 1 10 0v1H3v-1Zm12.5-8a.75.75 0 0 1 .75.75v1.5h1.5a.75.75 0 0 1 0 1.5h-1.5v1.5a.75.75 0 0 1-1.5 0v-1.5h-1.5a.75.75 0 0 1 0-1.5h1.5v-1.5A.75.75 0 0 1 15.5 8Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <h3 className="font-bold text-cft-carbon">Información</h3>
                </div>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-neutral-100 bg-neutral-50/80 p-4">
                    <dt className="text-xs font-medium text-neutral-500">
                      Nombres
                    </dt>
                    <dd className="mt-1 font-semibold text-cft-carbon">
                      {perfil.name || 'No disponible'}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-neutral-50/80 p-4">
                    <dt className="text-xs font-medium text-neutral-500">
                      Apellidos
                    </dt>
                    <dd className="mt-1 font-semibold text-cft-carbon">
                      {perfil.lastName || 'No disponible'}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-neutral-50/80 p-4">
                    <dt className="text-xs font-medium text-neutral-500">
                      Correo electrónico
                    </dt>
                    <dd className="mt-1 break-all font-semibold text-cft-carbon">
                      {perfil.email ? (
                        <a
                          href={`mailto:${perfil.email}`}
                          className="text-cft-naranja underline decoration-cft-durazno underline-offset-2 transition-colors hover:text-cft-carbon"
                        >
                          {perfil.email}
                        </a>
                      ) : (
                        'Correo no disponible'
                      )}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-neutral-50/80 p-4">
                    <dt className="text-xs font-medium text-neutral-500">
                      RUT
                    </dt>
                    <dd className="mt-1 font-mono font-semibold text-cft-carbon">
                      {perfil.rut || 'No disponible'}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-neutral-50/80 p-4">
                    <dt className="text-xs font-medium text-neutral-500">
                      ID de usuario
                    </dt>
                    <dd className="mt-1 break-all font-mono text-xs font-semibold text-cft-carbon">
                      {perfil.id || 'No disponible'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-cft-naranja uppercase">
                      Actividad
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-cft-carbon">
                      Publicaciones
                    </h3>
                  </div>
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-cft-naranja">
                    {perfil.posts.length}
                  </span>
                </div>

                {perfil.posts.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {perfil.posts.map((post) => (
                      <li
                        key={post.id}
                        className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm"
                      >
                        <h4 className="font-semibold text-cft-carbon">
                          {textoModerado(post.title || 'Publicación')}
                        </h4>
                        {post.content && (
                          <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                            {textoModerado(post.content)}
                          </p>
                        )}
                        {post.createdAt && (
                          <p className="mt-3 text-xs text-neutral-400">
                            {fechaPerfil(post.createdAt)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 p-5 text-center text-sm text-neutral-500">
                    Aún no tiene publicaciones.
                  </p>
                )}
              </section>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default PerfilUsuario
