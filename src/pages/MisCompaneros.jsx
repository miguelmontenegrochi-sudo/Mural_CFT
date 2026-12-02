import { useEffect, useMemo, useState } from 'react'
import { textoModerado } from '../services/moderacion'
import { reportarContenido } from '../services/reporte'
import {
  buscarUsuarios,
  obtenerUsuariosSeguidos,
  dejarDeSeguirUsuario,
  seguirUsuario,
} from '../services/follow'

const AVATAR_GRADIENTS = [
  'from-cft-naranja to-cft-coral',
  'from-cft-coral to-cft-durazno',
  'from-cft-carbon to-neutral-500',
  'from-cft-durazno to-cft-naranja',
  'from-cft-naranja to-cft-carbon',
]

function fechaRegistro(createdAt) {
  if (!createdAt) return 'Fecha desconocida'
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(createdAt))
}

function TarjetaCompanero({
  usuario,
  indice,
  usuarioActual,
  alExpirarSesion,
  esSeguido,
  alSeguir,
  alDejarDeSeguir,
  alVerPerfil,
}) {
  const gradiente = AVATAR_GRADIENTS[indice % AVATAR_GRADIENTS.length]
  const [siguiendo, setSiguiendo] = useState(false)
  const [errorSeguimiento, setErrorSeguimiento] = useState('')
  const [reportando, setReportando] = useState(false)
  const [reportado, setReportado] = useState(false)
  const [errorReporte, setErrorReporte] = useState('')
  const nombre = textoModerado(`${usuario.name} ${usuario.lastName || ''}`.trim())
  const esOtroUsuario =
    usuarioActual?.id != null &&
    String(usuarioActual.id) !== String(usuario.id)

  async function seguir() {
    if (!esOtroUsuario || esSeguido || siguiendo) return

    setSiguiendo(true)
    setErrorSeguimiento('')
    try {
      await seguirUsuario(usuario.id)
      alSeguir(usuario)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
      } else if (e.status === 409) {
        alSeguir(usuario)
      } else {
        setErrorSeguimiento(e.message)
      }
    } finally {
      setSiguiendo(false)
    }
  }

  async function dejarDeSeguir() {
    if (!esOtroUsuario || !esSeguido || siguiendo) return
    if (!window.confirm(`¿Dejar de seguir a ${nombre}?`)) return

    setSiguiendo(true)
    setErrorSeguimiento('')
    try {
      await dejarDeSeguirUsuario(usuario.id)
      alDejarDeSeguir(usuario.id)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
      } else if (e.status === 409) {
        alDejarDeSeguir(usuario.id)
      } else {
        setErrorSeguimiento(e.message)
      }
    } finally {
      setSiguiendo(false)
    }
  }

  async function reportar() {
    if (
      !esOtroUsuario ||
      reportando ||
      reportado ||
      !window.confirm('¿Reportar a este usuario por lenguaje inapropiado?')
    ) {
      return
    }

    setReportando(true)
    setErrorReporte('')
    try {
      await reportarContenido('user', usuario.id)
      setReportado(true)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
      } else {
        setErrorReporte(e.message)
      }
    } finally {
      setReportando(false)
    }
  }

  return (
    <article className="group relative isolate overflow-hidden rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(56,56,56,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-cft-durazno hover:shadow-[0_18px_40px_rgba(56,56,56,0.12)]">
      <div className="absolute inset-x-7 top-0 h-1 rounded-b-full bg-gradient-to-r from-cft-naranja via-cft-coral to-cft-durazno opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="relative">
          <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-cft-durazno via-cft-coral to-cft-naranja opacity-70 blur-sm transition-opacity group-hover:opacity-100" />
          <div
            className={`relative flex h-[4.25rem] w-[4.25rem] items-center justify-center rounded-full bg-gradient-to-br ${gradiente} text-lg font-bold text-white ring-4 ring-white`}
          >
            {nombre === 'Usuario censurado'
              ? 'C'
              : `${usuario.name?.[0] ?? ''}${usuario.lastName?.[0] ?? ''}`.toUpperCase() ||
                '?'}
          </div>
        </div>
        {esSeguido && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.26a1 1 0 0 1-1.42.006l-3.8-3.75a1 1 0 0 1 1.404-1.426l3.09 3.05 6.506-6.56a1 1 0 0 1 1.414.006Z"
                clipRule="evenodd"
              />
            </svg>
            En tu círculo
          </span>
        )}
      </div>

      <div className="mt-5 min-h-16">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-cft-naranja uppercase">
          Compañero CFT
        </p>
        <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-cft-carbon">
          <button
            type="button"
            onClick={() => alVerPerfil(usuario.id)}
            aria-label={`Ver perfil de ${nombre}`}
            className="text-left transition-colors hover:text-cft-naranja focus-visible:rounded focus-visible:ring-2 focus-visible:ring-cft-naranja focus-visible:outline-none"
          >
            {nombre}
          </button>
        </h2>
        {(usuario.email || usuario.rut) && (
          <p className="mt-1 truncate text-sm text-neutral-500">
            {usuario.email || usuario.rut}
          </p>
        )}
      </div>

      {usuario.createdAt && (
        <p className="mt-4 flex items-center gap-2 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
          <svg
            className="h-4 w-4 text-cft-naranja"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h.5A2.5 2.5 0 0 1 19 6.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 1 15.5v-9A2.5 2.5 0 0 1 3.5 4H4V3a1 1 0 0 1 1-1Zm12 7H3v6.5c0 .276.224.5.5.5h13a.5.5 0 0 0 .5-.5V9Z"
              clipRule="evenodd"
            />
          </svg>
          Se unió el {fechaRegistro(usuario.createdAt)}
        </p>
      )}

      {esOtroUsuario && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={esSeguido ? dejarDeSeguir : seguir}
            disabled={siguiendo}
            className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-cft-naranja focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60 ${
              esSeguido
                ? 'border border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300 hover:bg-neutral-100'
                : 'bg-gradient-to-r from-cft-naranja to-cft-coral text-white shadow-md shadow-cft-naranja/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cft-naranja/25'
            }`}
          >
            {siguiendo ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                {esSeguido ? 'Actualizando…' : 'Siguiendo…'}
              </>
            ) : esSeguido ? (
              <>
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" d="M5 12h14" />
                </svg>
                Dejar de seguir
              </>
            ) : (
              <>
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M10 4a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2h-4v4a1 1 0 1 1-2 0v-4H5a1 1 0 1 1 0-2h4V5a1 1 0 0 1 1-1Z" />
                </svg>
                Seguir
              </>
            )}
          </button>
          <button
            type="button"
            onClick={reportar}
            disabled={reportando || reportado}
            aria-label={reportado ? 'Usuario reportado' : 'Reportar usuario'}
            title={reportado ? 'Usuario reportado' : 'Reportar usuario'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-400 transition-colors hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:cursor-wait disabled:opacity-60"
          >
            {reportando ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
            ) : (
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M10 2a1 1 0 0 1 .894.553l7 14A1 1 0 0 1 17 18H3a1 1 0 0 1-.894-1.447l7-14A1 1 0 0 1 10 2Zm0 4.236L4.618 16h10.764L10 6.236ZM9 8a1 1 0 0 1 2 0v3a1 1 0 1 1-2 0V8Zm1 7a1.25 1.25 0 1 0 0-2.5A1.25 1.25 0 0 0 10 15Z" />
              </svg>
            )}
          </button>
        </div>
      )}
      {errorSeguimiento && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {errorSeguimiento}
        </p>
      )}
      {errorReporte && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {errorReporte}
        </p>
      )}
    </article>
  )
}

function MisCompaneros({ usuario, alExpirarSesion, alVerPerfil }) {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [resultadosBusqueda, setResultadosBusqueda] = useState({
    texto: '',
    usuarios: [],
  })
  const [errorBusqueda, setErrorBusqueda] = useState(null)

  function agregarSeguido(usuarioSeguido) {
    setUsuarios((actuales) =>
      actuales.some(
        (actual) => String(actual.id) === String(usuarioSeguido.id),
      )
        ? actuales
        : [...actuales, usuarioSeguido],
    )
  }

  function quitarSeguido(usuarioId) {
    setUsuarios((actuales) =>
      actuales.filter(
        (actual) => String(actual.id) !== String(usuarioId),
      ),
    )
  }

  useEffect(() => {
    obtenerUsuariosSeguidos()
      .then(setUsuarios)
      .catch((e) => {
        if (e.status === 401) {
          alExpirarSesion?.()
        } else {
          setError(e.message)
        }
      })
      .finally(() => setCargando(false))
  }, [alExpirarSesion])

  const textoBusqueda = busqueda.trim()

  useEffect(() => {
    if (textoBusqueda.length < 2) return

    let cancelado = false
    const temporizador = setTimeout(async () => {
      try {
        const encontrados = await buscarUsuarios(textoBusqueda)
        if (!cancelado) {
          setResultadosBusqueda({ texto: textoBusqueda, usuarios: encontrados })
          setErrorBusqueda(null)
        }
      } catch (e) {
        if (cancelado) return
        if (e.status === 401) {
          alExpirarSesion?.()
        } else {
          setErrorBusqueda({ texto: textoBusqueda, mensaje: e.message })
        }
      }
    }, 250)

    return () => {
      cancelado = true
      clearTimeout(temporizador)
    }
  }, [textoBusqueda, alExpirarSesion])

  const buscando =
    textoBusqueda.length >= 2 &&
    resultadosBusqueda.texto !== textoBusqueda &&
    errorBusqueda?.texto !== textoBusqueda
  const mensajeErrorBusqueda =
    errorBusqueda?.texto === textoBusqueda ? errorBusqueda.mensaje : ''

  const filtrados = useMemo(() => {
    if (!textoBusqueda) return usuarios
    if (textoBusqueda.length < 2 || resultadosBusqueda.texto !== textoBusqueda) {
      return []
    }

    return resultadosBusqueda.usuarios
  }, [usuarios, textoBusqueda, resultadosBusqueda])

  return (
    <div className="space-y-8 pb-8">
      <header className="relative isolate overflow-hidden rounded-[2rem] border border-cft-durazno/50 bg-gradient-to-br from-[#fff5ef] via-[#ffe8dc] to-[#ffd9c6] px-5 py-7 text-cft-carbon shadow-xl shadow-orange-900/5 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-cft-coral/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 left-[30%] h-64 w-64 rounded-full bg-white/70 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/65 px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-cft-naranja uppercase shadow-sm backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-cft-coral shadow-[0_0_10px_rgba(235,105,53,0.35)]" />
              Comunidad CFT
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Mis compañeros<span className="text-cft-naranja">.</span>
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-neutral-600 sm:text-base">
              Encuentra a tu gente, conecta con nuevos compañeros y sigue
              aprendiendo en comunidad.
            </p>
          </div>

          <div className="flex w-fit items-center gap-3 rounded-2xl border border-white/90 bg-white/75 px-4 py-3.5 shadow-lg shadow-orange-900/5 backdrop-blur-md">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cft-durazno/35 text-cft-naranja">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m16 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"
                />
              </svg>
            </div>
            <div>
              <p className="text-2xl leading-none font-bold">
                {cargando ? '—' : usuarios.length}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {usuarios.length === 1 ? 'persona en tu círculo' : 'en tu círculo'}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-7 max-w-2xl">
          <label htmlFor="buscar-companeros" className="sr-only">
            Buscar personas por nombre, apellido o correo
          </label>
          <svg
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-cft-naranja"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="m20 20-4-4" />
          </svg>
          <input
            id="buscar-companeros"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, apellido o correo…"
            className="h-14 w-full rounded-2xl border border-white/70 bg-white py-3 pr-12 pl-12 text-sm text-cft-carbon shadow-xl shadow-black/10 outline-none transition-all placeholder:text-neutral-400 focus:border-orange-200 focus:ring-4 focus:ring-orange-100/30"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-cft-carbon"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M4.293 4.293a1 1 0 0 1 1.414 0L10 8.586l4.293-4.293a1 1 0 1 1 1.414 1.414L11.414 10l4.293 4.293a1 1 0 0 1-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 0 1-1.414-1.414L8.586 10 4.293 5.707a1 1 0 0 1 0-1.414Z" />
              </svg>
            </button>
          )}
        </div>
        <p className="relative mt-3 text-xs text-neutral-600">
          Busca por nombre, apellido o correo electrónico. Se muestran hasta 20
          coincidencias.
        </p>
      </header>

      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-cft-naranja uppercase">
              {textoBusqueda ? 'Búsqueda' : 'Tu comunidad'}
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-cft-carbon sm:text-2xl">
              {textoBusqueda ? 'Personas encontradas' : 'Tu círculo de compañeros'}
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {textoBusqueda
                ? 'Explora coincidencias y conecta con nuevos compañeros.'
                : 'Personas que sigues y que forman parte de tu red.'}
            </p>
          </div>
          {!cargando &&
            !error &&
            !buscando &&
            !mensajeErrorBusqueda &&
            (textoBusqueda.length === 0 || textoBusqueda.length >= 2) && (
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-600 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-cft-naranja" />
                {filtrados.length}{' '}
                {filtrados.length === 1 ? 'resultado' : 'resultados'}
              </span>
            )}
        </div>

        {error && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v4m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0Z"
                />
              </svg>
            </div>
            <p className="mt-3 font-semibold text-red-800">
              No se pudo cargar tu comunidad
            </p>
            <p className="mt-1 text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              Reintentar
            </button>
          </div>
        )}

        {cargando && !error && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm"
              >
                <div className="flex justify-between">
                  <div className="h-[4.25rem] w-[4.25rem] rounded-full bg-neutral-200" />
                  <div className="h-6 w-24 rounded-full bg-neutral-100" />
                </div>
                <div className="mt-5 h-3 w-28 rounded bg-neutral-100" />
                <div className="mt-2 h-5 w-40 rounded bg-neutral-200" />
                <div className="mt-6 h-10 rounded-xl bg-neutral-100" />
              </div>
            ))}
          </div>
        )}

        {textoBusqueda.length === 1 && (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Ingresa al menos 2 caracteres para buscar.
          </p>
        )}

        {buscando && !cargando && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 rounded-3xl border border-neutral-200 bg-white p-10 text-sm font-medium text-neutral-600 shadow-sm"
          >
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-cft-naranja border-r-transparent" />
            Buscando coincidencias…
          </div>
        )}

        {mensajeErrorBusqueda && !cargando && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            No se pudo realizar la búsqueda: {mensajeErrorBusqueda}
          </p>
        )}

        {!cargando &&
          !error &&
          !buscando &&
          !mensajeErrorBusqueda &&
          filtrados.length === 0 &&
          textoBusqueda.length !== 1 && (
            <div className="rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-50 to-cft-durazno/40 text-cft-naranja">
                <svg
                  className="h-8 w-8"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path strokeLinecap="round" d="m20 20-4-4M8 11h6" />
                </svg>
              </div>
              <h3 className="mt-4 text-lg font-bold text-cft-carbon">
                {textoBusqueda
                  ? 'No encontramos coincidencias'
                  : 'Tu círculo está esperando'}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
                {textoBusqueda
                  ? `No hay personas que coincidan con “${textoBusqueda}”. Prueba con otro nombre, apellido o correo.`
                  : 'Busca compañeros por su nombre, apellido o correo y síguelos para tenerlos siempre cerca.'}
              </p>
            </div>
          )}

        {!cargando &&
          !error &&
          !buscando &&
          !mensajeErrorBusqueda &&
          filtrados.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtrados.map((u, i) => (
                <TarjetaCompanero
                  key={u.id}
                  usuario={u}
                  indice={i}
                  usuarioActual={usuario}
                  alExpirarSesion={alExpirarSesion}
                  esSeguido={usuarios.some(
                    (seguido) => String(seguido.id) === String(u.id),
                  )}
                  alSeguir={agregarSeguido}
                  alDejarDeSeguir={quitarSeguido}
                  alVerPerfil={alVerPerfil}
                />
              ))}
            </div>
          )}
      </section>
    </div>
  )
}

export default MisCompaneros
