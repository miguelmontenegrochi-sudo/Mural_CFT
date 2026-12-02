import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { textoModerado } from '../services/moderacion'
import { obtenerMuro, quitarMiembroMuro } from '../services/mural'
import Publicaciones from './Publicaciones'

// owner y members pueden venir como ids u objetos {id,name}
function nombreDe(ref) {
  return ref && typeof ref === 'object'
    ? textoModerado(ref.name)
    : null
}

// igual pero para el id (para comparar dueño/miembros en ambas formas)
function idDe(ref) {
  return ref && typeof ref === 'object' ? ref.id : ref
}

function inicialDe(ref) {
  const nombre = nombreDe(ref) || 'M'
  return nombre.trim()[0]?.toUpperCase() || 'M'
}

// fecha corta tipo "28 nov 2026" para la cabecera del muro
function fechaCreacion(createdAt) {
  if (!createdAt) return null
  const fecha = new Date(createdAt)
  if (Number.isNaN(fecha.getTime())) return null
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(fecha)
}

// copia el código de invitación y muestra "Copiado" un par de segundos
async function copiarCodigo(codigo, alCambiarCopiado) {
  try {
    await navigator.clipboard.writeText(codigo)
    alCambiarCopiado(true)
    setTimeout(() => alCambiarCopiado(false), 2000)
  } catch {
    // portapapeles no disponible (contexto inseguro): no se puede copiar
  }
}

function Mural({ usuario, alExpirarSesion }) {
  const { id } = useParams()
  const [muro, setMuro] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [miembroQuitando, setMiembroQuitando] = useState(null)
  const [errorMiembros, setErrorMiembros] = useState('')

  useEffect(() => {
    let activa = true

    async function cargarMuro() {
      try {
        const datos = await obtenerMuro(id)
        if (activa) setMuro(datos)
      } catch (e) {
        if (!activa) return
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        // 403 = no soy miembro del muro → mensaje propio; resto, el de la api
        setError(
          e.status === 403
            ? 'No eres miembro de este muro.'
            : e.message,
        )
      } finally {
        if (activa) setCargando(false)
      }
    }

    cargarMuro()

    return () => {
      activa = false
    }
  }, [id, alExpirarSesion])

  const miembros = muro?.members || []
  const ownerId = idDe(muro?.owner)
  const esDueno =
    ownerId != null &&
    usuario?.id != null &&
    String(ownerId) === String(usuario.id)

  async function quitarMiembro(miembro) {
    const userId = idDe(miembro)
    if (
      !esDueno ||
      userId == null ||
      String(userId) === String(ownerId)
    ) {
      return
    }
    if (miembroQuitando) return
    if (
      !window.confirm(
        `¿Quitar a ${nombreDe(miembro) || 'este miembro'} del muro? Su contenido se conservará.`,
      )
    ) {
      return
    }

    setMiembroQuitando(String(userId))
    setErrorMiembros('')
    try {
      await quitarMiembroMuro(muro.id, userId)
      setMuro((actual) => ({
        ...actual,
        members: actual.members.filter(
          (actualMiembro) => String(idDe(actualMiembro)) !== String(userId),
        ),
      }))
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorMiembros(e.message)
    } finally {
      setMiembroQuitando(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/mi-mural"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 transition-colors hover:text-cft-naranja"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
          />
        </svg>
        Mis muros
      </Link>

      {cargando && (
        <div
          className="animate-pulse overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm"
          aria-label="Cargando muro"
        >
          <div className="flex items-center gap-4 bg-neutral-100 px-6 py-6">
            <div className="h-14 w-14 rounded-2xl bg-neutral-200" />
            <div className="space-y-2">
              <div className="h-3 w-32 rounded bg-neutral-200" />
              <div className="h-5 w-56 rounded bg-neutral-200" />
            </div>
          </div>
          <div className="space-y-3 p-6">
            <div className="h-3 w-2/3 rounded bg-neutral-100" />
            <div className="h-3 w-1/2 rounded bg-neutral-100" />
          </div>
        </div>
      )}

      {!cargando && error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
        >
          <p className="font-medium text-red-700">
            No se pudo cargar el muro
          </p>
          <p className="mt-1 text-sm text-red-600">{error}</p>
          <Link
            to="/mi-mural"
            className="mt-4 inline-block rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
          >
            Volver a mis muros
          </Link>
        </div>
      )}

      {!cargando && !error && muro && (
        <>
          {/* cabecera estilo "grupo de estudio": banda en durazno suave,
              metadatos con iconos, miembros y panel de invitación */}
          <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
            {/* banda superior: acentos cálidos sin el naranja sólido */}
            <div className="flex items-center gap-4 bg-gradient-to-br from-cft-durazno/50 via-orange-50 to-white px-6 py-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-cft-naranja shadow-sm ring-1 ring-cft-durazno/50">
                <svg
                  className="h-7 w-7"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
                  />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cft-naranja/90">
                  Muro de estudio · privado
                </p>
                <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-cft-carbon">
                  {muro.name}
                </h1>
              </div>
              {muro.hidden && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-neutral-800/80 px-2.5 py-1 text-[11px] font-medium text-white">
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                  Oculto
                </span>
              )}
            </div>

            <div className="grid gap-6 border-t border-neutral-100 p-6 sm:grid-cols-[minmax(0,1fr)_auto]">
              {/* columna de información: metadatos y miembros */}
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-500">
                  {nombreDe(muro.owner) && (
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.8}
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                      </svg>
                      <span className="truncate">
                        Creado por {nombreDe(muro.owner)}
                      </span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.8}
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                      />
                    </svg>
                    {muro.postsCount ?? 0}{' '}
                    {(muro.postsCount ?? 0) === 1
                      ? 'publicación'
                      : 'publicaciones'}
                  </span>
                  {fechaCreacion(muro.createdAt) && (
                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.8}
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                        />
                      </svg>
                      {fechaCreacion(muro.createdAt)}
                    </span>
                  )}
                </div>

                {/* miembros: etiqueta de sección + avatares apilados
                    (el dueño lleva estrella) */}
                {miembros.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.8}
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
                        />
                      </svg>
                      Miembros · {miembros.length}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex -space-x-2">
                        {miembros.slice(0, 8).map((miembro, indice) => {
                          const esDueno =
                            idDe(miembro) === idDe(muro.owner)
                          const nombre = nombreDe(miembro) || 'Miembro'
                          return (
                            <span
                              key={idDe(miembro) || indice}
                              className="relative"
                              title={
                                esDueno ? `${nombre} (dueño)` : nombre
                              }
                            >
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-xs font-bold text-white ring-2 ring-white">
                                {inicialDe(miembro)}
                              </span>
                              {/* estrella mini: marca al dueño del muro */}
                              {esDueno && (
                                <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-cft-naranja text-white ring-1 ring-white">
                                  <svg
                                    className="h-2 w-2"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                </span>
                              )}
                            </span>
                          )
                        })}
                      </div>
                      {miembros.length > 8 && (
                        <span className="text-xs font-medium text-neutral-500">
                          +{miembros.length - 8} más
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-xs text-neutral-400">
                        {miembros
                          .map((m) => {
                            const nombre = nombreDe(m) || 'Miembro'
                            if (idDe(m) === idDe(muro.owner)) {
                              return `${nombre} (dueño)`
                            }
                            if (idDe(m) === usuario?.id) {
                              return `${nombre} (tú)`
                            }
                            return nombre
                          })
                          .join(', ')}
                      </span>
                    </div>
                    {esDueno && (
                      <ul className="mt-3 space-y-1.5" aria-label="Administrar miembros">
                        {miembros
                          .filter(
                            (miembro) =>
                              idDe(miembro) != null &&
                              String(idDe(miembro)) !==
                                String(idDe(muro.owner)),
                          )
                          .map((miembro) => {
                            const miembroId = String(idDe(miembro))
                            const nombre = nombreDe(miembro) || 'Miembro'
                            return (
                              <li
                                key={miembroId}
                                className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-3 py-2"
                              >
                                <span className="min-w-0 truncate text-xs text-neutral-600">
                                  {nombre}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => quitarMiembro(miembro)}
                                  disabled={miembroQuitando !== null}
                                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                                  aria-label={`Quitar a ${nombre} del muro`}
                                >
                                  {miembroQuitando === miembroId
                                    ? 'Quitando…'
                                    : 'Quitar'}
                                </button>
                              </li>
                            )
                          })}
                      </ul>
                    )}
                    {errorMiembros && (
                      <p role="alert" className="mt-2 text-xs text-red-600">
                        No se pudo quitar al miembro: {errorMiembros}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* panel de invitación: código tipo pizarra, siempre visible
                  porque cualquier miembro puede compartirlo */}
              <div className="w-full rounded-2xl border border-dashed border-cft-naranja/40 bg-cft-durazno/10 p-4 sm:w-56">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cft-naranja/80">
                  Código de invitación
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold tracking-[0.3em] text-cft-carbon">
                  {muro.inviteCode}
                </p>
                <button
                  type="button"
                  onClick={() => copiarCodigo(muro.inviteCode, setCopiado)}
                  className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                    copiado
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-white text-neutral-600 ring-1 ring-neutral-300 hover:bg-cft-durazno/40 hover:text-cft-naranja'
                  }`}
                >
                  {copiado ? (
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m4.5 12.75 6 6 9-13.5"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.8}
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 7.5V6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v7.75A2.25 2.25 0 0 1 18 16h-1.5M6 9h9.75A2.25 2.25 0 0 1 18 11.25V18A2.25 2.25 0 0 1 15.75 20.25H6A2.25 2.25 0 0 1 3.75 18v-6.75A2.25 2.25 0 0 1 6 9Z"
                      />
                    </svg>
                  )}
                  {copiado ? 'Copiado' : 'Copiar código'}
                </button>
                <p className="mt-2 text-[11px] leading-snug text-neutral-400">
                  Compártelo con tu clase para que se unan
                </p>
              </div>
            </div>
          </section>

          {/* posts del muro: mismo componente del feed global pero
              conectado a /walls/:id/posts y a los eventos de este wallId */}
          <Publicaciones
            usuario={usuario}
            alExpirarSesion={alExpirarSesion}
            muro={muro}
          />
        </>
      )}
    </div>
  )
}

export default Mural
