const PALABRAS_INAPROPIADAS = [
  'conchetumare',
  'conchesumadre',
  'concha de tu madre',
  'concha tu madre',
  'chuchesumadre',
  'culiados',
  'culiado',
  'culiada',
  'culiao',
  'culia',
  'weones',
  'weonas',
  'hueones',
  'hueonas',
  'maricona',
  'maricon',
  'mierda',
  'conchetumadre',
  'conchesu',
  'hueona',
  'hueon',
  'weona',
  'weon',
  'chucha',
  'chuchas',
  'putas',
  'putos',
  'puta',
  'puto',
  'ctm',
  'wn',
]

function normalizar(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[0]/g, 'o')
    .replace(/[1]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
}

const patronLenguajeInapropiado = new RegExp(
  `(^|[^a-z0-9])(?:${PALABRAS_INAPROPIADAS.map((palabra) =>
    palabra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  )
    .sort((a, b) => b.length - a.length)
    .join('|')})(?=$|[^a-z0-9])`,
)

export function contieneLenguajeInapropiado(texto) {
  return (
    typeof texto === 'string' &&
    patronLenguajeInapropiado.test(normalizar(texto))
  )
}

export function textoModerado(texto, reemplazo = 'Usuario censurado') {
  return contieneLenguajeInapropiado(texto) ? reemplazo : texto
}
