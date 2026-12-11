import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useState,
} from 'react'
import NumberFlow from '@number-flow/react'
import { AnimatePresence, motion } from 'motion/react'
import { sinMovimiento } from '../lib/movimiento'
import { urlImagen } from '../lib/api'
import { useBotonEnEspera } from '../lib/carga'

/** Icono de Material Symbols. */
export function Icon({ name, size = 18, fill = false, className = '' }) {
  return (
    <span
      className={`mso ${fill ? 'mso-fill' : ''} ${className}`}
      style={{ fontSize: `${size}px` }}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}

const TONOS_BADGE = {
  exito: 'text-[#065f46] bg-[#ecfdf5] border-[#a7f3d0]',
  aviso: 'text-[#92400e] bg-[#fffbeb] border-[#fde68a]',
  error: 'text-[#991b1b] bg-[#fef2f2] border-[#fecaca]',
  neutro: 'text-on-surface-variant bg-surface-container-low border-outline-variant',
  info: 'text-primary bg-primary-fixed border-primary-fixed-dim',
}

export function Badge({ tono = 'neutro', children, className = '' }) {
  const clases = `inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap border px-2 py-0.5 rounded-md font-label-sm text-label-sm uppercase tracking-wider ${TONOS_BADGE[tono] || TONOS_BADGE.neutro} ${className}`
  if (sinMovimiento()) return <span className={clases}>{children}</span>
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={`${tono}-${children}`}
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className={clases}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

// Todas las variantes tienen borde: hasta el botón más discreto (ghost) se ve
// como algo que se puede presionar, no como un ícono suelto.
const VARIANTES_BOTON = {
  primary:
    'bg-primary-container text-on-primary border border-primary-container shadow-xs hover:bg-primary hover:border-primary hover:shadow-level2',
  secondary:
    'bg-surface-container-lowest text-on-surface border border-outline-variant shadow-xs hover:bg-surface-container-low hover:border-outline hover:shadow-level2',
  ghost:
    'bg-surface-container-lowest text-on-surface-variant border border-outline-variant/80 hover:bg-surface-container-low hover:text-primary hover:border-primary-container/50 hover:shadow-xs',
  danger:
    'bg-error text-on-error border border-error shadow-xs hover:bg-[#8f1414] hover:border-[#8f1414] hover:shadow-level2',
  success:
    'bg-tertiary-container text-on-tertiary border border-tertiary-container shadow-xs hover:bg-tertiary hover:border-tertiary hover:shadow-level2',
}

// Al pasar el mouse: el botón sube 2 px y el ícono crece. Al presionar: se
// "hunde" con un pequeño rebote. Solo transformaciones (no layout), así que
// no mueve nada alrededor.
const ANIM_BOTON = { reposo: { y: 0, scale: 1 }, hover: { y: -2, scale: 1.02 }, tap: { y: 0, scale: 0.94 } }
const ANIM_ICONO = { reposo: { scale: 1, rotate: 0 }, hover: { scale: 1.15, rotate: -6 }, tap: { scale: 0.9, rotate: 0 } }
const RESORTE = { type: 'spring', stiffness: 520, damping: 26, mass: 0.6 }

// Onda que nace donde se tocó el botón.
function onda(e) {
  const boton = e.currentTarget
  const { left, top, width, height } = boton.getBoundingClientRect()
  const lado = Math.max(width, height) * 2
  const gota = document.createElement('span')
  gota.style.cssText = `position:absolute;pointer-events:none;border-radius:50%;background:currentColor;width:${lado}px;height:${lado}px;left:${e.clientX - left - lado / 2}px;top:${e.clientY - top - lado / 2}px`
  boton.append(gota)
  gota.animate(
    [
      { transform: 'scale(0)', opacity: 0.3 },
      { transform: 'scale(1)', opacity: 0 },
    ],
    { duration: 520, easing: 'ease-out' },
  ).onfinish = () => gota.remove()
}

export function Button({
  variant = 'primary',
  icon,
  children,
  className = '',
  type = 'button',
  cargando: cargandoPropio = false,
  ...rest
}) {
  // Si este botón inició la acción en curso, muestra la espera él mismo.
  const id = useId()
  const cargando = useBotonEnEspera() === id || cargandoPropio
  const soloIcono = Boolean(icon) && (children === undefined || children === null || children === false)
  const deshabilitado = Boolean(rest.disabled) || cargando
  const clases = `relative overflow-hidden inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap h-9 ${soloIcono ? 'w-9 px-0' : 'px-4'} rounded-md font-label-md text-label-md transition-[background-color,border-color,color,box-shadow] duration-150 outline-none disabled:pointer-events-none ${cargando ? 'disabled:opacity-80 cursor-wait' : 'disabled:opacity-50'} focus-visible:ring-[3px] focus-visible:ring-primary-container/40 ${VARIANTES_BOTON[variant]} ${className}`
  // Un botón de solo ícono necesita nombre accesible: se toma de `title`.
  const etiqueta = rest['aria-label'] || (soloIcono ? rest.title : undefined)
  const quieto = sinMovimiento()
  const contenidoIcono = cargando ? (
    <span
      className={`w-4 h-4 rounded-full border-2 border-current border-t-transparent ${quieto ? '' : 'animate-spin'}`}
      aria-hidden="true"
    />
  ) : (
    icon && <Icon name={icon} size={18} />
  )

  if (quieto) {
    return (
      <button
        type={type}
        data-boton={id}
        className={clases}
        aria-label={etiqueta}
        aria-busy={cargando || undefined}
        {...rest}
        disabled={deshabilitado}
      >
        {contenidoIcono}
        {children}
      </button>
    )
  }
  return (
    <motion.button
      type={type}
      data-boton={id}
      onPointerDown={onda}
      className={clases}
      aria-label={etiqueta}
      aria-busy={cargando || undefined}
      variants={ANIM_BOTON}
      initial={false}
      animate="reposo"
      whileHover={deshabilitado ? undefined : 'hover'}
      whileTap={deshabilitado ? undefined : 'tap'}
      transition={RESORTE}
      {...rest}
      disabled={deshabilitado}
    >
      {(icon || cargando) && (
        <motion.span className="flex" variants={ANIM_ICONO} transition={RESORTE}>
          {contenidoIcono}
        </motion.span>
      )}
      {children}
    </motion.button>
  )
}

export function Card({ children, className = '', padded = true }) {
  return (
    <section
      className={`bg-surface-container-lowest border border-outline-variant/70 rounded-xl shadow-sm ${padded ? 'p-space-lg' : ''} ${className}`}
    >
      {children}
    </section>
  )
}

export function CardTitle({ title, hint, action, icon }) {
  return (
    <header className="flex items-start justify-between gap-space-md mb-space-md">
      <div className="flex items-start gap-space-sm">
        {icon && <Icon name={icon} size={20} className="text-primary mt-0.5" />}
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface">{title}</h2>
          {hint && (
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">{hint}</p>
          )}
        </div>
      </div>
      {action}
    </header>
  )
}

export function Field({ label, hint, error, required, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-space-xs ${className}`}>
      <span className="font-label-md text-label-md text-on-surface-variant">
        {label}
        {required && <span className="text-error"> *</span>}
      </span>
      {children}
      {hint && !error && (
        <span className="font-body-sm text-body-sm text-outline">{hint}</span>
      )}
      {error && (
        <span className="font-body-sm text-body-sm text-error flex items-center gap-1">
          <Icon name="error" size={14} />
          {error}
        </span>
      )}
    </label>
  )
}

const CLASES_CONTROL =
  'h-9 w-full min-w-0 px-3 bg-surface-container-lowest border border-outline-variant rounded-md shadow-xs font-body-md text-body-md text-on-surface placeholder:text-outline outline-none transition-[color,box-shadow,border-color] focus-visible:border-primary-container focus-visible:ring-[3px] focus-visible:ring-primary-container/25 disabled:pointer-events-none disabled:opacity-50'

export function Input({ className = '', ...rest }) {
  return <input className={`${CLASES_CONTROL} ${className}`} {...rest} />
}

export function Select({ className = '', children, ...rest }) {
  return (
    <select className={`${CLASES_CONTROL} pr-space-sm cursor-pointer ${className}`} {...rest}>
      {children}
    </select>
  )
}

export function Textarea({ className = '', rows = 3, ...rest }) {
  return (
    <textarea
      rows={rows}
      className={`${CLASES_CONTROL} h-auto py-space-sm resize-y ${className}`}
      {...rest}
    />
  )
}

export function EmptyState({ icon = 'inbox', titulo, detalle, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-space-sm py-space-xl px-space-lg">
      <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-outline">
        <Icon name={icon} size={26} />
      </div>
      <h3 className="font-headline-sm text-headline-sm text-on-surface">{titulo}</h3>
      {detalle && (
        <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm">{detalle}</p>
      )}
      {action && <div className="mt-space-sm">{action}</div>}
    </div>
  )
}

const ColumnasTabla = createContext([])

// En el celular ocupan toda la línea de la ficha; el resto va de a dos.
const ANCHO_COMPLETO = ['Repuesto', 'Contraparte', 'Correo', 'Comentario', 'Acciones', '']

export function Table({ columnas, children, className = '', bodyRef }) {
  return (
    <div
      className={`tabla relative w-full overflow-x-auto [scrollbar-width:thin] ${className}`}
      tabIndex={0}
      role="region"
      aria-label="Tabla desplazable"
    >
      <table className="w-full caption-bottom border-collapse">
        <thead className="[&_tr]:border-b [&_tr]:border-outline-variant">
          <tr>
            {columnas.map((c) => (
              <th
                key={c.key || c.label}
                className={`h-10 px-space-sm text-left align-middle font-label-md text-label-md uppercase tracking-wider text-secondary whitespace-nowrap ${c.align === 'right' ? 'text-right' : ''}`}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={bodyRef} className="[&_tr:last-child]:border-0">
          <ColumnasTabla.Provider value={columnas}>{children}</ColumnasTabla.Provider>
        </tbody>
      </table>
    </div>
  )
}

export function Td({ children, align, className = '', etiqueta, ancho }) {
  return (
    <td
      data-label={etiqueta}
      data-ancho={ancho}
      className={`px-space-sm py-space-sm font-body-md text-body-md text-on-surface align-middle whitespace-nowrap ${align === 'right' ? 'text-right' : ''} ${className}`}
    >
      {children}
    </td>
  )
}

export function Tr({ children, onClick, className = '' }) {
  const columnas = useContext(ColumnasTabla)
  return (
    <tr
      onClick={onClick}
      className={`border-b border-outline-variant/60 transition-colors ${onClick ? 'cursor-pointer hover:bg-surface-container-low' : ''} ${className}`}
    >
      {Children.map(children, (celda, i) => {
        const label = columnas[i]?.label ?? ''
        if (!isValidElement(celda)) return celda
        return cloneElement(celda, {
          etiqueta: label && label !== 'Acciones' ? label : undefined,
          ancho: i === 0 || ANCHO_COMPLETO.includes(label) ? 'completo' : undefined,
        })
      })}
    </tr>
  )
}

export function Modal({ abierto, onClose, titulo, children, footer, ancho = 'max-w-lg' }) {
  useEffect(() => {
    if (!abierto) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [abierto, onClose])

  const quieto = sinMovimiento()
  return (
    <AnimatePresence>
      {abierto && (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center p-margin bg-[#0f172a]/60"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      initial={quieto ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={quieto ? undefined : { opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <motion.div
        className={`w-full ${ancho} max-h-[calc(100dvh-2rem)] flex flex-col bg-surface-container-lowest rounded-xl border border-outline-variant/70 shadow-level3 overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
        initial={quieto ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={quieto ? undefined : { opacity: 0, scale: 0.98, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="flex items-center justify-between gap-space-md px-space-lg h-14 shrink-0 bg-inverse-surface text-inverse-on-surface">
          <h2 className="font-headline-md text-headline-md">{titulo}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1 rounded hover:bg-white/10 transition-colors"
          >
            <Icon name="close" size={20} />
          </button>
        </header>
        <div className="p-space-lg max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-space-sm shrink-0 px-space-lg py-space-md bg-surface border-t border-outline-variant">
            {footer}
          </footer>
        )}
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Alerta({ tono = 'aviso', titulo, children, action }) {
  const estilos = {
    exito: 'bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46]',
    aviso: 'bg-[#fffbeb] border-[#fde68a] text-[#92400e]',
    error: 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]',
    info: 'bg-surface-container-low border-primary-fixed-dim text-primary',
  }
  const iconos = { exito: 'check_circle', aviso: 'priority_high', error: 'error', info: 'info' }
  return (
    <div
      className={`flex items-start justify-between gap-space-md border rounded-xl p-space-md ${estilos[tono]}`}
      role={tono === 'error' ? 'alert' : 'status'}
    >
      <div className="flex items-start gap-space-sm">
        <Icon name={iconos[tono]} size={20} className="mt-0.5 shrink-0" />
        <div>
          {titulo && (
            <p className="font-label-md text-label-md uppercase tracking-wider font-bold">
              {titulo}
            </p>
          )}
          <div className="font-body-sm text-body-sm mt-0.5">{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** Avatar con iniciales: evita depender de imágenes externas en el demo. */
export function Avatar({ nombre = '', size = 32, className = '' }) {
  const iniciales = nombre
    .replace(/^Tec\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed font-label-md font-bold shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {iniciales || '?'}
    </span>
  )
}

/** Fotografía de catálogo por categoría, con icono de respaldo si falta el archivo. */
const IMAGEN_CATEGORIA = {
  'cat-pantalla': '/repuestos/pantalla.png',
  'cat-bateria': '/repuestos/bateria.png',
  'cat-carga': '/repuestos/carga.png',
  'cat-flex': '/repuestos/flex.png',
  'cat-camara': '/repuestos/camara.png',
  'cat-integrado': '/repuestos/integrado.png',
}

const ICONO_CATEGORIA = {
  'cat-pantalla': 'smartphone',
  'cat-bateria': 'battery_full',
  'cat-carga': 'cable',
  'cat-flex': 'linked_services',
  'cat-camara': 'photo_camera',
  'cat-integrado': 'memory',
}

// Muestra un brillo en su lugar mientras descarga y luego aparece suavemente.
function Imagen({ className = '', ...rest }) {
  const [lista, setLista] = useState(false)
  return (
    <>
      {!lista && <span className="esqueleto absolute inset-0" aria-hidden="true" />}
      <img
        {...rest}
        loading="lazy"
        decoding="async"
        onLoad={() => setLista(true)}
        className={`${className} ${lista ? 'opacity-100' : 'opacity-0'}`}
      />
    </>
  )
}

export function Thumb({ categoriaId, imagenUrl, size = 40, className = '', nombre = '' }) {
  const [falla, setFalla] = useState(false)
  const src = imagenUrl ? urlImagen(imagenUrl, 160) : IMAGEN_CATEGORIA[categoriaId]

  if (!src || falla) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded bg-surface-container text-primary shrink-0 ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <Icon name={ICONO_CATEGORIA[categoriaId] || 'inventory_2'} size={size * 0.55} />
      </span>
    )
  }

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded bg-surface-container-lowest border border-outline-variant/50 overflow-hidden shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <Imagen
        src={src}
        alt={nombre || 'Fotografía del repuesto'}
        onError={() => setFalla(true)}
        className="w-full h-full object-contain transition-opacity duration-300"
        style={{ padding: size * 0.08 }}
      />
    </span>
  )
}

/** Imagen grande para fichas y detalle, con la misma proporción en toda la grilla. */
export function FotoRepuesto({ categoriaId, imagenUrl, nombre = '', className = '' }) {
  const [falla, setFalla] = useState(false)
  const src = imagenUrl ? urlImagen(imagenUrl, 800) : IMAGEN_CATEGORIA[categoriaId]
  return (
    <div
      className={`relative w-full bg-white flex items-center justify-center overflow-hidden ${className}`}
    >
      {src && !falla ? (
        <Imagen
          src={src}
          alt={nombre || 'Fotografía del repuesto'}
          onError={() => setFalla(true)}
          className="w-full h-full object-contain p-space-md transition-[transform,opacity] duration-300 group-hover:scale-105"
        />
      ) : (
        <Icon
          name={ICONO_CATEGORIA[categoriaId] || 'inventory_2'}
          size={56}
          className="text-outline-variant"
        />
      )}
    </div>
  )
}

/** Cuadro de cantidad. Con `onClick` es un botón y lo indica con una flecha. */
export function Stat({ icon, etiqueta, valor, tono = 'neutro', hint, onClick }) {
  const tonos = {
    neutro: 'text-primary bg-surface-container',
    exito: 'text-[#065f46] bg-[#ecfdf5]',
    aviso: 'text-[#92400e] bg-[#fffbeb]',
    error: 'text-[#991b1b] bg-[#fef2f2]',
  }
  const Contenedor = onClick ? 'button' : 'div'
  return (
    <Card className="flex items-center gap-space-md" padded={false}>
      <Contenedor
        {...(onClick && { type: 'button', onClick })}
        className={`flex items-center gap-space-md p-space-lg w-full h-full text-left ${
          onClick ? 'interactivo rounded-xl hover:bg-surface-container-low' : ''
        }`}
      >
        <span
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${tonos[tono]}`}
        >
          <Icon name={icon} size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-md text-label-md uppercase tracking-wider text-secondary truncate">
            {etiqueta}
          </span>
          <span className="flex items-center gap-space-xs font-headline-lg text-headline-lg text-on-surface tnum">
            {typeof valor === 'number' ? <NumberFlow value={valor} /> : valor}
            {onClick && <Icon name="arrow_downward" size={18} className="text-outline" />}
          </span>
          {hint && (
            <span className="block font-body-sm text-body-sm text-on-surface-variant sm:truncate">
              {hint}
            </span>
          )}
        </span>
      </Contenedor>
    </Card>
  )
}

export function PageHeader({ titulo, descripcion, acciones, breadcrumb }) {
  return (
    <header className="flex flex-col gap-space-sm md:flex-row md:items-end md:justify-between">
      <div>
        {breadcrumb}
        <h1 className="font-headline-xl text-headline-xl-mobile md:text-headline-xl text-on-surface">
          {titulo}
        </h1>
        {descripcion && (
          <p className="font-body-md text-body-md text-on-surface-variant mt-space-xs max-w-3xl">
            {descripcion}
          </p>
        )}
      </div>
      {acciones && <div className="flex items-center gap-space-sm flex-wrap">{acciones}</div>}
    </header>
  )
}

// --- Calificaciones -----------------------------------------------------------
const COLOR_ESTRELLA = 'text-[#d97706]'

/** Fila de 5 estrellas de solo lectura (redondea a la estrella más cercana). */
export function Estrellas({ valor = 0, size = 16, className = '' }) {
  const llenas = Math.round(valor)
  return (
    <span
      className={`inline-flex items-center ${className}`}
      role="img"
      aria-label={`${valor} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon
          key={n}
          name="star"
          size={size}
          fill={n <= llenas}
          className={n <= llenas ? COLOR_ESTRELLA : 'text-outline-variant'}
        />
      ))}
    </span>
  )
}

/** Reputación compacta: ★ 4.6 (12), o "Sin calificaciones". */
export function Reputacion({ reputacion, className = '' }) {
  if (!reputacion?.total) {
    return (
      <span className={`font-label-sm text-label-sm text-outline ${className}`}>
        Sin calificaciones
      </span>
    )
  }
  return (
    <span
      className={`inline-flex items-center gap-1 font-label-md text-label-md text-on-surface tnum ${className}`}
      title={`${reputacion.promedio} de 5 · ${reputacion.total} ${reputacion.total === 1 ? 'calificación' : 'calificaciones'}`}
    >
      <Icon name="star" size={16} fill className={COLOR_ESTRELLA} />
      {reputacion.promedio.toFixed(1)}
      <span className="text-outline font-normal">({reputacion.total})</span>
    </span>
  )
}

/** Selector de 1 a 5 estrellas para un formulario. */
export function SelectorEstrellas({ valor, onChange, size = 32 }) {
  const [hover, setHover] = useState(0)
  const mostrado = hover || valor
  const etiquetas = ['', 'Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente']
  return (
    <div className="flex items-center gap-space-sm">
      <div className="flex" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Estrellas">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={valor === n}
            aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            className="p-0.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Icon
              name="star"
              size={size}
              fill={n <= mostrado}
              className={n <= mostrado ? COLOR_ESTRELLA : 'text-outline-variant'}
            />
          </button>
        ))}
      </div>
      <span className="font-label-md text-label-md text-on-surface-variant min-w-[5rem]">
        {etiquetas[mostrado]}
      </span>
    </div>
  )
}
