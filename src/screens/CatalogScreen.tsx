import { ArrowLeft, ChevronRight, Plus, ShoppingBasket, Sparkles, Star, Utensils } from 'lucide-react'
import { useState } from 'react'
import { ActionBar } from '../components/ActionBar'
import { AvailabilityBadge } from '../components/AvailabilityBadge'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { QuantityControl } from '../components/QuantityControl'
import { ScreenTitle } from '../components/ScreenTitle'
import { categoryOf, dishes, formatSoles, priceLabel, sections } from '../data/catalog'
import { useOrder } from '../features/order/OrderContext'
import { limits } from '../config/brand'
import { catalogOrder, entradaCount, mainCount, orderCount, orderTotalCents, quantityOf, stockOf } from '../features/order/orderSelectors'
import { useAddDish } from '../features/order/useAddDish'

export function CatalogScreen() {
  const { state, dispatch } = useOrder()
  const [confirmExit, setConfirmExit] = useState(false)
  const { addDish, isBlocked, ui: addDishUi } = useAddDish()
  const count = orderCount(state.items)
  const total = orderTotalCents(state.items)
  // El máximo por pedido cuenta solo platos de fondo; las entradas son un regalo aparte
  const mains = mainCount(state.items)
  const entradas = entradaCount(state.items)
  const section = state.catalogSection
  const visible = catalogOrder(
    dishes.filter((d) => categoryOf(d) === section),
    state.stock,
  )

  const goHome = () => {
    // Solo se pide confirmación si hay un pedido que se descartaría
    if (count > 0) setConfirmExit(true)
    else dispatch({ type: 'RESET' })
  }

  return (
    <>
      <ScreenTitle
        icon={Utensils}
        title={
          <>
            Elige tu <span className="underline-accent">plato</span>
          </>
        }
        subtitle="Agrega uno o varios platos."
        aside={
          <div role="tablist" aria-label="Secciones del menú" className="flex gap-1.5 rounded-full border border-line bg-white p-1.5">
            {sections.map((s) => {
              const selected = s.id === section
              const n = dishes.filter((d) => categoryOf(d) === s.id).length
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  id={`tab-${s.id}`}
                  aria-selected={selected}
                  aria-controls="catalog-list"
                  onClick={() => dispatch({ type: 'SHOW_SECTION', section: s.id })}
                  className={`flex min-h-[max(3rem,48px)] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 font-display sm:flex-none sm:px-5 text-[1.1rem] font-bold transition kiosk:text-[1.2rem] ${
                    selected ? 'bg-brand text-white shadow-cta' : 'text-brand hover:bg-mint-soft'
                  }`}
                >
                  {s.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.85rem] ${selected ? 'bg-white/20' : 'bg-mint'}`}
                  >
                    {n}
                  </span>
                </button>
              )
            })}
          </div>
        }
      />

      {/* En kiosco la grilla desplaza en vertical. Cada fila mide el alto visible menos un poco,
          así la tarjeta entera (con sus botones) siempre cabe y la fila siguiente asoma para que
          se note que hay más platos. El padding evita recortar el anillo de selección. */}
      <ul
        id="catalog-list"
        role="tabpanel"
        aria-labelledby={`tab-${section}`}
        className="catalog-scroll mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 kiosk:-mx-2 kiosk:min-h-0 kiosk:flex-1 kiosk:auto-rows-[minmax(calc(100%_-_1.75rem),auto)] kiosk:grid-cols-5 kiosk:gap-4 kiosk:overflow-y-auto kiosk:overscroll-contain kiosk:px-2 kiosk:pt-1 kiosk:pb-3"
      >
        {visible.map((dish) => {
          const quantity = quantityOf(state.items, dish.id)
          const inOrder = quantity > 0
          const stock = stockOf(state.stock, dish.id)
          const soldOut = stock <= 0
          return (
            <li
              key={dish.id}
              className={`flex flex-col overflow-hidden rounded-[1.6rem] border bg-white shadow-card ${
                inOrder ? 'border-brand ring-3 ring-brand/25' : 'border-line'
              }`}
            >
              {/* En kiosco la foto ocupa el espacio que deja el texto: se agranda en pantallas altas */}
              <div className="relative h-32 sm:h-40 kiosk:h-auto kiosk:min-h-[5rem] kiosk:flex-1">
                <img
                  src={dish.image}
                  alt={dish.imageAlt}
                  className="absolute inset-0 size-full object-cover"
                />
                {/* Agotado: la foto se mantiene a color, solo con un velo claro */}
                {soldOut && <span aria-hidden className="absolute inset-0 bg-white/35" />}
                {dish.featured ? (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[0.85rem] font-bold text-ink">
                    <Star aria-hidden className="size-4 fill-current" /> Sugerencia
                  </span>
                ) : (
                  dish.isNew && (
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[0.85rem] font-bold text-ink">
                      <Sparkles aria-hidden className="size-4" /> Nuevo
                    </span>
                  )
                )}
                <AvailabilityBadge
                  stock={stock}
                  className={`absolute bottom-2.5 left-2.5 shadow-card ${soldOut ? '' : 'bg-white'}`}
                />
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3 kiosk:flex-none kiosk:p-3.5">
                <div className="flex flex-col items-start gap-1">
                  <h2 className="text-[1.2rem] font-bold text-brand kiosk:text-[1.35rem]">{dish.name}</h2>
                  <span className="rounded-full bg-mint px-3 py-0.5 font-display text-[1.15rem] font-extrabold text-brand">
                    {categoryOf(dish) === 'entrada' ? 'Gratis con tu plato' : priceLabel(dish.priceCents)}
                  </span>
                </div>
                <p className="hidden text-[0.92rem] leading-snug text-ink-soft sm:line-clamp-2 kiosk:min-h-[2.5em]">
                  {dish.shortDescription}
                </p>
                {/* Empuja los botones al fondo para que queden alineados entre tarjetas */}
                <span aria-hidden className="mt-auto" />

                {inOrder ? (
                  <QuantityControl
                    dishName={dish.name}
                    quantity={quantity}
                    incrementBlocked={isBlocked(dish.id)}
                    onDecrement={() => dispatch({ type: 'DECREMENT_DISH', dishId: dish.id })}
                    onIncrement={() => addDish(dish)}
                  />
                ) : (
                  <Button
                    variant="primary"
                    className="w-full px-3 shadow-none"
                    disabled={soldOut}
                    aria-label={soldOut ? `${dish.name} está agotado` : `Agregar ${dish.name} al pedido`}
                    onClick={() => addDish(dish)}
                  >
                    {!soldOut ? (
                      <>
                        <Plus aria-hidden className="size-5" strokeWidth={3} />
                        Agregar
                      </>
                    ) : (
                      'Agotado'
                    )}
                  </Button>
                )}

                <button
                  type="button"
                  aria-label={`Ver detalles de ${dish.name}`}
                  onClick={() => dispatch({ type: 'VIEW_DISH', dishId: dish.id })}
                  className="flex min-h-[max(2.75rem,44px)] items-center justify-center gap-1 rounded-full font-display text-[1rem] font-bold text-brand underline decoration-line decoration-2 underline-offset-4 hover:bg-mint-soft hover:decoration-brand"
                >
                  Ver detalles
                  <ChevronRight aria-hidden className="size-4" strokeWidth={3} />
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {/* Móvil: con varios platos la lista es larga; el acceso al pedido queda fijo abajo */}
      {count > 0 && (
        <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur kiosk:hidden">
          <Button variant="primary" size="lg" className="w-full" onClick={() => dispatch({ type: 'GO_TO_SUMMARY' })}>
            <ShoppingBasket aria-hidden className="size-7" />
            <span className="flex flex-col items-start leading-tight">
              Ver mi pedido
              <span className="text-[0.95rem] font-semibold opacity-90">
                {mains} de {limits.maxPerOrder} platos · {formatSoles(total)}
              </span>
            </span>
            <ChevronRight aria-hidden className="ml-auto size-7" strokeWidth={3} />
          </Button>
        </div>
      )}

      <ActionBar
        left={
          <Button onClick={goHome} className="whitespace-nowrap">
            <ArrowLeft aria-hidden className="size-5" strokeWidth={2.6} />
            Volver al inicio
          </Button>
        }
        right={
          // En móvil, con pedido, la barra fija de arriba ya ofrece «Ver mi pedido»
          <div className={count > 0 ? 'hidden kiosk:contents' : 'contents'}>
            <p id="order-hint" aria-live="polite" className="text-[1.05rem] font-semibold text-ink-soft kiosk:whitespace-nowrap">
              {section === 'entrada' ? (
                mains > 0 ? (
                  <>
                    Entradas gratis: <strong className="text-brand">{entradas} de {mains}</strong> · una por plato de fondo
                  </>
                ) : (
                  'Gratis: una entrada por cada plato de fondo.'
                )
              ) : count > 0 ? (
                <>
                  Tu pedido: <strong className="text-brand">{mains} de {limits.maxPerOrder} platos</strong> ·{' '}
                  <strong className="text-brand">{formatSoles(total)}</strong>
                </>
              ) : (
                `Agrega hasta ${limits.maxPerOrder} platos por pedido.`
              )}
            </p>
            <Button
              variant="primary"
              size="lg"
              disabled={count === 0}
              aria-describedby="order-hint"
              onClick={() => dispatch({ type: 'GO_TO_SUMMARY' })}
            >
              <ShoppingBasket aria-hidden className="size-7" />
              Ver mi pedido
              <ChevronRight aria-hidden className="size-7" strokeWidth={3} />
            </Button>
          </div>
        }
      />

      <ConfirmDialog
        open={confirmExit}
        title="¿Volver al inicio?"
        description="Se descartarán los platos que agregaste a tu pedido."
        confirmLabel="Sí, descartar"
        cancelLabel="Seguir eligiendo"
        onConfirm={() => dispatch({ type: 'RESET' })}
        onCancel={() => setConfirmExit(false)}
      />
      {addDishUi}
    </>
  )
}
