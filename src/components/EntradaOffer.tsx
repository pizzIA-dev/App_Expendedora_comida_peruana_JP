import { Check, Salad } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { findDish, formatSoles } from '../data/catalog'
import { useOrder } from '../features/order/OrderContext'
import { offerableEntradas } from '../features/order/orderSelectors'
import { Button } from './Button'

/**
 * «¿Deseas agregar una entrada?»: aparece cada vez que se suma un plato de fondo sin su entrada y
 * desde el «¿Se te olvidó la entrada?» de ese plato en el resumen. La entrada elegida queda
 * vinculada a ese plato y se paga aparte. «No, gracias» sigue con el pedido sin entrada. Vive en App porque el plato
 * también se agrega desde el detalle, que se cierra al agregar.
 */
export function EntradaOffer() {
  const { state, dispatch } = useOrder()
  const ref = useRef<HTMLDialogElement>(null)
  const offer = state.entradaOffer
  const main = findDish(state.items.find((i) => i.lineId === offer?.mainLineId)?.dishId ?? null)
  const options = offer && main ? offerableEntradas(state.items, state.stock, offer.mainLineId) : []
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
      className="m-auto w-[min(94vw,42rem)] rounded-[2rem] bg-white p-5 text-ink shadow-2xl open:animate-pop kiosk:p-7"
    >
      {selected && (
        <>
          <div className="flex items-start gap-4">
            <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-ink">
              <Salad className="size-8" />
            </span>
            <div>
              <h2 id="entrada-title" className="text-[1.6rem] font-extrabold text-brand kiosk:text-[1.9rem]">
                ¿Deseas agregar una entrada?
              </h2>
              <p id="entrada-desc" className="mt-1 text-[1.05rem] text-ink-soft">
                Acompaña tu <strong className="text-ink">{main?.name}</strong> con una entrada.
              </p>
            </div>
          </div>

          <ul role="radiogroup" aria-label="Entradas disponibles" className="mt-4 grid gap-3">
            {options.map((entrada) => {
              const checked = entrada.id === selected.id
              return (
                <li key={entrada.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => setChosen(entrada.id)}
                    className={`relative flex w-full items-center gap-4 overflow-hidden rounded-[1.6rem] border-2 p-2 pr-14 text-left transition ${
                      checked ? 'border-brand bg-mint-soft' : 'border-line bg-white hover:border-brand'
                    }`}
                  >
                    <img src={entrada.image} alt="" className="h-20 w-24 shrink-0 rounded-[1.2rem] object-cover kiosk:h-24 kiosk:w-32" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[1.3rem] font-extrabold text-brand">{entrada.name}</span>
                      <span className="mt-0.5 block text-[0.95rem] leading-snug text-ink-soft">{entrada.shortDescription}</span>
                      <span className="mt-1.5 inline-block rounded-full bg-mint px-3 py-0.5 font-display text-[1.05rem] font-extrabold text-brand">
                        {formatSoles(entrada.priceCents)}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={`absolute top-1/2 right-4 grid size-8 -translate-y-1/2 place-items-center rounded-full border-2 ${
                        checked ? 'border-brand bg-brand text-white' : 'border-ink-soft/50 bg-white'
                      }`}
                    >
                      {checked && <Check className="size-5" strokeWidth={3.4} />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <Button onClick={decline}>No, gracias</Button>
            <Button variant="primary" autoFocus onClick={() => dispatch({ type: 'ACCEPT_ENTRADA', dishId: selected.id })}>
              Agregar {selected.name.toLowerCase()} · {formatSoles(selected.priceCents)}
            </Button>
          </div>
        </>
      )}
    </dialog>
  )
}
