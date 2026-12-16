// Área da Jenifer: lista os pedidos da loja, do mais novo para o
// mais antigo, com os detalhes e a troca de status.
//
// Quem pode ver todos os pedidos é controlado no banco pelas
// políticas de RLS em supabase/setup.sql: só o e-mail da Jenifer
// lê e atualiza todos os pedidos. Uma cliente comum que abrir
// esta página vê apenas os próprios pedidos, se tiver algum.

import { useEffect, useState } from 'react'
import { ORDER_STATUSES, formatPhone, supabase } from './supabase'
import type { Order, OrderStatus, User } from './supabase'

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(value: string) {
  const parts = value.split('-')
  if (parts.length !== 3) return value
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export default function OrdersAdmin({
  user,
  onOpenLogin,
  onSignOut,
}: {
  user: User | null
  onOpenLogin: () => void
  onSignOut: () => void
}) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  useEffect(() => {
    if (!supabase || !user) return
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      const { data, error: loadError } = await supabase!
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
      if (cancelled) return
      setLoading(false)
      if (loadError) {
        setError(
          'Não foi possível carregar os pedidos. Confira se você entrou com o e-mail da loja e tente atualizar a página.',
        )
        return
      }
      setOrders((data ?? []) as Order[])
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user])

  async function changeStatus(order: Order, status: OrderStatus) {
    if (!supabase) return
    setUpdatingId(order.id)
    setError('')
    const { error: updateError } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', order.id)
    setUpdatingId(null)
    if (updateError) {
      setError(
        'Não foi possível mudar o status deste pedido. Confira se você entrou com o e-mail da loja.',
      )
      return
    }
    setOrders((previous) =>
      previous.map((item) =>
        item.id === order.id ? { ...item, status } : item,
      ),
    )
  }

  return (
    <div className="min-h-screen bg-creme-50 text-tinta-900">
      <header className="border-b border-oliva-200 bg-creme-50">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <a href="#topo" className="font-display text-2xl font-bold text-oliva-800">
            Jenifer Feito Flor
          </a>
          <div className="flex items-center gap-3">
            <a
              href="#topo"
              className="rounded-lg border border-oliva-300 bg-white px-3 py-2 text-sm font-bold text-oliva-800 hover:bg-oliva-100"
            >
              Voltar para a loja
            </a>
            {user && (
              <button
                onClick={onSignOut}
                className="rounded-lg bg-oliva-600 px-3 py-2 text-sm font-bold text-white hover:bg-oliva-700"
              >
                Sair
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-oliva-900">
          Pedidos da loja
        </h1>

        {!supabase ? (
          <p className="mt-4 rounded-xl border border-oliva-200 bg-white p-5 text-tinta-600">
            Os pedidos online ainda estão sendo ativados. Assim que a loja
            ligar o sistema de pedidos, eles aparecem aqui.
          </p>
        ) : !user ? (
          <div className="mt-4 rounded-xl border border-oliva-200 bg-white p-5">
            <p className="text-tinta-600">
              Entre com o e-mail da loja para ver os pedidos recebidos.
            </p>
            <button
              onClick={onOpenLogin}
              className="mt-4 rounded-lg bg-oliva-600 px-5 py-3 font-bold text-white hover:bg-oliva-700"
            >
              Entrar com link no e-mail
            </button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-tinta-600">
              Você entrou como {user.email}. Os pedidos mais novos aparecem
              primeiro.
            </p>

            {error && (
              <p
                className="mt-4 rounded-lg bg-creme-200 p-3 text-sm font-bold text-oliva-900"
                aria-live="polite"
              >
                {error}
              </p>
            )}

            {loading ? (
              <p className="mt-6 text-tinta-600">Carregando os pedidos.</p>
            ) : orders.length === 0 ? (
              <p className="mt-6 rounded-xl border border-oliva-200 bg-white p-5 text-tinta-600">
                Nenhum pedido para mostrar nesta conta. Se você é a Jenifer,
                confira se entrou com o e-mail da loja. Se entrou com outro
                e-mail, saia e entre com o e-mail certo.
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {orders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-xl border border-oliva-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-bold text-oliva-900">
                          Pedido {order.id}
                        </h2>
                        <p className="text-sm text-tinta-600">
                          {formatDateTime(order.created_at)}
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-sm font-bold text-oliva-800">
                        Status
                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(event) =>
                            changeStatus(
                              order,
                              event.target.value as OrderStatus,
                            )
                          }
                          className="rounded-lg border border-oliva-300 bg-white p-2"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
                      <div>
                        <p className="font-bold text-oliva-900">Cliente</p>
                        <p className="text-tinta-600">{order.customer_name}</p>
                        <p className="text-tinta-600">
                          Telefone {formatPhone(order.customer_phone)}
                        </p>
                        <p className="text-tinta-600">{order.customer_email}</p>
                      </div>
                      <div>
                        <p className="font-bold text-oliva-900">Entrega</p>
                        <p className="text-tinta-600">{order.delivery_type}</p>
                        {order.street && (
                          <p className="text-tinta-600">
                            {order.street}, {order.address_number}
                            {order.complement ? `, ${order.complement}` : ''},{' '}
                            {order.district}, {order.city}, {order.uf}
                            {order.cep ? `, CEP ${order.cep}` : ''}
                          </p>
                        )}
                        {order.needed_date && (
                          <p className="text-tinta-600">
                            Data que precisa: {formatDate(order.needed_date)}
                          </p>
                        )}
                      </div>
                    </div>

                    <ul className="mt-3 border-t border-oliva-200 pt-3 text-sm">
                      {order.items.map((item) => (
                        <li
                          key={item.product_id}
                          className="flex justify-between gap-3 py-1 text-tinta-600"
                        >
                          <span>
                            {item.quantity}x {item.name}
                          </span>
                          <span>{money(item.price * item.quantity)}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-2 space-y-1 border-t border-oliva-200 pt-3 text-sm">
                      <p className="flex justify-between text-tinta-600">
                        <span>Subtotal</span>
                        <span>{money(order.subtotal)}</span>
                      </p>
                      {order.discount > 0 && (
                        <p className="flex justify-between font-bold text-oliva-700">
                          <span>Desconto {order.coupon_code}</span>
                          <span>- {money(order.discount)}</span>
                        </p>
                      )}
                      <p className="flex justify-between text-tinta-600">
                        <span>Frete ({order.shipping_label})</span>
                        <span>
                          {order.shipping_price === null
                            ? 'A calcular'
                            : money(order.shipping_price)}
                        </span>
                      </p>
                      <p className="flex justify-between text-base font-bold text-oliva-900">
                        <span>Total</span>
                        <span>{money(order.total)}</span>
                      </p>
                    </div>

                    {order.notes && (
                      <p className="mt-3 rounded-lg bg-oliva-100 p-3 text-sm text-oliva-900">
                        Observações da cliente: {order.notes}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
