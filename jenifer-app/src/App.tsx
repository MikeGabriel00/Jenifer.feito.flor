import { useEffect, useMemo, useState } from 'react'
import { products } from './products'
import type { Product } from './products'
import { WHATSAPP_NUMBER } from './config'
import {
  SHIPPING_EXAMPLE_NOTE,
  fetchCepInfo,
  formatCep,
  getShippingOptions,
  isValidCep,
  onlyDigits,
} from './shipping'
import type { CepInfo, ShippingOption } from './shipping'
import LoginModal from './LoginModal'
import OrdersAdmin from './OrdersAdmin'
import {
  consumeAuthReturn,
  formatPhone,
  isValidPhone,
  phoneDigits,
  supabase,
  supabaseConfigured,
} from './supabase'
import type { Profile, User } from './supabase'

const CART_STORAGE_KEY = 'jenifer-feito-flor:carrinho'
const FAVORITES_STORAGE_KEY = 'jenifer-feito-flor:favoritos'
const COUPON_CODE = 'PRIMEIRA10'
const COUPON_DISCOUNT = 0.1

type DeliveryType = 'Retirada' | 'Entrega' | 'Envio'
type SortOption = 'relevancia' | 'menor' | 'maior'
type AvailabilityFilter = 'Todas' | 'Pronta entrega' | 'Sob encomenda'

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

function loadFavorites(): number[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (id): id is number => typeof id === 'number' && Number.isInteger(id),
    )
  } catch {
    return []
  }
}

const benefits = [
  {
    title: 'Pronta entrega',
    text: 'Peças já prontas para presentear sem esperar a produção.',
    icon: 'box',
  },
  {
    title: 'Sob encomenda',
    text: 'Peças feitas depois do pedido, com os detalhes combinados com você.',
    icon: 'clock',
  },
  {
    title: 'Pedido pelo site',
    text: 'Você monta o pedido aqui, entra com seu e-mail e finaliza no próprio site.',
    icon: 'chat',
  },
  {
    title: 'Retirada, entrega ou envio',
    text: 'No pedido você escolhe retirar, receber na sua cidade ou receber por envio.',
    icon: 'pin',
  },
]

const faqs = [
  {
    question: 'O que é pronta entrega',
    answer:
      'É a peça que já está pronta. A disponibilidade de cada produto aparece no card dele. Ao fazer o pedido pelo site, a Jenifer confirma a disponibilidade com você.',
  },
  {
    question: 'Como funciona a encomenda',
    answer:
      'A peça sob encomenda é feita depois do pedido. Faça o pedido pelo site e a Jenifer combina o prazo com você pelo telefone cadastrado.',
  },
  {
    question: 'Como faço o pedido',
    answer:
      'Escolha os produtos, abra o carrinho e entre com seu e-mail usando o link de acesso que chega na sua caixa de entrada. Preencha seu nome, telefone e escolha retirada, entrega ou envio. Depois toque em Finalizar pedido e o pedido fica registrado na loja.',
  },
  {
    question: 'Posso pedir para uma data',
    answer:
      'Sim. No carrinho tem o campo Data que precisa. Preencha a data e a Jenifer confirma a disponibilidade com você.',
  },
  {
    question: 'Vocês enviam para outras cidades',
    answer:
      'Sim. Informe o CEP no carrinho ou na página do produto para ver as opções de envio. Na região de Itapira o frete é a partir de R$ 50,00 e para outras cidades o valor é calculado e confirmado com você antes de fechar.',
  },
  {
    question: 'Retirada ou entrega',
    answer:
      'Você escolhe no pedido. Os detalhes de retirada, entrega ou envio são combinados com a Jenifer pelo telefone cadastrado, junto com a confirmação do pedido.',
  },
  {
    question: 'Dá para personalizar um presente',
    answer:
      'Alguns produtos aceitam personalização. Escreva o que você quer no campo de observações do carrinho e a Jenifer confirma com você.',
  },
]

function BenefitIcon({ kind }: { kind: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'h-7 w-7',
    'aria-hidden': true,
  }
  if (kind === 'box') {
    return (
      <svg {...common}>
        <path d="M3 8l9-4 9 4v8l-9 4-9-4V8z" />
        <path d="M3 8l9 4 9-4" />
        <path d="M12 12v8" />
      </svg>
    )
  }
  if (kind === 'clock') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    )
  }
  if (kind === 'chat') {
    return (
      <svg {...common}>
        <path d="M4 5h16v11H9l-5 4V5z" />
        <path d="M8 9h8M8 12h5" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M12 20s-7.5-4.6-9.3-9.2C1.5 7.4 3.4 4 6.8 4c2 0 3.6 1.1 5.2 3.2C13.6 5.1 15.2 4 17.2 4c3.4 0 5.3 3.4 4.1 6.8C19.5 15.4 12 20 12 20z" />
    </svg>
  )
}

function isOutOfStock(product: Product): boolean {
  return product.stock !== null && product.stock <= 0
}

function ShippingCalculator({
  cep,
  onCepChange,
  onCalculate,
  calculating,
  cepInfo,
  shippingError,
  options,
  selectedId,
  onSelect,
}: {
  cep: string
  onCepChange: (value: string) => void
  onCalculate: () => void
  calculating: boolean
  cepInfo: CepInfo | null
  shippingError: string
  options: ShippingOption[]
  selectedId: string
  onSelect: (id: string) => void
}) {
  return (
    <div className="rounded-xl border border-oliva-200 bg-white p-4">
      <label
        className="block text-sm font-bold text-oliva-900"
        htmlFor="cep-frete"
      >
        Calcular frete
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="cep-frete"
          value={cep}
          onChange={(event) => onCepChange(formatCep(event.target.value))}
          placeholder="Digite o CEP"
          inputMode="numeric"
          className="min-w-0 flex-1 rounded-lg border border-oliva-300 bg-white p-3"
        />
        <button
          type="button"
          onClick={onCalculate}
          disabled={calculating}
          className="rounded-lg bg-oliva-600 px-4 py-3 font-bold text-white hover:bg-oliva-700 disabled:opacity-50"
        >
          {calculating ? 'Calculando' : 'Calcular'}
        </button>
      </div>
      {cepInfo && (
        <p className="mt-2 text-sm text-tinta-600">
          {cepInfo.city}, {cepInfo.uf}
        </p>
      )}
      {shippingError && (
        <p className="mt-2 text-sm font-bold text-oliva-800" aria-live="polite">
          {shippingError}
        </p>
      )}
      {options.length > 0 && (
        <div className="mt-3 space-y-2">
          {options.map((option) => (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
                selectedId === option.id
                  ? 'border-oliva-600 bg-oliva-100'
                  : 'border-oliva-300 bg-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="frete"
                  checked={selectedId === option.id}
                  onChange={() => onSelect(option.id)}
                />
                <span className="font-bold text-oliva-900">{option.label}</span>
                <span className="text-tinta-600">{option.deadline}</span>
              </span>
              <span className="font-bold text-oliva-900">
                {option.price === null
                  ? 'A calcular'
                  : option.price === 0
                    ? 'Grátis'
                    : money(option.price)}
              </span>
            </label>
          ))}
          <p className="text-xs text-tinta-600">{SHIPPING_EXAMPLE_NOTE}</p>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todas')
  const [availability, setAvailability] =
    useState<AvailabilityFilter>('Todas')
  const [sort, setSort] = useState<SortOption>('relevancia')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [favorites, setFavorites] = useState<number[]>(loadFavorites)
  const [cart, setCart] = useState<Record<number, number>>(loadCart)
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('Retirada')
  const [neededDate, setNeededDate] = useState('')
  const [notes, setNotes] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [couponApplied, setCouponApplied] = useState(false)
  const [couponMessage, setCouponMessage] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [cep, setCep] = useState('')
  const [cepInfo, setCepInfo] = useState<CepInfo | null>(null)
  const [calculatingShipping, setCalculatingShipping] = useState(false)
  const [shippingError, setShippingError] = useState('')
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([])
  const [selectedShippingId, setSelectedShippingId] = useState('')
  const [street, setStreet] = useState('')
  const [addressNumber, setAddressNumber] = useState('')
  const [complement, setComplement] = useState('')
  const [district, setDistrict] = useState('')
  const [addressCity, setAddressCity] = useState('')
  const [addressUf, setAddressUf] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [authNotice, setAuthNotice] = useState('')
  const [phone, setPhone] = useState('')
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [confirmedOrderId, setConfirmedOrderId] = useState<number | null>(null)
  const [showOrders, setShowOrders] = useState(
    () => window.location.hash === '#pedidos',
  )

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // Se o navegador não permitir salvar, a loja continua funcionando
      // só sem lembrar o carrinho.
    }
  }, [cart])

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites))
    } catch {
      // Sem salvar os favoritos, a loja continua funcionando.
    }
  }, [favorites])

  useEffect(() => {
    if (!selectedProduct && !cartOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedProduct(null)
        setCartOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedProduct, cartOpen])

  useEffect(() => {
    const onHashChange = () =>
      setShowOrders(window.location.hash === '#pedidos')
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    // Retorno pelo link de acesso do e-mail: avisa se o link venceu
    // e volta para a área de pedidos quando a pessoa estava nela.
    const { linkExpired, returnHash } = consumeAuthReturn()
    if (linkExpired) {
      setAuthNotice(
        'O link de acesso venceu ou já foi usado. Peça um link novo para entrar na sua conta.',
      )
    }
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setUser(data.session?.user ?? null)
      const base = window.location.pathname + window.location.search
      if (data.session && returnHash === '#pedidos') {
        window.history.replaceState(null, '', `${base}#pedidos`)
        setShowOrders(true)
      } else if (window.location.hash.includes('access_token=')) {
        // Limpa os dados da sessão do endereço depois de entrar.
        window.history.replaceState(null, '', base)
      }
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || !user) {
      setProfile(null)
      return
    }
    let cancelled = false
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        const loaded = (data as Profile | null) ?? null
        setProfile(loaded)
        if (loaded) {
          setCustomerName((previous) => previous || loaded.name)
          setPhone((previous) => previous || formatPhone(loaded.phone))
        }
      })
    return () => {
      cancelled = true
    }
  }, [user])

  async function signOut() {
    if (!supabase) return
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  const categories = [
    'Todas',
    ...new Set(products.map((product) => product.category)),
  ]

  const visible = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase())
      const matchesCategory =
        category === 'Todas' || product.category === category
      const matchesAvailability =
        availability === 'Todas' || product.availability === availability
      const matchesFavorites =
        !favoritesOnly || favorites.includes(product.id)
      return (
        matchesSearch && matchesCategory && matchesAvailability && matchesFavorites
      )
    })
    if (sort === 'menor') {
      return [...filtered].sort((a, b) => a.price - b.price)
    }
    if (sort === 'maior') {
      return [...filtered].sort((a, b) => b.price - a.price)
    }
    return filtered
  }, [search, category, availability, favoritesOnly, favorites, sort])

  const cartItems = products.filter((product) => cart[product.id])

  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0)

  const subtotal = products.reduce(
    (sum, product) => sum + product.price * (cart[product.id] || 0),
    0,
  )

  const discount = couponApplied ? subtotal * COUPON_DISCOUNT : 0
  const selectedShipping = shippingOptions.find(
    (option) => option.id === selectedShippingId,
  )
  const shippingPrice =
    deliveryType === 'Retirada' ? 0 : (selectedShipping?.price ?? 0)
  const total = subtotal - discount + shippingPrice

  async function calculateShipping() {
    const digits = onlyDigits(cep)
    if (!isValidCep(digits)) {
      setShippingError('Digite um CEP válido com 8 números.')
      setShippingOptions([])
      setSelectedShippingId('')
      setCepInfo(null)
      return
    }
    setCalculatingShipping(true)
    setShippingError('')
    const options = getShippingOptions(digits)
    if (!options) {
      setShippingOptions([])
      setSelectedShippingId('')
      setShippingError('Frete a combinar com a loja para este CEP.')
      setCalculatingShipping(false)
      return
    }
    setShippingOptions(options)
    const paid = options.find((option) => (option.price ?? 0) > 0)
    setSelectedShippingId(paid ? paid.id : options[0].id)
    if (paid) {
      setDeliveryType(paid.id === 'local' ? 'Entrega' : 'Envio')
    }
    const info = await fetchCepInfo(digits)
    setCepInfo(info)
    if (info) {
      setAddressCity(info.city)
      setAddressUf(info.uf)
    }
    setCalculatingShipping(false)
  }

  function selectShipping(id: string) {
    setSelectedShippingId(id)
    if (id === 'retirada') {
      setDeliveryType('Retirada')
    } else if (id === 'local') {
      setDeliveryType('Entrega')
    } else {
      setDeliveryType('Envio')
    }
  }

  function add(id: number, amount = 1) {
    const product = products.find((item) => item.id === id)
    if (!product || isOutOfStock(product)) return
    setCart((previous) => {
      const next = { ...previous }
      const quantity = (next[id] || 0) + amount
      if (product.stock !== null && quantity > product.stock) {
        return previous
      }
      if (quantity <= 0) {
        delete next[id]
      } else {
        next[id] = quantity
      }
      return next
    })
  }

  function toggleFavorite(id: number) {
    setFavorites((previous) =>
      previous.includes(id)
        ? previous.filter((favoriteId) => favoriteId !== id)
        : [...previous, id],
    )
  }

  function applyCoupon() {
    if (couponInput.trim().toUpperCase() === COUPON_CODE) {
      setCouponApplied(true)
      setCouponMessage('Cupom aplicado. Desconto de 10 por cento na primeira compra.')
    } else {
      setCouponApplied(false)
      setCouponMessage('Cupom inválido. Confira o código e tente de novo.')
    }
  }

  function removeCoupon() {
    setCouponApplied(false)
    setCouponInput('')
    setCouponMessage('')
  }

  async function checkout() {
    if (count === 0 || submittingOrder) return

    if (!supabaseConfigured || !supabase) {
      setCheckoutError(
        'Os pedidos online estão sendo ativados. Por enquanto, fale com a Jenifer pelo WhatsApp de contato no rodapé.',
      )
      return
    }

    if (!user) {
      setCheckoutError(
        'Entre com seu e-mail para finalizar o pedido. Enviamos um link de acesso para a sua caixa de entrada, sem senha.',
      )
      setLoginOpen(true)
      return
    }

    if (!customerName.trim()) {
      setCheckoutError('Preencha seu nome para finalizar o pedido.')
      return
    }

    if (!isValidPhone(phone)) {
      setCheckoutError(
        'Digite um telefone celular válido com DDD, para a Jenifer falar com você sobre o pedido.',
      )
      return
    }

    const needsAddress = deliveryType !== 'Retirada'
    if (needsAddress) {
      if (!isValidCep(onlyDigits(cep))) {
        setCheckoutError('Digite o CEP de entrega com 8 números.')
        return
      }
      if (!selectedShipping) {
        setCheckoutError('Calcule o frete antes de finalizar o pedido.')
        return
      }
      if (
        !street.trim() ||
        !addressNumber.trim() ||
        !district.trim() ||
        !addressCity.trim() ||
        !addressUf.trim()
      ) {
        setCheckoutError(
          'Preencha o endereço completo de entrega: rua, número, bairro, cidade e UF.',
        )
        return
      }
    }
    setCheckoutError('')
    setSubmittingOrder(true)

    const customerEmail = user.email ?? ''
    const customerPhone = phoneDigits(phone)

    // Salva ou atualiza o perfil com nome e telefone.
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: user.id,
      name: customerName.trim(),
      phone: customerPhone,
      email: customerEmail,
    })
    if (profileError) {
      setSubmittingOrder(false)
      setCheckoutError(
        'Não foi possível salvar seus dados agora. Confira a conexão e tente de novo.',
      )
      return
    }
    setProfile({
      id: user.id,
      name: customerName.trim(),
      phone: customerPhone,
      email: customerEmail,
    })

    const { data, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone,
        customer_email: customerEmail,
        items: cartItems.map((product) => ({
          product_id: product.id,
          name: product.name,
          quantity: cart[product.id],
          price: product.price,
        })),
        subtotal,
        coupon_code: couponApplied ? COUPON_CODE : null,
        discount,
        shipping_label: selectedShipping?.label ?? 'Retirada',
        shipping_price: needsAddress
          ? (selectedShipping?.price ?? null)
          : 0,
        total,
        delivery_type: deliveryType,
        cep: needsAddress ? formatCep(cep) : null,
        street: needsAddress ? street.trim() : null,
        address_number: needsAddress ? addressNumber.trim() : null,
        complement: needsAddress ? complement.trim() || null : null,
        district: needsAddress ? district.trim() : null,
        city: needsAddress ? addressCity.trim() : null,
        uf: needsAddress ? addressUf.trim() : null,
        needed_date: neededDate || null,
        notes: notes.trim() || null,
        status: 'novo',
      })
      .select('id')
      .single()

    setSubmittingOrder(false)
    if (orderError || !data) {
      setCheckoutError(
        'Não foi possível registrar o pedido agora. Confira a conexão e tente de novo. Se continuar, fale com a Jenifer pelo WhatsApp de contato no rodapé.',
      )
      return
    }

    setConfirmedOrderId(data.id as number)
    setCart({})
    setCouponApplied(false)
    setCouponInput('')
    setCouponMessage('')
    setNotes('')
    setNeededDate('')
  }

  const waHello = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Olá! Quero conhecer os produtos da Jenifer Feito Flor.')}`

  const authNoticeBanner = authNotice ? (
    <div
      className="flex flex-wrap items-center justify-center gap-3 bg-creme-200 px-4 py-3 text-center text-sm font-bold text-oliva-900"
      aria-live="polite"
    >
      <span>{authNotice}</span>
      {supabaseConfigured && (
        <button
          onClick={() => setLoginOpen(true)}
          className="rounded-lg bg-oliva-600 px-3 py-2 font-bold text-white hover:bg-oliva-700"
        >
          Pedir um link novo
        </button>
      )}
      <button
        onClick={() => setAuthNotice('')}
        className="rounded-lg border border-oliva-300 bg-white px-3 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
      >
        Fechar aviso
      </button>
    </div>
  ) : null

  if (showOrders) {
    return (
      <>
        {authNoticeBanner}
        <OrdersAdmin
          user={user}
          onOpenLogin={() => setLoginOpen(true)}
          onSignOut={signOut}
        />
        {loginOpen && supabaseConfigured && (
          <LoginModal
            onClose={() => setLoginOpen(false)}
            onSignedIn={() => setCheckoutError('')}
          />
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-creme-50 text-tinta-900">
      {authNoticeBanner}
      <p className="bg-oliva-100 px-4 py-2 text-center text-sm font-bold text-oliva-800">
        Cupom PRIMEIRA10 com 10 por cento off na primeira compra. Aplique o cupom no carrinho.
      </p>

      <header className="sticky top-0 z-40 border-b border-oliva-200 bg-creme-50/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <a href="#topo" className="font-display text-2xl font-bold text-oliva-800">
            Jenifer Feito Flor
          </a>

          <nav aria-label="Navegação principal" className="order-3 flex w-full gap-4 overflow-x-auto text-sm font-bold text-oliva-700 sm:order-none sm:w-auto">
            <a className="whitespace-nowrap py-1 hover:text-oliva-900 hover:underline" href="#produtos">
              Produtos
            </a>
            <a className="whitespace-nowrap py-1 hover:text-oliva-900 hover:underline" href="#historia">
              Nossa história
            </a>
            <a className="whitespace-nowrap py-1 hover:text-oliva-900 hover:underline" href="#como-funciona">
              Como funciona
            </a>
            <a className="whitespace-nowrap py-1 hover:text-oliva-900 hover:underline" href="#perguntas">
              Perguntas
            </a>
            <a className="whitespace-nowrap py-1 hover:text-oliva-900 hover:underline" href="#contato">
              Contato
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="hidden max-w-40 truncate text-sm font-bold text-oliva-800 sm:block">
                  {profile?.name || user.email}
                </span>
                <button
                  onClick={signOut}
                  className="rounded-lg border border-oliva-300 bg-white px-3 py-3 text-sm font-bold text-oliva-800 hover:bg-oliva-100"
                >
                  Sair
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  if (supabaseConfigured) {
                    setLoginOpen(true)
                  } else {
                    setCartOpen(true)
                  }
                }}
                className="rounded-lg border-2 border-oliva-600 px-4 py-3 font-bold text-oliva-700 hover:bg-oliva-100"
              >
                Entrar
              </button>
            )}
            <button
              onClick={() => setCartOpen(true)}
              className="rounded-lg bg-oliva-600 px-4 py-3 font-bold text-white hover:bg-oliva-700"
            >
              Carrinho ({count})
            </button>
          </div>
        </div>
      </header>

      <main id="topo">
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-2 lg:items-center lg:py-12">
          <div>
            <p className="text-sm font-bold tracking-wide text-oliva-600">
              Flores e presentes artesanais
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-oliva-900 sm:text-5xl">
              Tudo que você precisa, em um só lugar.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-tinta-600">
              Artesanato a pronta entrega ou feito sob encomenda. Presenteie
              quem você mais ama com algo que simboliza o amor, carinho e
              cuidado.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#produtos"
                className="rounded-lg bg-oliva-600 px-5 py-3 font-bold text-white hover:bg-oliva-700"
              >
                Comprar agora
              </a>
              <a
                href={waHello}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border-2 border-oliva-600 px-5 py-3 font-bold text-oliva-700 hover:bg-oliva-100"
              >
                Falar no WhatsApp
              </a>
            </div>
            <p className="mt-4 text-sm text-tinta-600">
              Pedido feito aqui no site. A Jenifer confirma disponibilidade, prazo e pagamento com você pelo telefone cadastrado.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Fotos de produtos da loja">
            <img
              src={products[0].image}
              alt={products[0].name}
              className="aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain sm:col-span-2 sm:row-span-2"
            />
            {products.slice(1, 5).map((product) => (
              <img
                key={product.id}
                src={product.image}
                alt={product.name}
                loading="lazy"
                className="aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain"
              />
            ))}
            <img
              src={products[5].image}
              alt={products[5].name}
              loading="lazy"
              className="col-span-2 aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain sm:col-span-1"
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-4" aria-label="Benefícios da loja">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit) => (
              <article
                key={benefit.title}
                className="rounded-xl border border-oliva-200 bg-white p-4"
              >
                <span className="inline-flex rounded-lg bg-oliva-100 p-2 text-oliva-700">
                  <BenefitIcon kind={benefit.icon} />
                </span>
                <h2 className="mt-3 font-bold text-oliva-900">{benefit.title}</h2>
                <p className="mt-1 text-sm text-tinta-600">{benefit.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="produtos" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
          <h2 className="font-display text-3xl font-bold text-oliva-900">
            Nossos produtos
          </h2>
          <p className="mt-2 max-w-2xl text-tinta-600">
            Flores, presentes e decoração feitos à mão. Toque em um produto
            para ver os detalhes e a quantidade no carrinho.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar produto"
              aria-label="Buscar produto"
              className="min-w-0 flex-1 rounded-lg border border-oliva-300 bg-white p-3"
            />
            <label className="flex items-center gap-2 text-sm font-bold text-oliva-800">
              Ordenar
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOption)}
                aria-label="Ordenar produtos"
                className="rounded-lg border border-oliva-300 bg-white p-3"
              >
                <option value="relevancia">Relevância</option>
                <option value="menor">Menor preço</option>
                <option value="maior">Maior preço</option>
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-2" aria-label="Filtrar por categoria">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`rounded-full px-4 py-2 font-bold ${
                  category === item
                    ? 'bg-oliva-600 text-white'
                    : 'border border-oliva-300 bg-white text-oliva-800 hover:bg-oliva-100'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2" aria-label="Filtrar por disponibilidade">
            {(['Todas', 'Pronta entrega', 'Sob encomenda'] as AvailabilityFilter[]).map(
              (item) => (
                <button
                  key={item}
                  onClick={() => setAvailability(item)}
                  aria-pressed={availability === item}
                  className={`rounded-full px-4 py-2 text-sm font-bold ${
                    availability === item
                      ? 'bg-oliva-800 text-white'
                      : 'border border-oliva-300 bg-white text-oliva-800 hover:bg-oliva-100'
                  }`}
                >
                  {item}
                </button>
              ),
            )}
            <button
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              aria-pressed={favoritesOnly}
              className={`rounded-full px-4 py-2 text-sm font-bold ${
                favoritesOnly
                  ? 'bg-oliva-600 text-white'
                  : 'border border-oliva-300 bg-white text-oliva-800 hover:bg-oliva-100'
              }`}
            >
              Favoritos ({favorites.length})
            </button>
          </div>

          <p className="mt-4 text-sm text-tinta-600" aria-live="polite">
            {visible.length === 1
              ? '1 produto encontrado.'
              : `${visible.length} produtos encontrados.`}
          </p>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-oliva-200 bg-white p-6 text-center text-tinta-600">
              Nenhum produto encontrado para essa busca. Tente outra palavra
              ou limpe os filtros.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
              {visible.map((product) => {
                const isFavorite = favorites.includes(product.id)
                const outOfStock = isOutOfStock(product)
                return (
                  <article
                    key={product.id}
                    onClick={() => setSelectedProduct(product)}
                    className="relative cursor-pointer overflow-hidden rounded-xl border border-oliva-200 bg-white hover:border-oliva-400"
                  >
                    <button
                      onClick={(event) => {
                        event.stopPropagation()
                        toggleFavorite(product.id)
                      }}
                      aria-pressed={isFavorite}
                      aria-label={
                        isFavorite
                          ? `Remover ${product.name} dos favoritos`
                          : `Salvar ${product.name} nos favoritos`
                      }
                      className={`absolute right-2 top-2 rounded-full border p-2 ${
                        isFavorite
                          ? 'border-oliva-600 bg-oliva-600 text-white'
                          : 'border-oliva-300 bg-white text-oliva-700'
                      }`}
                    >
                      <HeartIcon filled={isFavorite} />
                    </button>

                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="aspect-square w-full object-contain"
                    />

                    <div className="p-3">
                      <p className="flex flex-wrap gap-2 text-xs font-bold text-oliva-600">
                        <span>{product.availability}</span>
                        {product.stock === 1 && (
                          <span className="rounded-full bg-oliva-600 px-2 py-0.5 text-white">
                            Última peça
                          </span>
                        )}
                        {outOfStock && (
                          <span className="rounded-full bg-tinta-600 px-2 py-0.5 text-white">
                            Esgotado
                          </span>
                        )}
                      </p>
                      <h3 className="my-2 font-bold text-oliva-900">
                        {product.name}
                      </h3>
                      <p className="text-sm text-tinta-600">{product.category}</p>
                      <p className="mt-1 text-sm text-tinta-600">
                        {product.description}
                      </p>
                      <p className="mt-1 text-lg font-bold text-oliva-900">
                        {money(product.price)}
                      </p>
                      <button
                        disabled={outOfStock}
                        onClick={(event) => {
                          event.stopPropagation()
                          add(product.id)
                        }}
                        className="mt-3 w-full rounded-lg bg-oliva-600 px-3 py-2 font-bold text-white hover:bg-oliva-700 disabled:opacity-50"
                      >
                        {outOfStock ? 'Esgotado' : 'Adicionar ao carrinho'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section id="historia" className="scroll-mt-24 bg-oliva-100/60 py-10">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold text-oliva-900">
                Nossa história
              </h2>
              <p className="mt-4 text-tinta-600">
                A Jenifer Feito Flor é a loja da Jenifer. Tudo aqui é
                artesanato feito à mão, a pronta entrega ou feito sob
                encomenda, para presentear quem você mais ama com algo que
                simboliza o amor, carinho e cuidado.
              </p>
              <p className="mt-3 text-tinta-600">
                Cada peça é preparada com atenção aos detalhes, do primeiro
                acabamento até a embalagem para presentear. Quem compra escolhe
                o produto, finaliza o pedido aqui no site e combina com a
                Jenifer a retirada ou a entrega.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2" aria-label="Fotos de peças da loja">
              <img
                src={products[2].image}
                alt={products[2].name}
                loading="lazy"
                className="aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain"
              />
              <img
                src={products[4].image}
                alt={products[4].name}
                loading="lazy"
                className="mt-6 aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain"
              />
              <img
                src={products[1].image}
                alt={products[1].name}
                loading="lazy"
                className="col-span-2 aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain"
              />
            </div>
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
          <h2 className="font-display text-3xl font-bold text-oliva-900">
            Como funciona
          </h2>
          <p className="mt-2 max-w-2xl text-tinta-600">
            Três passos e o pedido está com a Jenifer. Você entra com um
            link de acesso no e-mail, sem senha.
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <article className="rounded-xl border border-oliva-200 bg-white p-5">
              <p className="flex h-10 w-10 items-center justify-center rounded-full bg-oliva-600 font-bold text-white">
                1
              </p>
              <h3 className="mt-3 font-bold text-oliva-900">Escolha o produto</h3>
              <p className="mt-1 text-sm text-tinta-600">
                Navegue pelos produtos, veja os detalhes e adicione ao
                carrinho o que você quer presentear.
              </p>
            </article>
            <article className="rounded-xl border border-oliva-200 bg-white p-5">
              <p className="flex h-10 w-10 items-center justify-center rounded-full bg-oliva-600 font-bold text-white">
                2
              </p>
              <h3 className="mt-3 font-bold text-oliva-900">Entre e finalize o pedido</h3>
              <p className="mt-1 text-sm text-tinta-600">
                Entre com o link enviado ao seu e-mail, preencha nome,
                telefone e o endereço se for entrega ou envio, e toque em
                Finalizar pedido.
              </p>
            </article>
            <article className="rounded-xl border border-oliva-200 bg-white p-5">
              <p className="flex h-10 w-10 items-center justify-center rounded-full bg-oliva-600 font-bold text-white">
                3
              </p>
              <h3 className="mt-3 font-bold text-oliva-900">Combine retirada, entrega ou envio</h3>
              <p className="mt-1 text-sm text-tinta-600">
                O pedido fica registrado na loja e a Jenifer recebe o aviso.
                Ela confirma disponibilidade, prazo, frete e pagamento com
                você pelo telefone cadastrado.
              </p>
            </article>
          </div>
        </section>

        <section id="perguntas" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-12">
          <h2 className="font-display text-3xl font-bold text-oliva-900">
            Perguntas frequentes
          </h2>
          <div className="mt-6 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="rounded-xl border border-oliva-200 bg-white p-4"
              >
                <summary className="cursor-pointer font-bold text-oliva-900">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm text-tinta-600">{faq.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-sm text-tinta-600">
            Não achou sua dúvida. Fale com a Jenifer pelo WhatsApp no botão
            de contato no rodapé.
          </p>
        </section>
      </main>

      <footer id="contato" className="scroll-mt-24 border-t border-oliva-200 bg-oliva-100/60">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-3">
          <div>
            <p className="font-display text-xl font-bold text-oliva-900">
              Jenifer Feito Flor
            </p>
            <p className="mt-2 text-sm text-tinta-600">
              Flores e presentes artesanais feitos à mão, a pronta entrega ou
              sob encomenda.
            </p>
          </div>
          <nav aria-label="Links do rodapé">
            <p className="font-bold text-oliva-900">Navegação</p>
            <ul className="mt-2 space-y-2 text-sm text-tinta-600">
              <li>
                <a className="hover:underline" href="#produtos">
                  Produtos
                </a>
              </li>
              <li>
                <a className="hover:underline" href="#historia">
                  Nossa história
                </a>
              </li>
              <li>
                <a className="hover:underline" href="#como-funciona">
                  Como funciona
                </a>
              </li>
              <li>
                <a className="hover:underline" href="#perguntas">
                  Perguntas frequentes
                </a>
              </li>
            </ul>
          </nav>
          <div>
            <p className="font-bold text-oliva-900">Contato</p>
            <p className="mt-2 text-sm text-tinta-600">
              WhatsApp da loja (19) 99313-2068
            </p>
            <a
              href={waHello}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block rounded-lg bg-oliva-600 px-5 py-3 font-bold text-white hover:bg-oliva-700"
            >
              Falar no WhatsApp
            </a>
          </div>
        </div>
        <p className="border-t border-oliva-200 px-4 py-4 text-center text-sm text-tinta-600">
          Jenifer Feito Flor. Artesanato feito à mão.
        </p>
      </footer>

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carrinho de compras">
          <button
            onClick={() => setCartOpen(false)}
            aria-label="Fechar carrinho"
            className="absolute inset-0 bg-tinta-900/50"
          />
          <aside className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-creme-50 p-4 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-oliva-900">
                Seu carrinho
              </h2>
              <button
                onClick={() => setCartOpen(false)}
                className="rounded-lg border border-oliva-300 bg-white px-3 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
              >
                Fechar
              </button>
            </div>

            {!supabaseConfigured && (
              <p className="mt-4 rounded-lg bg-creme-200 p-3 text-sm font-bold text-oliva-900">
                Os pedidos online estão sendo ativados. Por enquanto, fale
                com a Jenifer pelo WhatsApp de contato no rodapé da página.
              </p>
            )}

            {confirmedOrderId !== null && (
              <div className="mt-4 rounded-xl border border-oliva-300 bg-oliva-100 p-4">
                <p className="font-bold text-oliva-900">
                  Pedido {confirmedOrderId} registrado com sucesso.
                </p>
                <p className="mt-1 text-sm text-tinta-600">
                  A Jenifer recebeu o aviso do seu pedido e vai falar com
                  você pelo telefone cadastrado para confirmar
                  disponibilidade, prazo e pagamento. Guarde o número do
                  pedido.
                </p>
                <button
                  onClick={() => setConfirmedOrderId(null)}
                  className="mt-3 rounded-lg bg-oliva-600 px-4 py-2 font-bold text-white hover:bg-oliva-700"
                >
                  Continuar comprando
                </button>
              </div>
            )}

            {cartItems.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-3 border-b border-oliva-200 py-3"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-16 w-16 shrink-0 rounded-lg border border-oliva-200 bg-white object-contain"
                />
                <span className="min-w-0 flex-1">
                  {product.name}
                  <span className="block text-sm text-tinta-600">
                    {money(product.price)} cada
                  </span>
                </span>
                <button
                  aria-label={`Remover uma unidade de ${product.name}`}
                  onClick={() => add(product.id, -1)}
                  className="rounded border border-oliva-300 bg-white px-3 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
                >
                  -
                </button>
                <span className="font-bold">{cart[product.id]}</span>
                <button
                  aria-label={`Adicionar uma unidade de ${product.name}`}
                  onClick={() => add(product.id)}
                  className="rounded border border-oliva-300 bg-white px-3 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
                >
                  +
                </button>
              </div>
            ))}

            {count === 0 && (
              <p className="py-4 text-tinta-600">Seu carrinho está vazio.</p>
            )}

            {count > 0 && (
              <>
                <div className="mt-4 rounded-xl border border-oliva-200 bg-white p-4">
                  <label className="block text-sm font-bold text-oliva-900" htmlFor="cupom">
                    Cupom de desconto
                  </label>
                  {couponApplied ? (
                    <p className="mt-2 text-sm text-tinta-600">
                      Cupom {COUPON_CODE} aplicado. Desconto de 10 por cento.
                      <button
                        onClick={removeCoupon}
                        className="ml-2 font-bold text-oliva-700 underline hover:text-oliva-900"
                      >
                        Remover cupom
                      </button>
                    </p>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <input
                        id="cupom"
                        value={couponInput}
                        onChange={(event) => setCouponInput(event.target.value)}
                        placeholder="Digite o cupom"
                        className="min-w-0 flex-1 rounded-lg border border-oliva-300 bg-white p-3"
                      />
                      <button
                        onClick={applyCoupon}
                        className="rounded-lg bg-oliva-600 px-4 py-3 font-bold text-white hover:bg-oliva-700"
                      >
                        Aplicar cupom
                      </button>
                    </div>
                  )}
                  {couponMessage && (
                    <p className="mt-2 text-sm font-bold text-oliva-800" aria-live="polite">
                      {couponMessage}
                    </p>
                  )}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold text-oliva-900">Seu nome</span>
                    <input
                      value={customerName}
                      onChange={(event) => setCustomerName(event.target.value)}
                      placeholder="Digite seu nome"
                      className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-bold text-oliva-900">Retirada, entrega ou envio</span>
                    <select
                      value={deliveryType}
                      onChange={(event) =>
                        setDeliveryType(event.target.value as DeliveryType)
                      }
                      className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                    >
                      <option value="Retirada">Retirada</option>
                      <option value="Entrega">Entrega</option>
                      <option value="Envio">Envio para outras cidades</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-sm font-bold text-oliva-900">Telefone celular com DDD</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(event) =>
                        setPhone(formatPhone(event.target.value))
                      }
                      placeholder="(19) 99999-9999"
                      inputMode="tel"
                      autoComplete="tel"
                      className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                    />
                  </label>

                  {user ? (
                    <p className="rounded-lg bg-oliva-100 p-3 text-sm text-oliva-900 sm:col-span-2">
                      Você está na conta {user.email}. O pedido fica
                      registrado nesta conta.
                    </p>
                  ) : (
                    <p className="rounded-lg bg-oliva-100 p-3 text-sm text-oliva-900 sm:col-span-2">
                      Para finalizar, você entra com um link enviado ao
                      seu e-mail, sem senha. O telefone acima é para a
                      Jenifer falar com você sobre o pedido.
                    </p>
                  )}

                  <label className="block">
                    <span className="text-sm font-bold text-oliva-900">Data que precisa</span>
                    <input
                      type="date"
                      value={neededDate}
                      onChange={(event) => setNeededDate(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="text-sm font-bold text-oliva-900">Observações</span>
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Exemplo. Data da festa, cartão com mensagem, preferência de cores"
                      rows={3}
                      className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                    />
                  </label>
                </div>

                {deliveryType !== 'Retirada' && (
                  <div className="mt-4">
                    <ShippingCalculator
                      cep={cep}
                      onCepChange={setCep}
                      onCalculate={calculateShipping}
                      calculating={calculatingShipping}
                      cepInfo={cepInfo}
                      shippingError={shippingError}
                      options={shippingOptions}
                      selectedId={selectedShippingId}
                      onSelect={selectShipping}
                    />
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="block sm:col-span-2">
                        <span className="text-sm font-bold text-oliva-900">Rua</span>
                        <input
                          value={street}
                          onChange={(event) => setStreet(event.target.value)}
                          placeholder="Rua ou avenida"
                          className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-bold text-oliva-900">Número</span>
                        <input
                          value={addressNumber}
                          onChange={(event) => setAddressNumber(event.target.value)}
                          placeholder="Número"
                          inputMode="numeric"
                          className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-bold text-oliva-900">Complemento (opcional)</span>
                        <input
                          value={complement}
                          onChange={(event) => setComplement(event.target.value)}
                          placeholder="Apartamento, casa, bloco"
                          className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-bold text-oliva-900">Bairro</span>
                        <input
                          value={district}
                          onChange={(event) => setDistrict(event.target.value)}
                          placeholder="Bairro"
                          className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-bold text-oliva-900">Cidade</span>
                        <input
                          value={addressCity}
                          onChange={(event) => setAddressCity(event.target.value)}
                          placeholder="Cidade"
                          className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-bold text-oliva-900">UF</span>
                        <input
                          value={addressUf}
                          onChange={(event) =>
                            setAddressUf(event.target.value.toUpperCase().slice(0, 2))
                          }
                          placeholder="UF"
                          className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="mt-4 space-y-1 border-t border-oliva-200 pt-4">
              <p className="flex justify-between text-sm text-tinta-600">
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </p>
              {couponApplied && (
                <p className="flex justify-between text-sm font-bold text-oliva-700">
                  <span>Desconto {COUPON_CODE}</span>
                  <span>- {money(discount)}</span>
                </p>
              )}
              <p className="flex justify-between text-sm text-tinta-600">
                <span>Frete</span>
                <span>
                  {deliveryType === 'Retirada'
                    ? 'Retirada (grátis)'
                    : selectedShipping
                      ? selectedShipping.price === null
                        ? 'A calcular'
                        : money(shippingPrice)
                      : 'Calcule o frete'}
                </span>
              </p>
              <p className="flex justify-between text-lg font-bold text-oliva-900">
                <span>Total a pagar</span>
                <span>{money(total)}</span>
              </p>
            </div>

            <button
              onClick={checkout}
              disabled={count === 0 || submittingOrder}
              className="mt-4 w-full rounded-lg bg-oliva-600 p-3 font-bold text-white hover:bg-oliva-700 disabled:opacity-50"
            >
              {submittingOrder
                ? 'Registrando o pedido'
                : user
                  ? 'Finalizar pedido'
                  : 'Entrar e finalizar pedido'}
            </button>

            {checkoutError && (
              <p className="mt-3 rounded-lg bg-creme-200 p-3 text-sm font-bold text-oliva-900">
                {checkoutError}
              </p>
            )}
          </aside>
        </div>
      )}

      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-tinta-900/50 p-4"
          onClick={() => setSelectedProduct(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${selectedProduct.name}`}
        >
          <div
            className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-creme-50 p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-oliva-900">
                {selectedProduct.name}
              </h2>
              <button
                onClick={() => setSelectedProduct(null)}
                aria-label="Fechar detalhes do produto"
                className="rounded-lg border border-oliva-300 bg-white px-3 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
              >
                Fechar
              </button>
            </div>

            <img
              src={selectedProduct.image}
              alt={selectedProduct.name}
              className="mt-3 aspect-square w-full rounded-xl border border-oliva-200 bg-white object-contain"
            />

            <p className="mt-3 flex flex-wrap gap-2 text-sm font-bold text-oliva-600">
              <span>{selectedProduct.availability}</span>
              {selectedProduct.stock === 1 && (
                <span className="rounded-full bg-oliva-600 px-2 py-0.5 text-xs text-white">
                  Última peça
                </span>
              )}
              {isOutOfStock(selectedProduct) && (
                <span className="rounded-full bg-tinta-600 px-2 py-0.5 text-xs text-white">
                  Esgotado
                </span>
              )}
            </p>
            <p className="mt-2 text-sm text-tinta-600">
              {selectedProduct.description}
            </p>
            <p className="mt-1 text-sm text-tinta-600">
              Categoria: {selectedProduct.category}
            </p>
            <p className="mt-2 text-2xl font-bold text-oliva-900">
              {money(selectedProduct.price)}
            </p>

            <div className="mt-4 flex items-center gap-3">
              <button
                aria-label={`Remover uma unidade de ${selectedProduct.name}`}
                onClick={() => add(selectedProduct.id, -1)}
                className="rounded border border-oliva-300 bg-white px-4 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
              >
                -
              </button>
              <span className="font-bold">
                {cart[selectedProduct.id] || 0} no carrinho
              </span>
              <button
                aria-label={`Adicionar uma unidade de ${selectedProduct.name}`}
                onClick={() => add(selectedProduct.id)}
                className="rounded border border-oliva-300 bg-white px-4 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
              >
                +
              </button>
              <button
                onClick={() => toggleFavorite(selectedProduct.id)}
                aria-pressed={favorites.includes(selectedProduct.id)}
                aria-label={
                  favorites.includes(selectedProduct.id)
                    ? `Remover ${selectedProduct.name} dos favoritos`
                    : `Salvar ${selectedProduct.name} nos favoritos`
                }
                className={`ml-auto rounded-full border p-2 ${
                  favorites.includes(selectedProduct.id)
                    ? 'border-oliva-600 bg-oliva-600 text-white'
                    : 'border-oliva-300 bg-white text-oliva-700'
                }`}
              >
                <HeartIcon filled={favorites.includes(selectedProduct.id)} />
              </button>
            </div>

            <button
              disabled={isOutOfStock(selectedProduct)}
              onClick={() => {
                add(selectedProduct.id)
                setSelectedProduct(null)
                setCartOpen(true)
              }}
              className="mt-4 w-full rounded-lg bg-oliva-600 p-3 font-bold text-white hover:bg-oliva-700 disabled:opacity-50"
            >
              {isOutOfStock(selectedProduct)
                ? 'Produto esgotado'
                : 'Adicionar ao carrinho'}
            </button>

            <div className="mt-4">
              <ShippingCalculator
                cep={cep}
                onCepChange={setCep}
                onCalculate={calculateShipping}
                calculating={calculatingShipping}
                cepInfo={cepInfo}
                shippingError={shippingError}
                options={shippingOptions}
                selectedId={selectedShippingId}
                onSelect={selectShipping}
              />
            </div>

            <div className="mt-6">
              <h3 className="font-bold text-oliva-900">Produtos similares</h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {products
                  .filter(
                    (item) =>
                      item.category === selectedProduct.category &&
                      item.id !== selectedProduct.id,
                  )
                  .slice(0, 4)
                  .map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setSelectedProduct(item)}
                      className="overflow-hidden rounded-xl border border-oliva-200 bg-white text-left hover:border-oliva-400"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="aspect-square w-full object-contain"
                      />
                      <span className="block p-2 text-sm font-bold text-oliva-900">
                        {item.name}
                      </span>
                      <span className="block px-2 pb-2 text-sm text-tinta-600">
                        {money(item.price)}
                      </span>
                    </button>
                  ))}
              </div>
              {products.filter(
                (item) =>
                  item.category === selectedProduct.category &&
                  item.id !== selectedProduct.id,
              ).length === 0 && (
                <p className="mt-2 text-sm text-tinta-600">
                  Nenhum produto similar nesta categoria por enquanto.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      {loginOpen && supabaseConfigured && (
        <LoginModal
          onClose={() => setLoginOpen(false)}
          onSignedIn={() => setCheckoutError('')}
        />
      )}
    </div>
  )
}
