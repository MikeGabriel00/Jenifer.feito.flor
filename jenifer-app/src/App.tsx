import { useEffect, useMemo, useState } from 'react'
import { products } from './products'
import type { Product } from './products'
import { WHATSAPP_NUMBER } from './config'
import heroImage from './assets/hero.png'

const CART_STORAGE_KEY = 'jenifer-feito-flor:carrinho'

type DeliveryType = 'Retirada' | 'Entrega'

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function loadCart(): Record<number, number> {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return {}
    const cart: Record<number, number> = {}
    for (const [key, value] of Object.entries(parsed)) {
      const id = Number(key)
      if (Number.isInteger(id) && typeof value === 'number' && value > 0) {
        cart[id] = Math.floor(value)
      }
    }
    return cart
  } catch {
    return {}
  }
}

export default function App() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todas')
  const [cart, setCart] = useState<Record<number, number>>(loadCart)
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('Retirada')
  const [notes, setNotes] = useState('')
  const [checkoutError, setCheckoutError] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
    }
  }, [cart])

  useEffect(() => {
    if (!selectedProduct) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedProduct(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedProduct])

  const categories = ['Todas', ...new Set(products.map((product) => product.category))]

  const visible = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === 'Todas' || product.category === category
      return matchesSearch && matchesCategory
    })
  }, [search, category])

  const cartItems = products.filter((product) => cart[product.id])
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0)
  const total = products.reduce((sum, product) => sum + product.price * (cart[product.id] || 0), 0)

  function add(id: number, amount = 1) {
    setCart((previous) => {
      const next = { ...previous }
      const quantity = (next[id] || 0) + amount
      if (quantity <= 0) {
        delete next[id]
      } else {
        next[id] = quantity
      }
      return next
    })
  }

  function checkout() {
    if (count === 0) return
    if (!WHATSAPP_NUMBER) {
      setCheckoutError('O WhatsApp da loja ainda não foi configurado. Preencha o número em src/config.ts para enviar o pedido.')
      return
    }
    setCheckoutError('')
    const lines = cartItems.map((product) => `${cart[product.id]}x ${product.name}: ${money(product.price * cart[product.id])}`)
    const message = [
      'Olá! Quero fazer um pedido na Jenifer Feito Flor.',
      '',
      ...lines,
      '',
      `Total dos produtos: ${money(total)}`,
      '',
      `Nome: ${customerName.trim() || 'Não informado'}`,
      `Tipo: ${deliveryType}`,
      ...(notes.trim() ? [`Observações: ${notes.trim()}`] : []),
      '',
      'Gostaria de confirmar a disponibilidade e a entrega.',
    ].join('\n')
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank')
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-blue-700 p-4 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Jenifer Feito Flor</h1>
            <p className="text-sm">Carinho em cada detalhe</p>
          </div>
          <button onClick={() => setCartOpen(!cartOpen)} className="rounded-lg bg-orange-500 px-4 py-3 font-bold">Carrinho ({count})</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">
        <section className="my-5 flex flex-col items-center gap-6 rounded-2xl bg-blue-100 p-6 sm:flex-row">
          <div className="flex-1">
            <h2 className="text-3xl font-bold">Presentes feitos à mão</h2>
            <p className="my-3">Flores e artesanatos para momentos especiais.</p>
            <a href="#produtos" className="inline-block rounded-lg bg-orange-500 px-5 py-3 font-bold text-white">Ver produtos</a>
          </div>
          <img src={heroImage} alt="Ilustração da Jenifer Feito Flor" className="w-40 shrink-0 sm:w-52" />
        </section>
        <div className="flex flex-wrap gap-3">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar produto" aria-label="Buscar produto" className="min-w-0 flex-1 rounded-lg border bg-white p-3" />
          <button onClick={() => setCartOpen(!cartOpen)} className="rounded-lg bg-orange-500 px-4 py-3 font-bold text-white">Ver carrinho</button>
        </div>
        <div className="my-4 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button key={item} onClick={() => setCategory(item)} className={`rounded-full px-4 py-2 ${category === item ? 'bg-blue-700 text-white' : 'bg-white text-slate-700'}`}>{item}</button>
          ))}
        </div>
        {cartOpen && (
          <section className="my-5 rounded-xl border bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Seu carrinho</h2>
              <button onClick={() => setCartOpen(false)} className="rounded-lg border px-3 py-2">Fechar</button>
            </div>
            {!WHATSAPP_NUMBER && (
              <p className="mt-4 rounded-lg bg-amber-100 p-3 text-sm font-bold text-amber-800">O WhatsApp da loja ainda não foi configurado, então o pedido não pode ser enviado por enquanto. Preencha o número em src/config.ts para ativar o envio.</p>
            )}
            {cartItems.map((product) => (
              <div key={product.id} className="flex items-center gap-3 border-b py-3">
                <span className="min-w-0 flex-1">{product.name}<span className="block text-sm text-slate-500">{money(product.price)} cada</span></span>
                <button aria-label={`Remover uma unidade de ${product.name}`} onClick={() => add(product.id, -1)} className="rounded border px-3 py-2">-</button>
                <span>{cart[product.id]}</span>
                <button aria-label={`Adicionar uma unidade de ${product.name}`} onClick={() => add(product.id)} className="rounded border px-3 py-2">+</button>
              </div>
            ))}
            {count === 0 && <p className="py-4 text-slate-500">Seu carrinho está vazio.</p>}
            <p className="mt-4 text-lg font-bold">Total dos produtos: {money(total)}</p>
            {count > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block"><span className="text-sm font-bold">Seu nome</span><input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Digite seu nome" className="mt-1 w-full rounded-lg border bg-white p-3" /></label>
                <label className="block"><span className="text-sm font-bold">Retirada ou entrega</span><select value={deliveryType} onChange={(event) => setDeliveryType(event.target.value as DeliveryType)} className="mt-1 w-full rounded-lg border bg-white p-3"><option value="Retirada">Retirada</option><option value="Entrega">Entrega</option></select></label>
                <label className="block sm:col-span-2"><span className="text-sm font-bold">Observações</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ex.: data que precisa, cartão com mensagem, preferência de cores" rows={3} className="mt-1 w-full rounded-lg border bg-white p-3" /></label>
              </div>
            )}
            <button onClick={checkout} disabled={count === 0} className="mt-3 w-full rounded-lg bg-orange-500 p-3 font-bold text-white disabled:opacity-50">Continuar com o pedido</button>
            {checkoutError && <p className="mt-3 rounded-lg bg-amber-100 p-3 text-sm font-bold text-amber-800">{checkoutError}</p>}
          </section>
        )}
        <section id="produtos" className="mt-8">
          <h2 className="mb-4 text-2xl font-bold">Nossos produtos</h2>
          {visible.length === 0 ? (
            <p className="text-slate-500">Nenhum produto encontrado para essa busca.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {visible.map((product) => (
                <article key={product.id} onClick={() => setSelectedProduct(product)} className="cursor-pointer overflow-hidden rounded-xl border bg-white">
                  <img src={product.image} alt={product.name} loading="lazy" className="aspect-square w-full object-contain" />
                  <div className="p-3">
                    <p className="text-xs text-blue-700">{product.availability}</p>
                    <h3 className="my-2 font-bold">{product.name}</h3>
                    <p className="text-lg font-bold">{money(product.price)}</p>
                    <button onClick={(event) => { event.stopPropagation(); add(product.id) }} className="mt-3 w-full rounded-lg bg-orange-500 px-3 py-2 font-bold text-white">Adicionar ao carrinho</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <footer className="mt-10 border-t bg-white p-4 text-center text-sm text-slate-500">Jenifer Feito Flor — Flores e presentes artesanais</footer>
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setSelectedProduct(null)} role="dialog" aria-modal="true" aria-label={`Detalhes de ${selectedProduct.name}`}>
          <div className="w-full max-w-md rounded-2xl bg-white p-4" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-bold">{selectedProduct.name}</h2>
              <button onClick={() => setSelectedProduct(null)} aria-label="Fechar detalhes do produto" className="rounded-lg border px-3 py-2">✕</button>
            </div>
            <img src={selectedProduct.image} alt={selectedProduct.name} className="mt-3 aspect-square w-full rounded-xl object-contain" />
            <p className="mt-3 text-sm text-blue-700">{selectedProduct.availability}</p>
            <p className="mt-1 text-sm text-slate-500">Categoria: {selectedProduct.category}</p>
            <p className="mt-2 text-2xl font-bold">{money(selectedProduct.price)}</p>
            <div className="mt-4 flex items-center gap-3">
              <button aria-label={`Remover uma unidade de ${selectedProduct.name}`} onClick={() => add(selectedProduct.id, -1)} className="rounded border px-4 py-2">-</button>
              <span className="font-bold">{cart[selectedProduct.id] || 0} no carrinho</span>
              <button aria-label={`Adicionar uma unidade de ${selectedProduct.name}`} onClick={() => add(selectedProduct.id)} className="rounded border px-4 py-2">+</button>
            </div>
            <button onClick={() => { add(selectedProduct.id); setSelectedProduct(null); setCartOpen(true) }} className="mt-4 w-full rounded-lg bg-orange-500 p-3 font-bold text-white">Adicionar ao carrinho</button>
          </div>
        </div>
      )}
    </div>
  )
}
