/** Sección del menú: platos de fondo o entradas */
export type DishCategory = 'fondo' | 'entrada'

export interface Dish {
  id: string
  name: string
  /** Sección del menú; sin valor = plato de fondo */
  category?: DishCategory
  /** Texto corto para la tarjeta del catálogo */
  shortDescription: string
  description: string
  image: string
  imageAlt: string
  /** El dinero se guarda siempre en céntimos */
  priceCents: number
  /** Unidades disponibles al iniciar la demo; 0 = agotado */
  stock: number
  featured?: boolean
  /** Muestra la etiqueta «Nuevo» */
  isNew?: boolean
  portion: string
  ingredients: string[]
  allergens: string[]
  /** Dato ficticio para la simulación */
  preparation: string
  /** Dato ilustrativo para la simulación */
  storage: string
  /** Estado de revisión del contenido alimentario */
  contentStatus: 'provisional' | 'revisado'
}

export interface Sauce {
  id: string
  name: string
  /** Foto de la salsa (public/images/salsas) */
  image: string
}

/**
 * Una línea del pedido = un plato con una combinación concreta de salsas.
 * El mismo plato con otra combinación ocupa otra línea.
 */
export interface OrderItem {
  lineId: string
  dishId: string
  /** Salsas elegidas, sin repetir y en el orden del catálogo de salsas; vacío = sin acompañamiento */
  sauceIds: string[]
  quantity: number
  /**
   * Solo entradas: línea del plato de fondo al que acompaña (como máximo una entrada por unidad de
   * ese plato). Sin valor = entrada pedida sola.
   */
  forLineId?: string
}

export type Screen =
  | 'welcome'
  | 'catalog'
  | 'detail'
  | 'summary'
  | 'heating'
  | 'payment'
  | 'warming'
  | 'delivery'
  | 'feedback'

/** Preparación elegida antes de pagar: calentar en la máquina o recibir sin calentar */
export type HeatingChoice = 'heat' | 'none'

export type PaymentMethod = 'wallet' | 'card'

export type PaymentStatus = 'idle' | 'processing' | 'approved'
