import type { Dish, DishCategory } from '../types'
import raw from './dishes.json'

export const dishes = raw as Dish[]

/** Secciones del menú, en el orden de las pestañas */
export const sections: { id: DishCategory; label: string }[] = [
  { id: 'fondo', label: 'Platos de fondo' },
  { id: 'entrada', label: 'Entradas' },
]

export function categoryOf(dish: Dish): DishCategory {
  return dish.category ?? 'fondo'
}

export function findDish(id: string | null): Dish | undefined {
  return id ? dishes.find((d) => d.id === id) : undefined
}

/** Precio para mostrar: «Gratis» si no cuesta (entradas), si no S/ 0.00 */
export function priceLabel(cents: number): string {
  return cents === 0 ? 'Gratis' : formatSoles(cents)
}

/** S/ 16.00 a partir de céntimos */
export function formatSoles(cents: number): string {
  return `S/ ${(cents / 100).toFixed(2)}`
}
