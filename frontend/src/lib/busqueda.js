/** Texto en minúsculas y sin tildes: "Batería" y "bateria" quedan iguales. */
function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

/** Indica si todas las palabras buscadas aparecen en los campos, en cualquier orden. */
export function coincide(campos, busqueda) {
  const contenido = normalizar(campos.join(' '))
  return normalizar(busqueda)
    .split(/\s+/)
    .every((palabra) => contenido.includes(palabra))
}
