// Avisa a Jenifer por e-mail quando entra um pedido novo.
//
// Como funciona: um Database Webhook do Supabase chama esta
// função a cada linha nova na tabela orders. A função monta um
// resumo do pedido e envia para o e-mail da Jenifer usando a
// API do Resend (plano gratuito).
//
// Variáveis de ambiente da função (Supabase, Edge Functions,
// Secrets):
// - RESEND_API_KEY: chave da conta gratuita do Resend.
// - JENIFER_EMAIL: e-mail que recebe o aviso de pedido novo.
// - RESEND_FROM (opcional): remetente verificado no Resend.
//   Sem domínio verificado, o Resend só envia do endereço
//   onboarding@resend.dev e apenas para o e-mail dono da conta
//   do Resend. Nesse caso, crie a conta do Resend com o mesmo
//   e-mail da Jenifer.
// - WEBHOOK_SECRET (opcional, recomendado): senha combinada.
//   Se estiver definida, o webhook precisa enviar o cabeçalho
//   x-webhook-secret com o mesmo valor.

type OrderItem = {
  name: string
  quantity: number
  price: number
}

type OrderRecord = {
  id: number
  created_at: string
  customer_name: string
  customer_phone: string
  customer_email: string
  items: OrderItem[]
  subtotal: number
  coupon_code: string | null
  discount: number
  shipping_label: string
  shipping_price: number | null
  total: number
  delivery_type: string
  cep: string | null
  street: string | null
  address_number: string | null
  complement: string | null
  district: string | null
  city: string | null
  uf: string | null
  needed_date: string | null
  notes: string | null
  status: string
}

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }
  return value
}

function buildEmail(order: OrderRecord) {
  const lines: string[] = [
    `Pedido ${order.id} na Jenifer Feito Flor`,
    '',
    `Cliente: ${order.customer_name}`,
    `Telefone: ${formatPhone(order.customer_phone)}`,
    `E-mail: ${order.customer_email}`,
    '',
    'Itens:',
    ...order.items.map(
      (item) =>
        `${item.quantity}x ${item.name}: ${money(item.price * item.quantity)}`,
    ),
    '',
    `Subtotal: ${money(order.subtotal)}`,
  ]
  if (order.discount > 0) {
    lines.push(`Desconto ${order.coupon_code ?? ''}: ${money(order.discount)}`)
  }
  lines.push(
    `Frete (${order.shipping_label}): ${
      order.shipping_price === null ? 'A calcular' : money(order.shipping_price)
    }`,
    `Total: ${money(order.total)}`,
    '',
    `Tipo: ${order.delivery_type}`,
  )
  if (order.street) {
    lines.push(
      `Endereço: ${order.street}, ${order.address_number}${
        order.complement ? `, ${order.complement}` : ''
      }, ${order.district}, ${order.city}, ${order.uf}${
        order.cep ? `, CEP ${order.cep}` : ''
      }`,
    )
  }
  if (order.needed_date) {
    const parts = order.needed_date.split('-')
    lines.push(
      `Data que precisa: ${
        parts.length === 3
          ? `${parts[2]}/${parts[1]}/${parts[0]}`
          : order.needed_date
      }`,
    )
  }
  if (order.notes) {
    lines.push(`Observações: ${order.notes}`)
  }
  lines.push(
    '',
    'Veja todos os pedidos na área de pedidos do site, entrando com o seu e-mail.',
  )
  return lines.join('\n')
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') {
    return new Response('Método não permitido', { status: 405 })
  }

  const webhookSecret = Deno.env.get('WEBHOOK_SECRET')
  if (webhookSecret) {
    if (request.headers.get('x-webhook-secret') !== webhookSecret) {
      return new Response('Não autorizado', { status: 401 })
    }
  }

  const resendApiKey = Deno.env.get('RESEND_API_KEY')
  const jeniferEmail = Deno.env.get('JENIFER_EMAIL')
  if (!resendApiKey || !jeniferEmail) {
    return new Response(
      'Faltam RESEND_API_KEY ou JENIFER_EMAIL nas variáveis da função.',
      { status: 500 },
    )
  }

  let payload: { type?: string; table?: string; record?: OrderRecord }
  try {
    payload = await request.json()
  } catch {
    return new Response('Corpo inválido', { status: 400 })
  }

  // Só avisa em pedido novo. Outros eventos são ignorados.
  if (payload.type !== 'INSERT' || payload.table !== 'orders' || !payload.record) {
    return new Response(JSON.stringify({ ignored: true }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const order = payload.record
  const from =
    Deno.env.get('RESEND_FROM') ?? 'Jenifer Feito Flor <onboarding@resend.dev>'

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [jeniferEmail],
      subject: `Pedido ${order.id} na Jenifer Feito Flor: ${money(order.total)}`,
      text: buildEmail(order),
    }),
  })

  if (!response.ok) {
    const detail = await response.text()
    return new Response(`Falha no envio do e-mail: ${detail}`, {
      status: 502,
    })
  }

  return new Response(JSON.stringify({ sent: true, order: order.id }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
