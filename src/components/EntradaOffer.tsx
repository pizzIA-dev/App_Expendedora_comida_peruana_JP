import { Check, Gift } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { findDish } from '../data/catalog'
import { useOrder } from '../features/order/OrderContext'
import { offerableEntradas } from '../features/order/orderSelectors'
import { Button } from './Button'

/**
 * «¿Deseas tu entrada gratis?»: aparece después de agregar un plato de fondo si hay una entrada
 * disponible. «No, gracias» sigue con el pedido sin entrada. Vive en App porque el plato también
 * se agrega desde el detalle, que se cierra al agregar.
 */
export function EntradaOffer() {
  const { state, dispatch } = useOrder()
  const ref = useRef<HTMLDialogElement>(null)
  const mainLineId = state.entradaOfferFor
  const main = findDish(state.items.find((i) => i.lineId === mainLineId)?.dishId ?? null)
  const options = main && mainLineId ? offerableEntradas(state.items, state.stock, mainLineId) : []
  const open = options.length > 0
  const [chosen, setChosen] = useState<string | null>(null)
  const selected = options.find((d) => d.id === chosen) ?? options[0]

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setChosen(null)
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  const decline = () => dispatch({ type: 'DECLINE_ENTRADA' })

  return (
    <dialog
      ref={ref}
      aria-labelledby="entrada-title"
      aria-describedby="entrada-desc"
      onCancel={(e) => {
        e.preventDefault()
        decline()
      }}
      className="m-auto w-[min(94vw,40rem)] rounded-[2rem] bg-white p-5 text-ink shadow-2xl open:animate-pop kiosk:p-7"
    >
      {main && selected && (
        <>
          <div className="flex items-start gap-4">
            <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-ink">
              <Gift className="size-8" />
            </span>
            <div>
              <h2 id="entrada-title" className="text-[1.6rem] font-extrabold text-brand kiosk:text-[1.9rem]">
                ¿Deseas tu entrada gratis?
              </h2>
              <p id="entrada-desc" className="mt-1 text-[1.05rem] text-ink-soft">
                Tu <strong className="text-ink">{main.name}</strong> viene con una entrada de regalo.
              </p>
            </div>
          </div>

          <ul className="mt-4 grid gap-3" role={options.length > 1 ? 'radiogroup' : undefined} aria-label="Entradas disponibles">
            {options.map((entrada) => {
              const checked = entrada.id === selected.id
              return (
                <li key={entrada.id}>
                  <button
                    type="button"
                    role={options.length > 1 ? 'radio' : undefined}
                    aria-checked={options.length > 1 ? checked : undefined}
                    onClick={() => setChosen(entrada.id)}
                    className={`flex w-full items-center gap-4 overflow-hidden rounded-[1.6rem] border-2 p-2 pr-5 text-left transition ${
                      checked ? 'border-brand bg-mint-soft' : 'border-line bg-white hover:border-brand'
                    }`}
                  >
                    <img src={entrada.image} alt="" className="h-24 w-28 shrink-0 rounded-[1.2rem] object-cover kiosk:h-28 kiosk:w-36" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[1.35rem] font-extrabold text-brand">{entrada.name}</span>
                      <span className="mt-0.5 block text-[0.98rem] leading-snug text-ink-soft">{entrada.shortDescription}</span>
                      <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-0.5 text-[0.95rem] font-bold text-brand">
                        <Check aria-hidden className="size-4" strokeWidth={3} /> Gratis
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <Button onClick={decline}>No, gracias</Button>
            <Button
              variant="primary"
              autoFocus
              onClick={() => dispatch({ type: 'ACCEPT_ENTRADA', dishId: selected.id })}
            >
              <Gift aria-hidden className="size-6" />
              Sí, agregar entrada
            </Button>
          </div>
        </>
      )}
    </dialog>
  )
}
