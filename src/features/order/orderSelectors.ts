import { limits } from '../../config/brand'
import { categoryOf, dishes, findDish } from '../../data/catalog'
import { findSauce } from '../../data/sauces'
import type { Dish, OrderItem, Sauce } from '../../types'

/** Stock vigente en la sesión: plato → unidades */
export type StockMap = Record<string, number>

export interface OrderLine {
  lineId: string
  dish: Dish
  sauces: Sauce[]
  quantity: number
  subtotalCents: number
  /** Solo entradas vinculadas: plato de fondo al que acompaña */
  forDish?: Dish
}

/** sauceIds ya normalizados (ver normalizeSauceIds) */
export function lineIdOf(dishId: string, sauceIds: string[]): string {
  return `${dishId}|${sauceIds.join('+') || 'sin'}`
}

/** Línea de una entrada: vinculada a un plato de fondo o sola (las entradas no llevan salsa) */
export function entradaLineId(dishId: string, forLineId?: string): string {
  return forLineId ? `${dishId}|para:${forLineId}` : `${dishId}|sola`
}

/** «Ají amarillo, Mayonesa» o «Sin acompañamiento» */
export function saucesLabel(sauces: Sauce[]): string {
  return sauces.length ? sauces.map((s) => s.name).join(', ') : 'Sin acompañamiento'
}

/**
 * Líneas del pedido con precios tomados siempre del catálogo (las salsas no cuestan).
 * Cada entrada vinculada aparece justo debajo de su plato de fondo.
 */
export function orderLines(items: OrderItem[]): OrderLine[] {
  const ordered = items.flatMap((item) =>
    item.forLineId ? [] : [item, ...items.filter((i) => i.forLineId === item.lineId)],
  )
  return ordered.flatMap((item) => {
    const dish = findDish(item.dishId)
    return dish
      ? [
          {
            lineId: item.lineId,
            dish,
            sauces: item.sauceIds.flatMap((id) => {
              const sauce = findSauce(id)
              return sauce ? [sauce] : []
            }),
            quantity: item.quantity,
            subtotalCents: dish.priceCents * item.quantity,
            forDish: item.forLineId
              ? findDish(items.find((m) => m.lineId === item.forLineId)?.dishId ?? null)
              : undefined,
          },
        ]
      : []
  })
}

export function orderTotalCents(items: OrderItem[]): number {
  return orderLines(items).reduce((sum, line) => sum + line.subtotalCents, 0)
}

/** Cantidad total de platos del pedido */
export function orderCount(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0)
}

export function isEntrada(dishId: string): boolean {
  const dish = findDish(dishId)
  return dish ? categoryOf(dish) === 'entrada' : false
}

/** Platos de fondo del pedido: son los que cuentan para el máximo por pedido */
export function mainCount(items: OrderItem[]): number {
  return items.reduce((sum, i) => (isEntrada(i.dishId) ? sum : sum + i.quantity), 0)
}

/** Entradas del pedido (tienen su propio máximo) */
export function entradaCount(items: OrderItem[]): number {
  return items.reduce((sum, i) => (isEntrada(i.dishId) ? sum + i.quantity : sum), 0)
}

/** Entradas vinculadas a una línea de plato de fondo */
export function entradasFor(items: OrderItem[], mainLineId: string): number {
  return items.reduce((sum, i) => (i.forLineId === mainLineId ? sum + i.quantity : sum), 0)
}

/** ¿Esta línea de plato de fondo admite otra entrada vinculada? (una por unidad del plato) */
export function hasEntradaSlot(items: OrderItem[], mainLineId: string): boolean {
  const main = items.find((i) => i.lineId === mainLineId && !isEntrada(i.dishId))
  return !!main && entradasFor(items, mainLineId) < main.quantity
}

/** Primera línea de plato de fondo sin su entrada (al agregar una entrada desde el menú) */
export function freeMainLine(items: OrderItem[]): string | null {
  return items.find((i) => !isEntrada(i.dishId) && hasEntradaSlot(items, i.lineId))?.lineId ?? null
}

/**
 * Las entradas vinculadas siguen a su plato: si el plato se reduce o se quita, sus entradas
 * sobrantes se quitan. Las entradas pedidas solas no cambian.
 */
export function trimEntradas(items: OrderItem[]): OrderItem[] {
  const allowance = new Map(items.filter((i) => !isEntrada(i.dishId)).map((i) => [i.lineId, i.quantity]))
  return items
    .map((line) => {
      if (!line.forLineId) return line
      const left = allowance.get(line.forLineId) ?? 0
      const keep = Math.min(left, line.quantity)
      allowance.set(line.forLineId, left - keep)
      return { ...line, quantity: keep }
    })
    .filter((i) => i.quantity > 0)
}

/** Unidades de un plato en el pedido, sumando todas sus salsas */
export function quantityOf(items: OrderItem[], dishId: string): number {
  return items.reduce((sum, i) => (i.dishId === dishId ? sum + i.quantity : sum), 0)
}

export function stockOf(stock: StockMap, dishId: string): number {
  return stock[dishId] ?? 0
}

const byName = new Intl.Collator('es', { sensitivity: 'base' })

/**
 * Orden del menú: primero los sugeridos, luego el resto en orden alfabético y al final los
 * agotados (también alfabéticos). Usa el stock de la sesión: un plato que se agota durante la
 * demo pasa al final.
 */
export function catalogOrder(dishes: Dish[], stock: StockMap): Dish[] {
  const rank = (d: Dish) => (stockOf(stock, d.id) <= 0 ? 2 : d.featured ? 0 : 1)
  return [...dishes].sort((a, b) => rank(a) - rank(b) || byName.compare(a.name, b.name))
}

export type AddBlock = 'soldOut' | 'stock' | 'order' | 'entradaOrder' | 'lineEntrada'

/**
 * Por qué no se puede agregar otra unidad de un plato (o null si se puede).
 * La usan el reducer (guarda) y la interfaz (mensaje), así nunca discrepan.
 * Platos de fondo y entradas tienen cada uno su máximo por pedido.
 */
export function addBlockReason(items: OrderItem[], stock: StockMap, dishId: string): AddBlock | null {
  const available = stockOf(stock, dishId)
  if (available <= 0) return 'soldOut'
  if (quantityOf(items, dishId) >= available) return 'stock'
  if (isEntrada(dishId)) return entradaCount(items) >= limits.maxEntradasPerOrder ? 'entradaOrder' : null
  return mainCount(items) >= limits.maxPerOrder ? 'order' : null
}

/** Por qué no se puede sumar una unidad a una línea concreta (el «+» del resumen) */
export function lineBlockReason(items: OrderItem[], stock: StockMap, lineId: string): AddBlock | null {
  const line = items.find((i) => i.lineId === lineId)
  if (!line) return 'soldOut'
  const reason = addBlockReason(items, stock, line.dishId)
  if (reason || !line.forLineId) return reason
  return hasEntradaSlot(items, line.forLineId) ? null : 'lineEntrada'
}

/** Entradas que se pueden ofrecer para una línea de plato de fondo («¿Deseas agregar una entrada?») */
export function offerableEntradas(items: OrderItem[], stock: StockMap, mainLineId: string): Dish[] {
  if (!hasEntradaSlot(items, mainLineId)) return []
  return dishes.filter((d) => categoryOf(d) === 'entrada' && addBlockReason(items, stock, d.id) === null)
}

export const blockMessages: Record<AddBlock, string> = {
  soldOut: 'Este plato está agotado.',
  stock: 'Has alcanzado la cantidad disponible de este plato.',
  order: `Llegaste al máximo de ${limits.maxPerOrder} platos de fondo por pedido.`,
  entradaOrder: `Llegaste al máximo de ${limits.maxEntradasPerOrder} entradas por pedido.`,
  lineEntrada: 'Ese plato de fondo ya tiene su entrada.',
}

export function pluralPlatos(count: number): string {
  return count === 1 ? '1 plato' : `${count} platos`
}

/** «2 platos + 1 entrada»: las entradas se cuentan aparte de los platos de fondo */
export function orderCountLabel(items: OrderItem[]): string {
  const mains = mainCount(items)
  const entradas = entradaCount(items)
  const e = entradas === 1 ? '1 entrada' : `${entradas} entradas`
  if (entradas === 0) return pluralPlatos(mains)
  if (mains === 0) return e
  return `${pluralPlatos(mains)} + ${e}`
}
